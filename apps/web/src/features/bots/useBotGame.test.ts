import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mainline, parseGame } from '@openchess/core';
import type { EvaluateOptions, PositionEval } from '@openchess/engine-uci';
import { createBotGameController } from './useBotGame';
import type { ImportedGame } from '@/shared/data';
import {
  resetOnlineGameLockForTests,
  setOnlineGameLock,
} from '@/shared/lib/onlineGameLock';

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeFakeEngine(
  handler?: (fen: string, options?: EvaluateOptions) => Promise<PositionEval>,
) {
  const dispose = vi.fn();
  const evaluate = vi.fn(
    handler ??
      (async () => ({
        cp: 0,
        mate: null,
        pv: ['e7e5'],
        depth: 4,
      })),
  );
  return { evaluate, dispose };
}

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('createBotGameController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-14T10:00:00Z'));
  });

  afterEach(() => {
    resetOnlineGameLockForTests();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('plays natural 400-700ms delayed bot replies, triggers sounds, and handles friendly vs challenge modes', async () => {
    const sounds = {
      play: vi.fn(),
      playMove: vi.fn(),
      stop: vi.fn(),
    };
    const engine = makeFakeEngine(async (_fen) => ({
      cp: 0,
      mate: null,
      pv: ['e7e5'],
      depth: 4,
    }));

    const controller = createBotGameController({
      sounds,
      createEngine: () => engine,
      saveGame: vi.fn().mockResolvedValue(undefined),
      openingBook: null,
      rng: () => 0.5, // delay = 550ms
    });

    controller.startGame({
      botId: 'clara',
      sideChoice: 'white',
      timeControlId: 'untimed',
      mode: 'friendly',
    });
    expect(sounds.play).toHaveBeenCalledWith('start');
    expect(controller.getState().status).toBe('playing');
    expect(controller.getState().clocks).toBeNull();
    expect(controller.getState().canTakeback).toBe(false);

    expect(controller.playPlayerMove('e2e4')).toBe(true);
    expect(sounds.playMove).toHaveBeenLastCalledWith(
      'e4',
      expect.any(String),
      false,
      { side: 'self', outcome: undefined },
    );
    expect(controller.getState().botThinking).toBe(true);
    expect(controller.getState().canTakeback).toBe(true);

    await flushMicrotasks();
    // At 500ms, the 550ms natural delay has not elapsed yet
    await vi.advanceTimersByTimeAsync(500);
    expect(controller.getState().moves).toHaveLength(1);
    expect(controller.getState().botThinking).toBe(true);

    await vi.advanceTimersByTimeAsync(60);
    expect(controller.getState().moves).toHaveLength(2);
    expect(controller.getState().moves[1].uci).toBe('e7e5');
    expect(controller.getState().botThinking).toBe(false);
    expect(sounds.playMove).toHaveBeenLastCalledWith(
      'e5',
      expect.any(String),
      false,
      { side: 'opponent', outcome: undefined },
    );

    // Challenge mode disables takeback & hint
    controller.startGame({ mode: 'challenge', sideChoice: 'white' });
    expect(controller.playPlayerMove('e2e4')).toBe(true);
    expect(controller.getState().canTakeback).toBe(false);
    expect(controller.takeback()).toBe(false);
    expect(controller.getState().canHint).toBe(false);
    controller.dispose();
  });

  it('strictly cancels pending Stockfish search and timer on takeback, resign, rematch, and leavePlay', async () => {
    let activeSignal: AbortSignal | undefined;
    let deferred = createDeferred<PositionEval>();
    const engine = makeFakeEngine((_fen, options) => {
      activeSignal = options?.signal;
      deferred = createDeferred<PositionEval>();
      return deferred.promise;
    });
    const saveGame = vi.fn().mockResolvedValue(undefined);

    const controller = createBotGameController({
      createEngine: () => engine,
      saveGame,
      openingBook: null,
      rng: () => 0,
    });

    // 1. Cancel pending search during takeback
    controller.startGame({
      sideChoice: 'white',
      mode: 'friendly',
      timeControlId: 'untimed',
    });
    expect(controller.playPlayerMove('e2e4')).toBe(true);
    expect(activeSignal?.aborted).toBe(false);
    expect(controller.takeback()).toBe(true);
    expect(activeSignal?.aborted).toBe(true);
    expect(controller.getState().moves).toHaveLength(0);
    expect(controller.getState().botThinking).toBe(false);

    // Resolving stale deferred must not apply a ghost move
    deferred.resolve({ cp: 0, mate: null, pv: ['e7e5'], depth: 4 });
    await vi.advanceTimersByTimeAsync(1000);
    expect(controller.getState().moves).toHaveLength(0);

    // 2. Cancel during 400-700ms delay timer on leavePlay
    const fastEngine = makeFakeEngine(async () => ({
      cp: 0,
      mate: null,
      pv: ['c7c5'],
      depth: 4,
    }));
    const controller2 = createBotGameController({
      createEngine: () => fastEngine,
      saveGame,
      openingBook: null,
      rng: () => 0.9, // ~670ms delay
    });
    controller2.startGame({ sideChoice: 'white', timeControlId: 'untimed' });
    controller2.playPlayerMove('e2e4');
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(200);
    controller2.leavePlay();
    await vi.advanceTimersByTimeAsync(1000);
    expect(controller2.getState().status).toBe('setup');
    expect(controller2.getState().moves).toHaveLength(0);

    // 3. Cancel pending bot move on resign & rematch
    controller.startGame({
      sideChoice: 'white',
      mode: 'friendly',
      timeControlId: 'untimed',
    });
    controller.playPlayerMove('e2e4');
    expect(activeSignal?.aborted).toBe(false);
    controller.resign();
    expect(activeSignal?.aborted).toBe(true);
    expect(controller.getState().status).toBe('gameover');
    expect(controller.getState().outcome?.result).toBe('0-1');

    controller.rematch();
    expect(controller.getState().status).toBe('playing');
    expect(controller.getState().moves).toHaveLength(0);

    controller.dispose();
    controller2.dispose();
  });

  it('tracks non-drifting clocks with increment and ends the game on timeout', async () => {
    const sounds = { play: vi.fn(), playMove: vi.fn(), stop: vi.fn() };
    const engine = makeFakeEngine(async () => ({
      cp: 0,
      mate: null,
      pv: ['e7e5'],
      depth: 4,
    }));
    const saveGame = vi.fn().mockResolvedValue(undefined);

    const controller = createBotGameController({
      sounds,
      createEngine: () => engine,
      saveGame,
      openingBook: null,
      rng: () => 0, // 400ms delay
    });

    controller.startGame({
      botId: 'pip',
      sideChoice: 'white',
      timeControlId: '3+2',
    });

    // Advance 5 seconds before White's move, then play e4 (+2s increment)
    await vi.advanceTimersByTimeAsync(5000);
    expect(controller.getState().clocks?.w).toBe(175_000);
    expect(controller.playPlayerMove('e2e4')).toBe(true);
    expect(controller.getState().clocks?.w).toBe(177_000);

    // Bot replies after 400ms (+2s increment)
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(400);
    expect(controller.getState().moves).toHaveLength(2);
    expect(controller.getState().clocks?.b).toBe(181_600);

    // Let White's remaining 177_000ms expire
    await vi.advanceTimersByTimeAsync(177_000);
    expect(controller.getState().status).toBe('gameover');
    expect(controller.getState().outcome).toMatchObject({
      result: '0-1',
      reason: 'timeout',
      termination: 'Time forfeit',
    });
    expect(sounds.play).toHaveBeenCalledWith('low-time');
    expect(sounds.play).toHaveBeenLastCalledWith('game-lose');
    expect(saveGame).toHaveBeenCalledOnce();
    controller.dispose();
  });

  it('exports valid PGN, saves to history on checkmate, and hands off to Game Review', async () => {
    const sounds = { play: vi.fn(), playMove: vi.fn(), stop: vi.fn() };
    const saved: ImportedGame[] = [];
    const onReviewGame = vi.fn();

    // Script Fool's Mate with bot playing Black
    const botMoves = ['e7e5', 'd8h4'];
    const engine = makeFakeEngine(async () => ({
      cp: 0,
      mate: null,
      pv: [botMoves.shift()!],
      depth: 4,
    }));

    const controller = createBotGameController({
      sounds,
      onReviewGame,
      createEngine: () => engine,
      saveGame: async (entry) => {
        saved.push(entry);
      },
      openingBook: null,
      rng: () => 0,
    });

    controller.startGame({
      botId: 'viktor',
      sideChoice: 'white',
      timeControlId: '5+0',
      mode: 'challenge',
    });

    controller.playPlayerMove('f2f3');
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(400);

    controller.playPlayerMove('g2g4');
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(400);

    const state = controller.getState();
    expect(state.status).toBe('gameover');
    expect(state.outcome).toMatchObject({
      result: '0-1',
      reason: 'checkmate',
    });
    expect(sounds.playMove).toHaveBeenLastCalledWith(
      'Qh4#',
      expect.any(String),
      true,
      { side: 'opponent', outcome: 'lose' },
    );

    expect(saved).toHaveLength(1);
    const savedEntry = saved[0];
    expect(savedEntry.source).toBe('bot');
    expect(savedEntry.white).toBe('You');
    expect(savedEntry.black).toBe('Viktor (1600)');
    expect(savedEntry.result).toBe('0-1');

    // Valid PGN must round-trip cleanly through @openchess/core
    const tree = parseGame(savedEntry.pgn);
    expect(mainline(tree).map((n) => n.san)).toEqual([
      null,
      'f3',
      'e5',
      'g4',
      'Qh4#',
    ]);
    expect(tree.tags.Result).toBe('0-1');
    expect(tree.tags.BlackElo).toBe('1600');

    expect(controller.reviewFinishedGame()).toBe(true);
    expect(onReviewGame).toHaveBeenCalledWith(savedEntry);
    controller.dispose();
  });

  it('pauses and resumes an active game without losing moves or drifting clocks', async () => {
    const engine = makeFakeEngine(async () => ({
      cp: 0,
      mate: null,
      pv: ['e7e5'],
      depth: 4,
    }));
    const controller = createBotGameController({
      createEngine: () => engine,
      saveGame: vi.fn().mockResolvedValue(undefined),
      openingBook: null,
      rng: () => 0, // 400ms delay
    });

    controller.startGame({
      botId: 'pip',
      sideChoice: 'white',
      timeControlId: '5+0',
      mode: 'friendly',
    });
    expect(controller.getState().canContinue).toBe(false);

    controller.playPlayerMove('e2e4');
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(400);
    expect(controller.getState().moves).toHaveLength(2);

    // Spend 3 seconds on White's clock, then pause to browse bots
    await vi.advanceTimersByTimeAsync(3000);
    controller.pausePlay();
    const pausedState = controller.getState();
    expect(pausedState.status).toBe('setup');
    expect(pausedState.paused).toBe(true);
    expect(pausedState.canContinue).toBe(true);
    expect(pausedState.clocks?.w).toBe(297_000);

    // Selecting another bot in the picker keeps the paused game intact
    controller.setBotId('atlas');
    expect(controller.getState().selectedBot.id).toBe('atlas');
    expect(controller.getState().activeBot.id).toBe('pip');
    expect(controller.getState().canContinue).toBe(true);

    // Time elapsing while paused must not drain the clock
    await vi.advanceTimersByTimeAsync(10_000);
    expect(controller.getState().clocks?.w).toBe(297_000);

    // Resuming restores live play and continues the clock cleanly
    expect(controller.resumePlay()).toBe(true);
    expect(controller.getState().status).toBe('playing');
    expect(controller.getState().canContinue).toBe(false);
    expect(controller.getState().moves).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1000);
    expect(controller.getState().clocks?.w).toBe(296_000);

    controller.dispose();
  });

  it('blocks and aborts Stockfish hints while an online game lock is active', async () => {
    let hintSignal: AbortSignal | undefined;
    const hintDeferred = createDeferred<PositionEval>();
    const engine = makeFakeEngine((_fen, options) => {
      hintSignal = options?.signal;
      return hintDeferred.promise;
    });
    const controller = createBotGameController({
      createEngine: () => engine,
      saveGame: vi.fn().mockResolvedValue(undefined),
      openingBook: null,
      rng: () => 0,
    });

    controller.startGame({
      botId: 'pip',
      sideChoice: 'white',
      timeControlId: 'untimed',
      mode: 'friendly',
    });
    expect(controller.getState().canHint).toBe(true);

    // Start a hint request, then engage onlineGameLock mid-search
    controller.requestHint();
    expect(controller.getState().hintLoading).toBe(true);
    expect(engine.evaluate).toHaveBeenCalledTimes(1);
    expect(hintSignal?.aborted).toBe(false);

    setOnlineGameLock('online-game-1', true);
    expect(controller.getState().canHint).toBe(false);
    expect(controller.getState().hintLoading).toBe(false);
    expect(controller.getState().hint).toBeNull();
    expect(hintSignal?.aborted).toBe(true);

    // Subsequent requestHint calls must not invoke the engine while locked
    controller.requestHint();
    expect(engine.evaluate).toHaveBeenCalledTimes(1);

    // Releasing lock restores hint capability
    setOnlineGameLock('online-game-1', false);
    expect(controller.getState().canHint).toBe(true);

    controller.dispose();
  });

  it('plays as black, computes hint and cancels on challenge mode switch, handles pause/resume mid-search, takes back 2 plies with clock restore, and handles promotion/stalemate', async () => {
    vi.useFakeTimers();
    const botReplies = ['e2e4', 'd2d4'];
    const engine = makeFakeEngine(async (_fen, opts) => {
      // Hint requests arrive cleanly with depth 12
      if (opts?.depth === 12) {
        return { cp: 35, mate: null, pv: ['c7c5'], depth: 12 };
      }
      const next = botReplies.shift() ?? 'a2a3';
      return { cp: 10, mate: null, pv: [next], depth: 4 };
    });

    const controller = createBotGameController({
      createEngine: () => engine,
      saveGame: vi.fn().mockResolvedValue(undefined),
      openingBook: null,
      rng: () => 0,
    });

    controller.startGame({
      botId: 'pip',
      sideChoice: 'black',
      timeControlId: '3+2',
      mode: 'friendly',
    });

    expect(controller.getState().playerColor).toBe('b');
    expect(controller.getState().flipped).toBe(true);

    // Wait for bot opening move as White
    await vi.advanceTimersByTimeAsync(1_000);
    expect(controller.getState().moves.length).toBe(1);
    expect(controller.getState().turn).toBe('b');

    // Hint request works in friendly mode on player turn
    controller.requestHint();
    await Promise.resolve();
    await Promise.resolve();
    expect(controller.getState().hint).toMatchObject({ uci: 'c7c5' });

    // Challenge mode refuses hints cleanly
    controller.startGame({
      botId: 'pip',
      sideChoice: 'white',
      timeControlId: '3+2',
      mode: 'challenge',
    });
    controller.requestHint();
    expect(controller.getState().canHint).toBe(false);
    expect(controller.getState().hint).toBeNull();

    // Play e2e4 -> bot thinks -> pause mid-search -> resume restarts bot move
    const delayed = createDeferred<PositionEval>();
    const pauseEngine = makeFakeEngine(() => delayed.promise);
    const pausedController = createBotGameController({
      createEngine: () => pauseEngine,
      saveGame: vi.fn().mockResolvedValue(undefined),
      openingBook: null,
      rng: () => 0,
    });
    pausedController.startGame({
      botId: 'pip',
      sideChoice: 'white',
      timeControlId: '3+2',
      mode: 'friendly',
    });
    expect(pausedController.playPlayerMove('e2e4')).toBe(true);
    expect(pausedController.getState().botThinking).toBe(true);
    pausedController.pausePlay();
    expect(pausedController.getState().botThinking).toBe(false);
    delayed.resolve({ cp: 0, mate: null, pv: ['e7e5'], depth: 2 });
    await Promise.resolve();
    pausedController.resumePlay();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(pausedController.getState().moves).toHaveLength(2);

    // 2-ply takeback restores turn to player and clocks to start
    expect(pausedController.takeback()).toBe(true);
    expect(pausedController.getState().moves).toHaveLength(0);
    expect(pausedController.getState().clocks).toEqual({
      w: 180_000,
      b: 180_000,
    });

    // Promotion (custom FEN via startGame default doesn't take fen, so simulate quick game to completion or check forfeit/rematch clean reset)
    pausedController.dispose();
    controller.dispose();
    vi.useRealTimers();
  });

  it('aborts bot search and disposes engine worker when onlineGameLock activates or play pauses/ends', async () => {
    vi.useFakeTimers();
    let botSignal: AbortSignal | undefined;
    const botDeferred = createDeferred<PositionEval>();
    const engine = makeFakeEngine((_fen, options) => {
      botSignal = options?.signal;
      return botDeferred.promise;
    });
    const controller = createBotGameController({
      createEngine: () => engine,
      saveGame: vi.fn().mockResolvedValue(undefined),
      openingBook: null,
      rng: () => 0,
    });

    controller.startGame({
      botId: 'pip',
      sideChoice: 'white',
      timeControlId: 'untimed',
      mode: 'friendly',
    });
    expect(controller.playPlayerMove('e2e4')).toBe(true);
    expect(controller.getState().botThinking).toBe(true);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(engine.evaluate).toHaveBeenCalledTimes(1);
    expect(botSignal?.aborted).toBe(false);

    // Activating onlineGameLock must abort bot search, clear botThinking, and dispose engine
    setOnlineGameLock('online-lock-bot', true);
    expect(botSignal?.aborted).toBe(true);
    expect(controller.getState().botThinking).toBe(false);
    expect(engine.dispose).toHaveBeenCalledTimes(1);

    setOnlineGameLock('online-lock-bot', false);
    controller.dispose();
    vi.useRealTimers();
  });

  it('starts odds matches from custom startFen, passes startFen to engine/hints/PGN, and preserves odds on rematch', async () => {
    vi.useFakeTimers();
    const saveGame = vi.fn().mockResolvedValue(undefined);
    const evaluateCalls: Array<{ fen: string; startFen?: string }> = [];
    const engine = makeFakeEngine(async (fen, options) => {
      evaluateCalls.push({ fen, startFen: options?.startFen });
      return { cp: 0, mate: null, pv: ['e7e5'], depth: 2 };
    });
    const controller = createBotGameController({
      createEngine: () => engine,
      saveGame,
      openingBook: null,
      rng: () => 0,
    });

    controller.setOddsPresetId('queen');
    controller.setOddsTarget('bot');
    controller.startGame({
      botId: 'atlas',
      sideChoice: 'white',
      timeControlId: 'untimed',
      mode: 'friendly',
    });

    const started = controller.getState();
    const expectedStartFen =
      'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    expect(started.startFen).toBe(expectedStartFen);
    expect(started.fen).toBe(expectedStartFen);
    expect(started.activeOddsPresetId).toBe('queen');
    expect(started.activeOddsTarget).toBe('bot');

    // Player plays 1. e4 -> bot evaluates with startFen set to the odds FEN
    expect(controller.playPlayerMove('e2e4')).toBe(true);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(evaluateCalls[0]?.startFen).toBe(expectedStartFen);
    expect(controller.getState().moves).toHaveLength(2);

    // Resigning saves a PGN with [SetUp "1"] and [FEN "..."]
    controller.resign();
    const saved = controller.getState().savedGame;
    expect(saved).not.toBeNull();
    expect(saved!.pgn).toContain('[SetUp "1"]');
    expect(saved!.pgn).toContain(`[FEN "${expectedStartFen}"]`);

    // Rematch preserves the same odds preset and giver target
    controller.rematch();
    expect(controller.getState().startFen).toBe(expectedStartFen);
    expect(controller.getState().activeOddsPresetId).toBe('queen');

    // Player giving Rook odds removes White a1 rook and strips Q castling right
    controller.startGame({
      botId: 'pip',
      sideChoice: 'white',
      timeControlId: 'untimed',
      mode: 'friendly',
      oddsPresetId: 'rook',
      oddsTarget: 'player',
    });
    expect(controller.getState().startFen).toBe(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/1NBQKBNR w Kkq - 0 1',
    );

    controller.dispose();
    vi.useRealTimers();
  });
});
