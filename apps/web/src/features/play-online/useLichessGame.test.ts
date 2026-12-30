import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mainline, parseGame } from '@openchess/core';
import type { ImportedGame } from '@/shared/data';
import {
  isOnlineGameActive,
  resetOnlineGameLockForTests,
  subscribeOnlineGameLock,
} from './lichess';
import { createLichessGameController } from './useLichessGame';

function makeGameStreamController() {
  const encoder = new TextEncoder();
  let streamController!: ReadableStreamDefaultController<Uint8Array>;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      streamController = controller;
    },
  });
  return {
    response: new Response(stream, { status: 200 }),
    push(event: unknown) {
      streamController.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
    },
    close() {
      try {
        streamController.close();
      } catch {
        /* Already closed. */
      }
    },
  };
}

describe('createLichessGameController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetOnlineGameLockForTests();
  });

  afterEach(() => {
    resetOnlineGameLockForTests();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('syncs clocks with server wtime/btime, enforces anti-cheat lock, saves PGN, and hands off to Review', async () => {
    const stream = makeGameStreamController();
    const sounds = { play: vi.fn(), playMove: vi.fn(), stop: vi.fn() };
    const saved: ImportedGame[] = [];
    const onReviewGame = vi.fn();
    const lockEvents: boolean[] = [];
    const unsubLock = subscribeOnlineGameLock(() =>
      lockEvents.push(isOnlineGameActive()),
    );

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/board/game/stream/game123')) {
        return stream.response;
      }
      if (url.includes('/api/board/game/game123/move/')) {
        return Response.json({ ok: true });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    const controller = createLichessGameController({
      token: 'lip_tok',
      username: 'Alice',
      sounds,
      onReviewGame,
      saveGame: async (entry) => {
        saved.push(entry);
      },
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    expect(controller.getState().onlineGameActive).toBe(false);
    expect(isOnlineGameActive()).toBe(false);

    const connectPromise = controller.connectToGame('game123');
    await Promise.resolve();

    // Anti-cheat lock engages as soon as active game connects
    expect(controller.getState().onlineGameActive).toBe(true);
    expect(controller.getState().antiCheat).toEqual({
      onlineGameActive: true,
      engineDisabled: true,
      evalBarDisabled: true,
      hintsDisabled: true,
      arrowsDisabled: true,
    });
    expect(isOnlineGameActive()).toBe(true);

    stream.push({
      type: 'gameFull',
      id: 'game123',
      variant: { key: 'standard', name: 'Standard' },
      speed: 'rapid',
      rated: true,
      createdAt: Date.UTC(2026, 11, 15, 6, 0),
      white: { id: 'bob', name: 'Bob', rating: 1720 },
      black: { id: 'alice', name: 'Alice', rating: 1750 },
      initialFen: 'startpos',
      clock: { initial: 600_000, increment: 0 },
      state: {
        type: 'gameState',
        moves: '',
        wtime: 600_000,
        btime: 600_000,
        winc: 0,
        binc: 0,
        status: 'started',
      },
    });

    await vi.waitFor(() =>
      expect(controller.getState().whitePlayer?.name).toBe('Bob'),
    );
    expect(controller.getState().playerColor).toBe('b');
    expect(controller.getState().flipped).toBe(true);
    expect(sounds.play).toHaveBeenCalledWith('start');

    // Before ply 2, Lichess clocks do not count down locally
    await vi.advanceTimersByTimeAsync(2000);
    expect(controller.getState().clocks?.w).toBe(600_000);

    // Opponent (White) plays 1. f3, then Alice (Black) plays 1... e5 (ply 2 -> clock starts ticking)
    stream.push({
      type: 'gameState',
      moves: 'f2f3',
      wtime: 598_000,
      btime: 600_000,
      winc: 0,
      binc: 0,
      status: 'started',
    });
    await vi.waitFor(() => expect(controller.getState().moves).toHaveLength(1));
    expect(sounds.playMove).toHaveBeenLastCalledWith(
      'f3',
      expect.any(String),
      false,
      { side: 'opponent', outcome: undefined },
    );

    // Optimistic move by Alice
    expect(controller.playPlayerMove('e7e5')).toBe(true);
    expect(controller.getState().moves).toHaveLength(2);
    expect(sounds.playMove).toHaveBeenLastCalledWith(
      'e5',
      expect.any(String),
      false,
      { side: 'self', outcome: undefined },
    );

    // Server confirms 1... e5 and White plays 2. g4
    stream.push({
      type: 'gameState',
      moves: 'f2f3 e7e5 g2g4',
      wtime: 595_000,
      btime: 597_000,
      winc: 0,
      binc: 0,
      status: 'started',
    });
    await vi.waitFor(() => expect(controller.getState().moves).toHaveLength(3));
    expect(controller.getState().clocks).toEqual({ w: 595_000, b: 597_000 });

    // Local 100ms clock ticks Black's clock smoothly down
    await vi.advanceTimersByTimeAsync(1500);
    expect(controller.getState().clocks?.b).toBe(595_500);
    expect(controller.getState().clocks?.w).toBe(595_000);

    // Server sends authoritative checkmate finish
    stream.push({
      type: 'gameState',
      moves: 'f2f3 e7e5 g2g4 d8h4',
      wtime: 595_000,
      btime: 594_000,
      winc: 0,
      binc: 0,
      status: 'mate',
      winner: 'black',
    });

    await vi.waitFor(() =>
      expect(controller.getState().status).toBe('gameover'),
    );
    stream.close();
    await connectPromise;

    // Anti-cheat lock releases immediately when game ends
    expect(controller.getState().onlineGameActive).toBe(false);
    expect(isOnlineGameActive()).toBe(false);
    expect(lockEvents).toEqual([true, false]);

    expect(controller.getState().outcome).toMatchObject({
      result: '0-1',
      winner: 'b',
      reason: 'mate',
    });
    expect(saved).toHaveLength(1);
    expect(saved[0].id).toBe('lichess:https://lichess.org/game123');
    expect(saved[0].source).toBe('lichess');

    const tree = parseGame(saved[0].pgn);
    expect(mainline(tree).map((n) => n.san)).toEqual([
      null,
      'f3',
      'e5',
      'g4',
      'Qh4#',
    ]);
    expect(tree.tags.Site).toBe('https://lichess.org/game123');

    expect(controller.reviewFinishedGame()).toBe(true);
    expect(onReviewGame).toHaveBeenCalledWith(saved[0]);

    unsubLock();
    controller.dispose();
  });

  it('rolls back an optimistic move cleanly when the Lichess API rejects it', async () => {
    const stream = makeGameStreamController();
    const sounds = { play: vi.fn(), playMove: vi.fn(), stop: vi.fn() };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/board/game/stream/g99')) {
        return stream.response;
      }
      if (url.includes('/api/board/game/g99/move/e2e4')) {
        return new Response(JSON.stringify({ error: 'Not your turn' }), {
          status: 400,
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const controller = createLichessGameController({
      token: 'lip_tok',
      username: 'Alice',
      sounds,
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    const connectPromise = controller.connectToGame('g99');
    await Promise.resolve();

    stream.push({
      type: 'gameFull',
      id: 'g99',
      variant: { key: 'standard', name: 'Standard' },
      speed: 'rapid',
      rated: false,
      createdAt: Date.now(),
      white: { id: 'alice', name: 'Alice' },
      black: { id: 'bob', name: 'Bob' },
      initialFen: 'startpos',
      clock: { initial: 600_000, increment: 0 },
      state: {
        type: 'gameState',
        moves: '',
        wtime: 600_000,
        btime: 600_000,
        winc: 0,
        binc: 0,
        status: 'started',
      },
    });

    await vi.waitFor(() =>
      expect(controller.getState().whitePlayer?.name).toBe('Alice'),
    );
    const initialFen = controller.getState().fen;

    const acceptedPromise = controller.submitPlayerMove('e2e4');
    // Optimistically updated right away
    expect(controller.getState().moves).toHaveLength(1);
    expect(controller.getState().pendingMoveUci).toBe('e2e4');
    expect(controller.getState().fen).not.toBe(initialFen);

    expect(await acceptedPromise).toBe(false);

    // Rolled back cleanly to confirmed server state
    expect(controller.getState().moves).toHaveLength(0);
    expect(controller.getState().fen).toBe(initialFen);
    expect(controller.getState().pendingMoveUci).toBeNull();
    expect(controller.getState().error).toBe('Not your turn');
    expect(sounds.stop).toHaveBeenCalled();
    expect(sounds.play).toHaveBeenCalledWith('illegal');

    controller.leaveGame();
    stream.close();
    await connectPromise;
    expect(isOnlineGameActive()).toBe(false);
    controller.dispose();
  });

  it('transitions from seek to live game when gameStart arrives on event stream', async () => {
    const eventStream = makeGameStreamController();
    const gameStream = makeGameStreamController();

    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith('/api/stream/event')) {
          return eventStream.response;
        }
        if (url.endsWith('/api/board/seek')) {
          return new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new DOMException('Aborted', 'AbortError'));
            });
          });
        }
        if (url.endsWith('/api/board/game/stream/matched1')) {
          return gameStream.response;
        }
        throw new Error(`Unexpected URL ${url}`);
      },
    );

    const controller = createLichessGameController({
      token: 'lip_tok',
      username: 'Alice',
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    const seekPromise = controller.startSeek({
      rated: true,
      time: 10,
      increment: 0,
    });
    await vi.waitFor(() =>
      expect(controller.getState().status).toBe('seeking'),
    );

    eventStream.push({
      type: 'gameStart',
      game: { gameId: 'matched1', color: 'white' },
    });
    await seekPromise;

    await vi.waitFor(() =>
      expect(controller.getState().status).toBe('playing'),
    );
    expect(controller.getState().gameId).toBe('matched1');
    expect(isOnlineGameActive()).toBe(true);

    controller.dispose();
    eventStream.close();
    gameStream.close();
    expect(isOnlineGameActive()).toBe(false);
  });

  it('manages open Play-a-Friend links, direct challenges, draw offers, abort, and resign', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/stream/event')) {
        return makeGameStreamController().response;
      }
      if (url.endsWith('/api/challenge/open')) {
        return Response.json({
          challenge: {
            id: 'open1',
            url: 'https://lichess.org/open1',
            status: 'created',
            variant: { key: 'standard', name: 'Standard' },
            rated: false,
            speed: 'rapid',
            color: 'random',
          },
          urlWhite: 'https://lichess.org/open1?color=white',
          urlBlack: 'https://lichess.org/open1?color=black',
        });
      }
      if (url.endsWith('/api/challenge/Bob')) {
        return Response.json({
          challenge: {
            id: 'dir1',
            url: 'https://lichess.org/dir1',
            status: 'created',
            variant: { key: 'standard', name: 'Standard' },
            rated: true,
            speed: 'classical',
            color: 'white',
          },
        });
      }
      return Response.json({ ok: true });
    });

    const sounds = { play: vi.fn(), playMove: vi.fn(), stop: vi.fn() };
    const controller = createLichessGameController({
      token: 'lip_tok',
      username: 'Alice',
      sounds,
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    const link = await controller.createOpenChallengeLink({
      limitSeconds: 600,
      incrementSeconds: 5,
    });
    expect(link?.url).toBe('https://lichess.org/open1');
    expect(controller.getState().status).toBe('challenging');

    const direct = await controller.challengeUser('Bob', {
      limitSeconds: 900,
      incrementSeconds: 10,
      rated: true,
      color: 'white',
    });
    expect(direct?.id).toBe('dir1');

    expect(await controller.cancelOutgoingChallenge('dir1')).toBe(true);
    expect(controller.getState().status).toBe('idle');

    const stream = makeGameStreamController();
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/board/game/stream/g55')) return stream.response;
      return Response.json({ ok: true });
    });

    const connectPromise = controller.connectToGame('g55');
    await Promise.resolve();
    stream.push({
      type: 'gameFull',
      id: 'g55',
      variant: { key: 'standard', name: 'Standard' },
      speed: 'rapid',
      rated: true,
      createdAt: Date.now(),
      white: { id: 'alice', name: 'Alice' },
      black: { id: 'bob', name: 'Bob' },
      initialFen: 'startpos',
      clock: { initial: 600_000, increment: 0 },
      state: {
        type: 'gameState',
        moves: '',
        wtime: 600_000,
        btime: 600_000,
        winc: 0,
        binc: 0,
        status: 'started',
      },
    });
    await vi.waitFor(() => expect(controller.getState().canAbort).toBe(true));
    expect(controller.getState().canResign).toBe(false);
    expect(await controller.abort()).toBe(true);

    stream.push({
      type: 'gameState',
      moves: 'e2e4 e7e5',
      wtime: 598_000,
      btime: 598_000,
      winc: 0,
      binc: 0,
      status: 'started',
      bdraw: true,
    });
    await vi.waitFor(() => expect(controller.getState().canResign).toBe(true));
    expect(controller.getState().canAbort).toBe(false);
    expect(controller.getState().drawOffer).toEqual({ by: 'b' });
    expect(sounds.play).toHaveBeenCalledWith('draw-offer');
    expect(await controller.declineDraw()).toBe(true);
    expect(await controller.resign()).toBe(true);

    controller.dispose();
    stream.close();
    await connectPromise;
  });

  it('releases onlineGameLock when connectToGame fails with 404/401 or unsupported variant', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: 'Not found' }), { status: 404 }),
    );
    const controller = createLichessGameController({
      token: 'lip_tok',
      username: 'Alice',
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    await controller.connectToGame('missing99');
    expect(controller.getState().status).toBe('idle');
    expect(controller.getState().gameId).toBeNull();
    expect(controller.getState().onlineGameActive).toBe(false);
    expect(isOnlineGameActive()).toBe(false);
    expect(controller.getState().error).toMatch(/Not found/i);

    // Non-standard variant / invalid FEN must fail cleanly instead of reconnecting forever
    const badStream = makeGameStreamController();
    const fetchBad = vi.fn(async () => badStream.response);
    controller.dispose();

    const controller2 = createLichessGameController({
      token: 'lip_tok',
      username: 'Alice',
      fetchFn: fetchBad as unknown as typeof fetch,
      streamBaseBackoffMs: 50,
    });
    const p2 = controller2.connectToGame('variant1');
    await Promise.resolve();
    expect(isOnlineGameActive()).toBe(true);
    badStream.push({
      type: 'gameFull',
      id: 'variant1',
      variant: { key: 'chess960', name: 'Chess960' },
      speed: 'rapid',
      rated: false,
      createdAt: Date.now(),
      white: { id: 'alice', name: 'Alice' },
      black: { id: 'bob', name: 'Bob' },
      initialFen: 'not-a-fen',
      state: {
        type: 'gameState',
        moves: '',
        wtime: 600_000,
        btime: 600_000,
        winc: 0,
        binc: 0,
        status: 'started',
      },
    });
    await p2;
    expect(controller2.getState().status).toBe('idle');
    expect(isOnlineGameActive()).toBe(false);
    expect(controller2.getState().error).toBeTruthy();
    expect(fetchBad).toHaveBeenCalledTimes(1);
    controller2.dispose();
  });

  it('aborts in-flight challenge requests on cancel/connectToGame so late responses cannot clobber live state', async () => {
    let resolveOpen!: (res: Response) => void;
    const openDeferred = new Promise<Response>((res) => {
      resolveOpen = res;
    });
    const gameStream = makeGameStreamController();
    const eventStream = makeGameStreamController();

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/stream/event')) return eventStream.response;
      if (url.endsWith('/api/challenge/open')) return openDeferred;
      if (url.includes('/api/board/game/stream/')) return gameStream.response;
      return Response.json({ ok: true });
    });

    const controller = createLichessGameController({
      token: 'lip_tok',
      username: 'Alice',
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    const pOpen = controller.createOpenChallengeLink({
      limitSeconds: 300,
      incrementSeconds: 0,
    });
    expect(controller.getState().status).toBe('challenging');

    // Cancel before POST resolves must immediately return true and restore idle
    expect(await controller.cancelOutgoingChallenge()).toBe(true);
    expect(controller.getState().status).toBe('idle');

    // Connect to live game before stale open-challenge POST resolves
    const pGame = controller.connectToGame('live42');
    await Promise.resolve();
    expect(controller.getState().status).toBe('playing');
    expect(isOnlineGameActive()).toBe(true);

    // Late resolution of old challenge POST must NOT overwrite playing / onlineGameLock
    resolveOpen(
      Response.json({
        challenge: {
          id: 'openLate',
          url: 'https://lichess.org/openLate',
          status: 'created',
          variant: { key: 'standard', name: 'Standard' },
          rated: false,
          speed: 'blitz',
          color: 'random',
        },
      }),
    );
    expect(await pOpen).toBeNull();
    expect(controller.getState().status).toBe('playing');
    expect(isOnlineGameActive()).toBe(true);

    controller.dispose();
    gameStream.close();
    eventStream.close();
    await pGame;
  });

  it('plays move sound once when HTTP move POST resolves before stream gameState arrives, and recovers if seek closes unmatched', async () => {
    const gameStream = makeGameStreamController();
    const eventStream = makeGameStreamController();
    const sounds = { play: vi.fn(), playMove: vi.fn(), stop: vi.fn() };
    let closeSeekImmediately = false;

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/stream/event')) return eventStream.response;
      if (url.endsWith('/api/board/seek')) {
        if (closeSeekImmediately) return new Response('', { status: 200 });
        return new Response('', { status: 200 });
      }
      if (url.includes('/api/board/game/stream/g10'))
        return gameStream.response;
      if (url.includes('/api/board/game/g10/move/e2e4'))
        return Response.json({ ok: true });
      throw new Error(`Unexpected URL ${url}`);
    });

    const controller = createLichessGameController({
      token: 'lip_tok',
      username: 'Alice',
      sounds,
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    // Seek closes cleanly without gameStart -> recovers out of seeking after grace period
    closeSeekImmediately = true;
    await controller.startSeek({ time: 10, increment: 0, rated: true });
    await vi.advanceTimersByTimeAsync(3500);
    expect(controller.getState().status).toBe('idle');

    // Duplicate sound check
    const pConnect = controller.connectToGame('g10');
    await Promise.resolve();
    gameStream.push({
      type: 'gameFull',
      id: 'g10',
      variant: { key: 'standard', name: 'Standard' },
      speed: 'rapid',
      rated: true,
      createdAt: Date.now(),
      white: { id: 'alice', name: 'Alice' },
      black: { id: 'bob', name: 'Bob' },
      initialFen: 'startpos',
      clock: { initial: 600_000, increment: 0 },
      state: {
        type: 'gameState',
        moves: '',
        wtime: 600_000,
        btime: 600_000,
        winc: 0,
        binc: 0,
        status: 'started',
      },
    });
    await vi.waitFor(() =>
      expect(controller.getState().whitePlayer?.name).toBe('Alice'),
    );

    // HTTP POST resolves first, THEN stream emits gameState with e2e4
    expect(await controller.submitPlayerMove('e2e4')).toBe(true);
    expect(sounds.playMove).toHaveBeenCalledTimes(1);

    gameStream.push({
      type: 'gameState',
      moves: 'e2e4',
      wtime: 599_000,
      btime: 600_000,
      winc: 0,
      binc: 0,
      status: 'started',
    });
    await vi.waitFor(() =>
      expect(controller.getState().clocks?.w).toBe(599_000),
    );
    expect(sounds.playMove).toHaveBeenCalledTimes(1);

    controller.dispose();
    gameStream.close();
    eventStream.close();
    await pConnect;
  });

  it('handles optimistic move divergence on HTTP rejection, opponentGone/claimVictory, and incoming/declined challenge events', async () => {
    const eventStream = makeGameStreamController();
    const gameStream = makeGameStreamController();
    let resolveMove!: (res: Response) => void;
    let claimedVictory = false;
    let acceptedId: string | null = null;

    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.endsWith('/api/stream/event')) return eventStream.response;
      if (url.includes('/api/board/game/stream/gDiverge'))
        return gameStream.response;
      if (url.endsWith('/api/board/game/gDiverge/move/e2e4')) {
        return new Promise<Response>((resolve) => {
          resolveMove = resolve;
        });
      }
      if (url.endsWith('/api/board/game/gDiverge/claim-victory')) {
        claimedVictory = true;
        return Response.json({ ok: true });
      }
      if (url.endsWith('/api/challenge/inc1/accept')) {
        acceptedId = 'inc1';
        return Response.json({ ok: true });
      }
      if (url.endsWith('/api/challenge/bob')) {
        return Response.json({
          challenge: {
            id: 'chOut',
            url: 'https://lichess.org/chOut',
            status: 'created',
            challenger: { id: 'alice', name: 'Alice' },
            destUser: { id: 'bob', name: 'Bob' },
            variant: { key: 'standard', name: 'Standard' },
            rated: false,
            speed: 'blitz',
            timeControl: {
              type: 'clock',
              limit: 180,
              increment: 2,
              show: '3+2',
            },
            color: 'white',
          },
        });
      }
      return Response.json({ ok: true });
    });

    const controller = createLichessGameController({
      token: 'lip_tok',
      username: 'Alice',
      fetchFn: fetchMock as unknown as typeof fetch,
      streamBaseBackoffMs: 25,
    });

    const pEvents = controller.startEventStream();
    const pConnect = controller.connectToGame('gDiverge');
    await vi.waitFor(() =>
      expect(
        fetchMock.mock.calls.some(([u]) =>
          String(u).includes('/stream/gDiverge'),
        ),
      ).toBe(true),
    );
    gameStream.push({
      type: 'gameFull',
      id: 'gDiverge',
      variant: { key: 'standard', name: 'Standard' },
      speed: 'rapid',
      rated: true,
      createdAt: 1700000000000,
      white: { id: 'alice', name: 'Alice' },
      black: { id: 'bob', name: 'Bob' },
      initialFen: 'startpos',
      state: {
        type: 'gameState',
        moves: '',
        wtime: 600_000,
        btime: 600_000,
        winc: 0,
        binc: 0,
        status: 'started',
      },
    });
    await vi.waitFor(() =>
      expect(controller.getState().whitePlayer?.name).toBe('Alice'),
    );

    // Play optimistic move e2e4, then server rejects HTTP POST -> board rolls back cleanly
    const movePromise = controller.submitPlayerMove('e2e4');
    expect(controller.getState().moves).toHaveLength(1);
    expect(controller.getState().turn).toBe('b');

    resolveMove(
      new Response(JSON.stringify({ error: 'Not your turn' }), { status: 400 }),
    );
    expect(await movePromise).toBe(false);
    expect(controller.getState().moves).toHaveLength(0);
    expect(controller.getState().turn).toBe('w');
    expect(controller.getState().error).toMatch(/Not your turn/i);

    // opponentGone event sets claimable victory flag -> claimVictory calls endpoint
    gameStream.push({
      type: 'opponentGone',
      gone: true,
      claimWinInSeconds: 0,
    });
    await vi.waitFor(() =>
      expect(controller.getState().opponentGone).toEqual({
        gone: true,
        claimWinInSeconds: 0,
      }),
    );
    await controller.claimVictory();
    expect(claimedVictory).toBe(true);

    // Incoming challenge + challengeDeclined via account event stream
    eventStream.push({
      type: 'challenge',
      challenge: {
        id: 'inc1',
        status: 'created',
        challenger: { id: 'carol', name: 'Carol', rating: 1700 },
        destUser: { id: 'alice', name: 'Alice', rating: 1755 },
        variant: { key: 'standard', name: 'Standard' },
        rated: true,
        speed: 'rapid',
        timeControl: { type: 'clock', limit: 600, increment: 0, show: '10+0' },
        color: 'random',
        finalColor: 'white',
      },
    });
    await vi.waitFor(() =>
      expect(
        controller.getState().incomingChallenges.some((c) => c.id === 'inc1'),
      ).toBe(true),
    );
    await controller.acceptIncomingChallenge('inc1');
    expect(acceptedId).toBe('inc1');

    // Finish active game before starting outgoing challenge, then simulate declined outgoing challenge
    controller.leaveGame();
    await controller.challengeUser('bob', {
      limitSeconds: 180,
      incrementSeconds: 2,
      rated: false,
    });
    expect(controller.getState().status).toBe('challenging');

    eventStream.push({
      type: 'challengeDeclined',
      challenge: {
        id: 'chOut',
        status: 'declined',
        challenger: { id: 'alice', name: 'Alice' },
        variant: { key: 'standard', name: 'Standard' },
        rated: false,
        speed: 'blitz',
        timeControl: { type: 'clock', limit: 180, increment: 2, show: '3+2' },
        color: 'white',
        declineReason: 'later',
      },
    });
    await vi.waitFor(() =>
      expect(controller.getState().error).toMatch(/declined/i),
    );
    expect(controller.getState().status).toBe('idle');

    controller.dispose();
    gameStream.close();
    eventStream.close();
    await Promise.all([pConnect, pEvents]);
  });

  it('rolls back rejected optimistic move even when a same-ply gameState arrives in flight, incrementing moveRollbackCount and preserving draw offers', async () => {
    const gameStream = makeGameStreamController();
    let rejectMove!: (res: Response) => void;
    let moveCount = 0;

    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.includes('/api/board/game/stream/gLock')) {
        return gameStream.response;
      }
      if (url.includes('/api/board/game/gLock/move/')) {
        moveCount += 1;
        if (moveCount === 1) {
          return new Promise<Response>((resolve) => {
            rejectMove = resolve;
          });
        }
        return Response.json({ ok: true });
      }
      return Response.json({ ok: true });
    });

    const controller = createLichessGameController({
      token: 'lip_tok',
      username: 'alice',
      fetchFn: fetchMock as unknown as typeof fetch,
      saveGame: vi.fn().mockResolvedValue(undefined),
    });

    const pConnect = controller.connectToGame('gLock');
    // Before gameFull arrives, board is not ready and moves are blocked
    expect(controller.getState().gameReady).toBe(false);
    expect(controller.playPlayerMove('e2e4')).toBe(false);

    gameStream.push({
      type: 'gameFull',
      id: 'gLock',
      rated: true,
      variant: { key: 'standard', name: 'Standard' },
      speed: 'rapid',
      clock: { initial: 600_000, increment: 0 },
      white: { id: 'alice', name: 'Alice', rating: 1750 },
      black: { id: 'bob', name: 'Bob', rating: 1740 },
      initialFen: 'startpos',
      state: {
        type: 'gameState',
        moves: '',
        wtime: 600_000,
        btime: 600_000,
        winc: 0,
        binc: 0,
        status: 'started',
      },
    });
    await vi.waitFor(() => expect(controller.getState().gameReady).toBe(true));

    // Play optimistic move e2e4
    const firstMove = controller.submitPlayerMove('e2e4');
    expect(controller.getState().pendingMoveUci).toBe('e2e4');
    expect(controller.getState().turn).toBe('b');

    // Server sends a same-ply gameState (e.g. opponent draw offer) while move POST is in flight
    gameStream.push({
      type: 'gameState',
      moves: '',
      wtime: 598_000,
      btime: 600_000,
      winc: 0,
      binc: 0,
      status: 'started',
      bdraw: true,
    });
    await vi.waitFor(() =>
      expect(controller.getState().drawOffer).toEqual({ by: 'b' }),
    );
    expect(controller.getState().pendingMoveUci).toBe('e2e4');

    // Now the in-flight move POST fails
    rejectMove(
      new Response(JSON.stringify({ error: 'Move failed' }), { status: 400 }),
    );
    expect(await firstMove).toBe(false);

    // Must cleanly roll back without deadlocking, preserving drawOffer and incrementing moveRollbackCount
    expect(controller.getState().pendingMoveUci).toBeNull();
    expect(controller.getState().turn).toBe('w');
    expect(controller.getState().moves).toHaveLength(0);
    expect(controller.getState().drawOffer).toEqual({ by: 'b' });
    expect(controller.getState().moveRollbackCount).toBe(1);

    // Player can immediately submit a new move
    expect(await controller.submitPlayerMove('d2d4')).toBe(true);
    expect(controller.getState().moves).toHaveLength(1);

    controller.dispose();
    gameStream.close();
    await pConnect;
  });

  it('restarts dead event stream after 4xx error, handles missing token safely, deduplicates concurrent cancels/actions, and fires onUnauthorized on 401', async () => {
    let eventStreamCalls = 0;
    let cancelCalls = 0;
    let resolveCancelA!: (res: Response) => void;
    let abortCalls = 0;
    const secondEventStream = makeGameStreamController();

    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.endsWith('/api/stream/event')) {
        eventStreamCalls += 1;
        if (eventStreamCalls === 1) {
          return new Response('Forbidden', { status: 403 });
        }
        return secondEventStream.response;
      }
      if (url.endsWith('/api/challenge/open')) {
        return Response.json({
          challenge: {
            id: cancelCalls === 0 ? 'chA' : 'chB',
            url: 'https://lichess.org/ch',
            status: 'created',
            variant: { key: 'standard', name: 'Standard' },
            rated: false,
            speed: 'rapid',
            color: 'random',
          },
        });
      }
      if (url.endsWith('/api/challenge/chA/cancel')) {
        cancelCalls += 1;
        return new Promise<Response>((resolve) => {
          resolveCancelA = resolve;
        });
      }
      if (url.includes('/api/board/game/stream/g401')) {
        return new Response('Unauthorized', { status: 401 });
      }
      if (url.endsWith('/api/board/game/gAct/abort')) {
        abortCalls += 1;
        return new Promise<Response>(() => {});
      }
      return Response.json({ ok: true });
    });

    // Missing token resolves cleanly without unhandled rejection
    const signedOut = createLichessGameController({
      token: null,
      fetchFn: fetchMock as unknown as typeof fetch,
    });
    await expect(signedOut.startEventStream()).resolves.toBeUndefined();
    await expect(
      signedOut.startSeek({ rated: true, time: 10, increment: 0 }),
    ).resolves.toBeUndefined();
    await expect(signedOut.connectToGame('g1')).resolves.toBeUndefined();
    await expect(signedOut.createOpenChallengeLink()).resolves.toBeNull();
    expect(signedOut.getState().error).toMatch(/Sign in with Lichess/i);
    signedOut.dispose();

    const onUnauthorized = vi.fn();
    const controller = createLichessGameController({
      token: 'lip_tok',
      username: 'alice',
      onUnauthorized,
      fetchFn: fetchMock as unknown as typeof fetch,
      saveGame: vi.fn().mockResolvedValue(undefined),
    });

    // First event stream fails with 403 -> clears eventAbort so subsequent call restarts it
    await controller.startEventStream();
    expect(eventStreamCalls).toBe(1);
    expect(controller.getState().reconnecting).toBe(false);

    const pEvents2 = controller.startEventStream();
    expect(eventStreamCalls).toBe(2);

    // Challenge A -> concurrent double cancel fires only 1 POST and clears state synchronously
    await controller.createOpenChallengeLink({
      limitSeconds: 600,
      incrementSeconds: 0,
      rated: false,
    });
    expect(controller.getState().openChallenge?.id).toBe('chA');

    const pCancel1 = controller.cancelOutgoingChallenge();
    expect(controller.getState().status).toBe('idle');
    expect(controller.getState().openChallenge).toBeNull();
    const pCancel2 = controller.cancelOutgoingChallenge('chA');
    expect(cancelCalls).toBe(1);

    // Start challenge B while cancel A is still pending -> late cancel A settlement must NOT wipe B
    await controller.createOpenChallengeLink({
      limitSeconds: 600,
      incrementSeconds: 0,
      rated: false,
    });
    expect(controller.getState().openChallenge?.id).toBe('chB');
    resolveCancelA(new Response('Not found', { status: 404 }));
    await Promise.all([pCancel1, pCancel2]);
    expect(controller.getState().status).toBe('challenging');
    expect(controller.getState().openChallenge?.id).toBe('chB');

    // 401 notifies onUnauthorized
    await controller.connectToGame('g401');
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    // Dedupe concurrent abort action
    const gStream = makeGameStreamController();
    fetchMock.mockImplementationOnce(async () => gStream.response);
    const pAct = controller.connectToGame('gAct');
    gStream.push({
      type: 'gameFull',
      id: 'gAct',
      rated: false,
      variant: { key: 'standard', name: 'Standard' },
      speed: 'rapid',
      white: { id: 'alice', name: 'Alice' },
      black: { id: 'bob', name: 'Bob' },
      initialFen: 'startpos',
      state: {
        type: 'gameState',
        moves: '',
        wtime: 600_000,
        btime: 600_000,
        winc: 0,
        binc: 0,
        status: 'started',
      },
    });
    await vi.waitFor(() => expect(controller.getState().gameReady).toBe(true));
    void controller.abort();
    void controller.abort();
    expect(abortCalls).toBe(1);

    controller.dispose();
    gStream.close();
    secondEventStream.close();
    await Promise.all([pEvents2, pAct]);
  });

  it('ignores replayed gameStart events for an already-finished game', async () => {
    let eventStreamCalls = 0;
    let gameStreamCalls = 0;
    const evStream = makeGameStreamController();
    const gStream = makeGameStreamController();
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/stream/event')) {
        eventStreamCalls += 1;
        return evStream.response;
      }
      if (url.endsWith('/api/board/game/stream/gDone')) {
        gameStreamCalls += 1;
        return gStream.response;
      }
      throw new Error(`Unexpected fetch ${url}`);
    });
    const controller = createLichessGameController({
      token: 'tok',
      username: 'Alice',
      fetchFn: fetchMock,
      streamBaseBackoffMs: 1,
      streamMaxBackoffMs: 2,
    });

    const pGame = controller.connectToGame('gDone');
    gStream.push({
      type: 'gameFull',
      id: 'gDone',
      rated: false,
      variant: { key: 'standard', name: 'Standard' },
      speed: 'rapid',
      white: { id: 'alice', name: 'Alice' },
      black: { id: 'bob', name: 'Bob' },
      initialFen: 'startpos',
      state: {
        type: 'gameState',
        moves: 'e2e4 e7e5',
        wtime: 600_000,
        btime: 600_000,
        winc: 0,
        binc: 0,
        status: 'resign',
        winner: 'black',
      },
    });
    await vi.waitFor(
      () => expect(controller.getState().status).toBe('gameover'),
      { timeout: 1000 },
    );

    // Simulate a reconnected event stream replaying gameStart for gDone.
    const pEvents = controller.startEventStream();
    await vi.waitFor(() => expect(eventStreamCalls).toBe(1), { timeout: 1000 });
    evStream.push({
      type: 'gameStart',
      game: { gameId: 'gDone', color: 'white', speed: 'rapid' },
    });
    await vi.advanceTimersByTimeAsync(25);
    expect(gameStreamCalls).toBe(1);
    expect(controller.getState().status).toBe('gameover');

    controller.dispose();
    gStream.close();
    evStream.close();
    await Promise.all([pGame, pEvents]);
  });
});
