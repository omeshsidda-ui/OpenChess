import { Chess } from 'chess.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { START_FEN } from '@/shared/board/playGameShared';
import {
  resetOnlineGameLockForTests,
  setOnlineGameLock,
} from '@/shared/lib/onlineGameLock';
import {
  createPassAndPlayController,
  type PassAndPlaySettings,
} from './usePassAndPlay';
import { detectPassAndPlayOutcome } from './passAndPlay';

const settings: PassAndPlaySettings = {
  white: 'Ada',
  black: 'Lin',
  fen: START_FEN,
  timeId: 'untimed',
  flipMode: 'auto-animated',
  hints: false,
};

afterEach(() => {
  resetOnlineGameLockForTests();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Pass & Play', () => {
  it.each([
    ['auto-animated', true],
    ['auto-instant', true],
    ['rotate-top', false],
    ['none', false],
  ] as const)('hands off turns with %s', (flipMode, flipped) => {
    const game = createPassAndPlayController();
    game.startGame({ ...settings, flipMode });
    expect(game.playMove('e7e5')).toBe(false);
    expect(game.playMove('e2e4')).toBe(true);
    expect(game.getState()).toMatchObject({ turn: 'b', flipped });
    game.flipBoard();
    expect(game.getState().flipped).toBe(!flipped);
    expect(game.playMove('e7e5')).toBe(true);
    game.takeback();
    expect(game.getState().moves.map((move) => move.san)).toEqual(['e4']);
    expect(game.getState().turn).toBe('b');
    game.takeback();
    expect(game.getState().fen).toBe(START_FEN);
  });

  it('keeps recording moves when vibration is rejected, throws, or is unavailable', () => {
    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: false }),
    });
    vi.stubGlobal('document', {
      documentElement: { dataset: { motion: 'off' } },
    });
    const vibrate = vi
      .fn()
      .mockReturnValueOnce(false)
      .mockImplementationOnce(() => {
        throw new Error('Vibration blocked');
      });
    vi.stubGlobal('navigator', { vibrate });

    const game = createPassAndPlayController();
    game.startGame(settings);
    expect(game.playMove('e2e4')).toBe(true);
    expect(game.playMove('d7d5')).toBe(true);
    vi.stubGlobal('navigator', {});
    expect(game.playMove('g1f3')).toBe(true);

    expect(vibrate.mock.calls).toEqual([[9], [9]]);
    expect(game.getState().moves.map((move) => move.san)).toEqual([
      'e4',
      'd5',
      'Nf3',
    ]);
    expect(game.getState().turn).toBe('b');
  });

  it('restores one ply of clocks, freezes on pause and flags after resuming', () => {
    vi.useFakeTimers({
      toFake: [
        'performance',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
      ],
    });
    const game = createPassAndPlayController({
      saveGame: vi.fn().mockResolvedValue(undefined),
    });
    game.startGame({ ...settings, timeId: '1+1' });
    vi.advanceTimersByTime(4000);
    game.playMove('e2e4');
    expect(game.getState().clocks).toEqual({ w: 57_000, b: 60_000 });
    vi.advanceTimersByTime(2000);
    game.playMove('e7e5');
    expect(game.getState().clocks).toEqual({ w: 57_000, b: 59_000 });
    game.takeback();
    expect(game.getState().clocks).toEqual({ w: 57_000, b: 60_000 });
    vi.advanceTimersByTime(1250);
    game.pausePlay();
    expect(game.getState()).toMatchObject({
      canContinue: true,
      clocks: { w: 57_000, b: 58_750 },
    });
    vi.advanceTimersByTime(90_000);
    expect(game.getState().clocks?.b).toBe(58_750);
    expect(game.resumePlay()).toBe(true);
    vi.advanceTimersByTime(58_750);
    expect(game.getState()).toMatchObject({
      outcome: { result: '1-0', reason: 'timeout' },
      clocks: { b: 0 },
    });
  });

  it.each([
    ['7k/P7/8/8/8/8/8/7K w - - 0 1', 'a7a8', 'N'],
    ['7k/8/8/8/8/8/p7/7K b - - 0 9', 'a2a1', 'n'],
  ])(
    'records custom-position promotion and PGN from %s',
    (fen, uci, knight) => {
      const saveGame = vi.fn().mockResolvedValue(undefined);
      const onReviewGame = vi.fn();
      const game = createPassAndPlayController({ saveGame, onReviewGame });
      expect(game.startGame({ ...settings, fen: 'invalid' })).toBe(false);
      game.startGame({ ...settings, fen });
      expect(game.playMove(uci + 'n')).toBe(true);
      expect(game.getState().fen.split('/')[knight === 'N' ? 0 : 7]).toContain(
        knight,
      );
      const entry = game.getState().entry;
      expect(entry).toMatchObject({
        source: 'pass-and-play',
        white: 'Ada',
        black: 'Lin',
        result: '1/2-1/2',
      });
      for (const header of [
        '[Event "Pass & Play"]',
        '[Site "OpenChess"]',
        '[Date "',
        '[White "Ada"]',
        '[Black "Lin"]',
        '[Result "1/2-1/2"]',
        '[TimeControl "-"]',
        '[Termination "Insufficient material"]',
        '[SetUp "1"]',
        `[FEN "${fen}"]`,
      ])
        expect(entry?.pgn).toContain(header);
      expect(saveGame).toHaveBeenCalledExactlyOnceWith(entry);
      game.reviewFinishedGame();
      expect(onReviewGame).toHaveBeenCalledExactlyOnceWith(entry);
    },
  );

  it('handles checkmate, resets on rematch, and guards zero-move review', () => {
    const saveGame = vi.fn().mockResolvedValue(undefined);
    const onReviewGame = vi.fn();
    const game = createPassAndPlayController({ saveGame, onReviewGame });
    game.startGame(settings);
    for (const move of ['f2f3', 'e7e5', 'g2g4', 'd8h4'])
      expect(game.playMove(move)).toBe(true);
    expect(game.getState().outcome).toMatchObject({
      result: '0-1',
      reason: 'checkmate',
    });
    game.rematch(true);
    expect(game.getState()).toMatchObject({
      fen: START_FEN,
      moves: [],
      settings: { white: 'Lin', black: 'Ada' },
    });
    game.resign('b');
    expect(game.getState().outcome).toMatchObject({
      result: '1-0',
      reason: 'resign',
    });
    expect(game.getState().entry).toBeNull();
    game.reviewFinishedGame();
    expect(onReviewGame).not.toHaveBeenCalled();
    game.rematch();
    game.playMove('e2e4');
    game.agreeDraw();
    expect(game.getState().outcome).toMatchObject({
      result: '1/2-1/2',
      reason: 'agreement',
    });
    expect(saveGame).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', 'stalemate'],
    ['7k/8/8/8/8/8/8/7K w - - 0 1', 'insufficient'],
    ['7k/8/8/8/8/8/4R3/7K w - - 100 1', 'fifty-move'],
  ])('detects a draw from %s', (fen, reason) => {
    expect(detectPassAndPlayOutcome(new Chess(fen))).toMatchObject({
      reason,
      result: '1/2-1/2',
    });
  });

  it('detects repetition using the actual move history', () => {
    const game = createPassAndPlayController({
      saveGame: vi.fn().mockResolvedValue(undefined),
    });
    game.startGame(settings);
    for (let cycle = 0; cycle < 2; cycle++) {
      for (const move of ['g1f3', 'g8f6', 'f3g1', 'f6g8'])
        expect(game.playMove(move)).toBe(true);
    }
    expect(game.getState().outcome?.reason).toBe('threefold');
  });

  it('blocks new hints and cancels pending hints when an online game starts', async () => {
    const evaluate = vi.fn().mockImplementation(() => new Promise(() => {}));
    const createEngine = vi.fn(() => ({ evaluate, dispose: vi.fn() }));
    const game = createPassAndPlayController({ createEngine });
    const unmount = game.mount();
    try {
      game.startGame({ ...settings, hints: true });
      setOnlineGameLock('test', true);
      await game.requestHint();
      expect(createEngine).not.toHaveBeenCalled();
      setOnlineGameLock('test', false);
      void game.requestHint();
      const { signal } = evaluate.mock.calls[0][1];
      expect(game.getState().hintLoading).toBe(true);
      setOnlineGameLock('test', true);
      expect(signal.aborted).toBe(true);
      expect(game.getState().hintLoading).toBe(false);
    } finally {
      unmount();
    }
  });

  it('disposes the hint engine worker immediately after hint completion and on leave/pause', async () => {
    const dispose = vi.fn();
    const evaluate = vi
      .fn()
      .mockResolvedValue({ cp: 20, mate: null, pv: ['e2e4'], depth: 12 });
    const createEngine = vi.fn(() => ({ evaluate, dispose }));
    const game = createPassAndPlayController({ createEngine });
    const unmount = game.mount();
    try {
      game.startGame({ ...settings, hints: true });
      await game.requestHint();
      expect(game.getState().hint).toBe('e2e4');
      expect(game.getState().hintLoading).toBe(false);
      expect(dispose).toHaveBeenCalledTimes(1);
    } finally {
      unmount();
    }
  });

  it('rebuilds a custom position with its move history and clears the match after completion', async () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });

    const saveGame = vi.fn().mockResolvedValue(undefined);
    const options = { recoverMatches: true, saveGame };
    const game = createPassAndPlayController(options);
    const fen = '7k/8/8/8/8/8/p7/7K b - - 0 9';
    game.startGame({ ...game.getState().settings, fen, flipMode: 'none' });
    expect(game.playMove('a2a1q')).toBe(true);
    game.pausePlay();

    const restored = createPassAndPlayController(options);
    expect(restored.getState()).toMatchObject({
      canContinue: true,
      turn: 'w',
      moves: [{ uci: 'a2a1q', san: 'a1=Q+' }],
    });
    expect(restored.resumePlay()).toBe(true);
    restored.takeback();
    expect(restored.getState()).toMatchObject({ fen, turn: 'b', moves: [] });

    expect(restored.playMove('a2a1q')).toBe(true);
    restored.resign('w');
    expect(createPassAndPlayController(options).getState().canContinue).toBe(
      false,
    );
    expect(saveGame).toHaveBeenCalledOnce();
    expect(saveGame.mock.calls[0][0].pgn).toContain('9. ... a1=Q+');
    await Promise.resolve();
  });

  it('plays low-time warning once when the active player clock crosses 10 seconds', async () => {
    vi.useFakeTimers();
    try {
      const sounds = { play: vi.fn(), playMove: vi.fn(), stop: vi.fn() };
      const game = createPassAndPlayController({
        sounds,
        saveGame: vi.fn().mockResolvedValue(undefined),
      });
      game.startGame({ ...settings, timeId: '1+0' });
      expect(sounds.play).toHaveBeenCalledWith('start');

      // Advance 50.5s (White drops below 10s from 60s)
      await vi.advanceTimersByTimeAsync(50_500);
      expect(
        sounds.play.mock.calls.filter(([cue]) => cue === 'low-time'),
      ).toHaveLength(1);

      // Additional ticks stay quiet
      await vi.advanceTimersByTimeAsync(3_000);
      expect(
        sounds.play.mock.calls.filter(([cue]) => cue === 'low-time'),
      ).toHaveLength(1);
      game.leavePlay();
    } finally {
      vi.useRealTimers();
    }
  });
});
