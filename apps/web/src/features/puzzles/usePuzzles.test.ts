import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PuzzleEntry } from './puzzles';
import { createPuzzlesController } from './usePuzzles';

// Two simple mate-in-1 puzzles with distinct IDs so Storm/Streak can deal fresh puzzles
const PUZZLE_ONE: PuzzleEntry = {
  id: 'pz-one',
  fen: '6k1/5ppp/8/8/8/8/4Q3/6K1 b - - 0 1',
  moves: ['g8h8', 'e2e8'],
  rating: 900,
  themes: ['mateIn1', 'mate'],
};

const PUZZLE_TWO: PuzzleEntry = {
  id: 'pz-two',
  fen: '6k1/5ppp/8/8/8/8/3Q4/6K1 b - - 0 1',
  moves: ['g8h8', 'd2d8'],
  rating: 920,
  themes: ['mateIn1', 'mate'],
};

const TWO_MOVE_PUZZLE: PuzzleEntry = {
  id: 'pz-multi',
  fen: '6k1/6pp/p1N2p2/1pP2bP1/5P2/8/PPP5/3K4 b - - 1 28',
  moves: ['f6g5', 'c6e7', 'g8f7', 'e7f5'],
  rating: 950,
  themes: ['fork', 'endgame'],
};

function makePack(size = 10): PuzzleEntry[] {
  return Array.from({ length: size }, (_, i) => ({
    ...(i % 2 === 0 ? PUZZLE_ONE : PUZZLE_TWO),
    id: `pz-${i}`,
    rating: 850 + i * 25,
  }));
}

describe('createPuzzlesController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('cancels Storm launch if unmounted or navigated away before loadPack resolves', async () => {
    let resolvePack!: (pack: PuzzleEntry[]) => void;
    const loadPack = vi.fn(
      () =>
        new Promise<PuzzleEntry[]>((resolve) => {
          resolvePack = resolve;
        }),
    );

    const controller = createPuzzlesController({
      loadPack,
      setupDelayMs: 0,
      replyDelayMs: 0,
      solutionStepMs: 0,
    });
    const unmount = controller.mount();

    const opening = controller.openPuzzles('solve', 'storm');
    expect(controller.getState().view).toBe('solve');

    // Navigate away / unmount before pack finishes loading
    unmount();
    resolvePack(makePack());
    await opening;

    // Storm clock must never start after unmount
    const initialRemaining = controller.getState().stormRemainingMs;
    await vi.advanceTimersByTimeAsync(5_000);
    expect(controller.getState().stormRemainingMs).toBe(initialRemaining);
    expect(controller.getState().status).not.toBe('playing');

    // Repeat with navigation away while mounted
    const remountCleanup = controller.mount();
    let resolveSecond!: (pack: PuzzleEntry[]) => void;
    const controller2 = createPuzzlesController({
      loadPack: () =>
        new Promise<PuzzleEntry[]>((resolve) => {
          resolveSecond = resolve;
        }),
      setupDelayMs: 0,
    });
    controller2.mount();
    const opening2 = controller2.openPuzzles('solve', 'storm');
    controller2.setView('path');
    resolveSecond(makePack());
    await opening2;
    await vi.advanceTimersByTimeAsync(3_000);
    expect(controller2.getState().view).toBe('path');
    expect(controller2.getState().status).not.toBe('playing');
    controller2.dispose();
    remountCleanup();
    controller.dispose();
  });

  it('runs Storm clock monotonically, subtracts penalty on misses, and stops at 0s', async () => {
    vi.setSystemTime(new Date(2026, 5, 1, 12, 0, 0));
    const pack = makePack(12);
    const sounds = { play: vi.fn(), playMove: vi.fn(), stop: vi.fn() };
    const controller = createPuzzlesController({
      loadPack: async () => pack,
      sounds,
      setupDelayMs: 0,
      replyDelayMs: 0,
      solutionStepMs: 0,
    });
    controller.mount();

    await controller.openPuzzles('solve', 'storm');
    expect(controller.getState().mode).toBe('storm');
    expect(controller.getState().status).toBe('playing');
    expect(controller.getState().stormRemainingMs).toBe(180_000);

    // Advance 10 seconds and verify monotonic countdown
    await vi.advanceTimersByTimeAsync(10_000);
    expect(controller.getState().stormRemainingMs).toBe(170_000);

    // Wrong move takes 10s off the Storm clock and ends or advances safely
    const active = controller.getState().puzzle!;
    const wrongUci = active.moves[1] === 'e2e8' ? 'e2e1' : 'd2d1';
    expect(controller.playMove(wrongUci)).toBe(true);
    expect(controller.getState().status).toBe('wrong');
    expect(controller.getState().stormMistakes).toBe(1);
    expect(controller.getState().stormRemainingMs).toBe(160_000);
    expect(sounds.play).toHaveBeenCalledWith('puzzle-wrong');

    // Synchronous double-move during 'wrong' state is ignored
    expect(controller.playMove(active.moves[1])).toBe(false);

    // Advance past remaining 160s -> status becomes 'storm_over'
    await vi.advanceTimersByTimeAsync(165_000);
    expect(controller.getState().stormRemainingMs).toBe(0);
    expect(controller.getState().status).toBe('storm_over');
    expect(sounds.play).toHaveBeenCalledWith('low-time');
    expect(sounds.play).toHaveBeenLastCalledWith('game-end');

    controller.dispose();
  });

  it('plays distinct puzzle-correct, level-up, and Storm coin-hit audio cues', async () => {
    const sounds = { play: vi.fn(), playMove: vi.fn(), stop: vi.fn() };
    const pack = makePack(10);
    const controller = createPuzzlesController({
      loadPack: async () => pack,
      sounds,
      setupDelayMs: 0,
      replyDelayMs: 0,
      solutionStepMs: 0,
    });
    controller.mount();

    // Standard path solve -> puzzle-correct (plus level-up once crossing level threshold)
    await controller.openPuzzles('solve', 'path');
    for (let i = 0; i < 3; i++) {
      const current = controller.getState().puzzle!;
      expect(controller.playMove(current.moves[1])).toBe(true);
      if (i < 2) controller.nextPuzzle();
    }
    expect(sounds.play).toHaveBeenCalledWith('puzzle-correct');
    expect(sounds.play).toHaveBeenCalledWith('level-up', { variant: 'level' });

    // Storm 5-combo -> coin-hit bonus cue
    sounds.play.mockClear();
    await controller.openPuzzles('solve', 'storm');
    for (let i = 0; i < 5; i++) {
      const current = controller.getState().puzzle!;
      expect(controller.playMove(current.moves[1])).toBe(true);
      await vi.advanceTimersByTimeAsync(250);
    }
    expect(sounds.play).toHaveBeenCalledWith('coin-hit', { pitchStep: 0 });

    controller.dispose();
  });

  it('tracks and accumulates pendingPathEvent across solves and clears on consumePathEvent', async () => {
    const sounds = { play: vi.fn(), playMove: vi.fn(), stop: vi.fn() };
    const pack = makePack(6);
    const controller = createPuzzlesController({
      loadPack: async () => pack,
      sounds,
      setupDelayMs: 0,
      replyDelayMs: 0,
      solutionStepMs: 0,
    });
    controller.mount();

    await controller.openPuzzles('solve', 'path');
    expect(controller.getState().pendingPathEvent).toBeNull();

    // Solve two puzzles in a row -> crosses Wood Lv 1 -> Lv 2 and accumulates fromPoints
    const p1 = controller.getState().puzzle!;
    expect(controller.playMove(p1.moves[1])).toBe(true);
    const afterFirst = controller.getState().pendingPathEvent;
    expect(afterFirst).not.toBeNull();
    expect(afterFirst!.fromPoints).toBe(0);
    expect(afterFirst!.toPoints).toBeGreaterThan(0);

    controller.nextPuzzle();
    const p2 = controller.getState().puzzle!;
    expect(controller.playMove(p2.moves[1])).toBe(true);
    const afterSecond = controller.getState().pendingPathEvent;
    expect(afterSecond).not.toBeNull();
    expect(afterSecond!.fromPoints).toBe(0);
    expect(afterSecond!.toPoints).toBeGreaterThan(afterFirst!.toPoints);
    expect(afterSecond!.celebrationKind).toBe('level');

    // Consuming with stale ID is a no-op; consuming current ID clears it cleanly
    controller.consumePathEvent(afterFirst!.id);
    expect(controller.getState().pendingPathEvent).not.toBeNull();
    controller.consumePathEvent(afterSecond!.id);
    expect(controller.getState().pendingPathEvent).toBeNull();

    // playSound delegates cleanly to underlying board sounds controller
    controller.playSound('scenery-tap', { variant: 'cabin' });
    expect(sounds.play).toHaveBeenCalledWith('scenery-tap', {
      variant: 'cabin',
    });

    controller.dispose();
  });

  it('enforces Streak single skip limit and ends run on wrong move', async () => {
    const pack = makePack(8);
    const controller = createPuzzlesController({
      loadPack: async () => pack,
      setupDelayMs: 0,
      replyDelayMs: 0,
      solutionStepMs: 0,
    });
    controller.mount();

    await controller.openPuzzles('solve', 'streak');
    expect(controller.getState().mode).toBe('streak');
    expect(controller.getState().streakSkipsLeft).toBe(1);
    const firstId = controller.getState().puzzle?.id;

    // First skip works and decrements skips remaining to 0
    controller.nextPuzzle();
    expect(controller.getState().streakSkipsLeft).toBe(0);
    expect(controller.getState().puzzle?.id).not.toBe(firstId);
    const skippedToId = controller.getState().puzzle?.id;

    // Second skip is ignored while playing with 0 skips left
    controller.nextPuzzle();
    expect(controller.getState().puzzle?.id).toBe(skippedToId);

    // Wrong move ends the streak immediately
    const active = controller.getState().puzzle!;
    const wrongUci = active.moves[1] === 'e2e8' ? 'e2e1' : 'd2d1';
    expect(controller.playMove(wrongUci)).toBe(true);
    expect(controller.getState().status).toBe('streak_over');

    // Next after streak_over launches a fresh streak with skip restored
    controller.nextPuzzle();
    await vi.advanceTimersByTimeAsync(0);
    expect(controller.getState().status).toBe('playing');
    expect(controller.getState().streakSkipsLeft).toBe(1);

    controller.dispose();
  });

  it('cancels showSolution timers cleanly and recovers from load errors in replayHistoryPuzzle', async () => {
    const controller = createPuzzlesController({
      loadPack: async () => [TWO_MOVE_PUZZLE],
      setupDelayMs: 0,
      replyDelayMs: 0,
      solutionStepMs: 500,
    });
    controller.mount();

    await controller.openPuzzles('solve', 'path');
    expect(controller.getState().puzzle?.id).toBe('pz-multi');
    const cursorBefore = controller.getState().viewCursor;

    controller.showSolution();
    expect(controller.getState().status).toBe('solution');

    // Leaving solve view cancels remaining solution playback timers
    controller.setView('path');
    const cursorAtLeave = controller.getState().viewCursor;
    await vi.advanceTimersByTimeAsync(2_000);
    expect(controller.getState().viewCursor).toBe(cursorAtLeave);
    expect(cursorBefore).toBeLessThanOrEqual(cursorAtLeave);

    controller.dispose();

    // Replay error recovery when loadPack fails
    const failing = createPuzzlesController({
      loadPack: async () => {
        throw new Error('Offline pack fetch failed');
      },
    });
    failing.mount();
    await failing.replayHistoryPuzzle('missing-id');
    expect(failing.getState().error).toBe('Offline pack fetch failed');
    failing.dispose();
  });
});
