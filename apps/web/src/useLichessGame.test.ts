import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mainline, parseGame } from '@openchess/core';
import type { ImportedGame } from './data';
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
    expect(sounds.playMove).toHaveBeenLastCalledWith('f3', expect.any(String), false);

    // Optimistic move by Alice
    expect(controller.playPlayerMove('e7e5')).toBe(true);
    expect(controller.getState().moves).toHaveLength(2);
    expect(sounds.playMove).toHaveBeenLastCalledWith('e5', expect.any(String), false);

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

    await vi.waitFor(() => expect(controller.getState().status).toBe('gameover'));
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

    const controller = createLichessGameController({
      token: 'lip_tok',
      username: 'Alice',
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
    expect(await controller.declineDraw()).toBe(true);
    expect(await controller.resign()).toBe(true);

    controller.dispose();
    stream.close();
    await connectPromise;
  });
});
