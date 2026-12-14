import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Chess } from 'chess.js';
import { parseGame, mainline } from '@openchess/core';
import {
  DEFAULT_PUZZLE_RATING,
  applyPuzzleSetup,
  applyPuzzleUci,
  defaultPuzzleStats,
  evaluatePuzzleMove,
  loadPuzzlePack,
  matchesPuzzleTheme,
  pickDailyPuzzle,
  pickNextPuzzle,
  puzzleToExplorationInput,
  readPuzzleStats,
  recordPuzzleFailure,
  recordPuzzleSolve,
  resetPuzzlePackCacheForTests,
  updatePuzzleRating,
  writePuzzleStats,
  type PuzzleEntry,
} from './puzzles';

const SAMPLE_TWO_MOVE_FORK: PuzzleEntry = {
  id: '009tE',
  fen: '6k1/6pp/p1N2p2/1pP2bP1/5P2/8/PPP5/3K4 b - - 1 28',
  moves: ['f6g5', 'c6e7', 'g8f7', 'e7f5'],
  rating: 621,
  themes: ['fork', 'endgame'],
};

// Position where White has two alternative checkmates (Qd8# and Qa8#/Qb8# etc.)
const ALT_CHECKMATE_PUZZLE: PuzzleEntry = {
  id: 'altMate1',
  fen: '6k1/5ppp/8/8/8/8/4Q3/R6K b - - 0 1',
  moves: ['g8h8', 'e2e8'],
  rating: 900,
  themes: ['mateIn1', 'mate'],
};

describe('puzzles engine & pack', () => {
  beforeEach(() => {
    resetPuzzlePackCacheForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lazy-loads the CC0 puzzle pack on demand with balanced ratings & themes', async () => {
    const pack = await loadPuzzlePack();
    expect(pack.length).toBeGreaterThanOrEqual(300);
    expect(pack.length).toBeLessThanOrEqual(600);

    const ratings = pack.map((p) => p.rating);
    expect(Math.min(...ratings)).toBeLessThanOrEqual(800);
    expect(Math.max(...ratings)).toBeGreaterThanOrEqual(2000);

    for (const theme of ['mate', 'fork', 'pin', 'endgame'] as const) {
      expect(pack.some((p) => matchesPuzzleTheme(p, theme))).toBe(true);
    }
    expect(pack.some((p) => p.themes.includes('skewer'))).toBe(true);
    expect(pack.some((p) => p.themes.includes('discoveredAttack'))).toBe(true);
  });

  it('applies the setup move and determines the solver color', () => {
    const setup = applyPuzzleSetup(SAMPLE_TWO_MOVE_FORK);
    expect(setup.setupMove).toBe('f6g5');
    expect(setup.setupSan).toBe('fxg5');
    expect(setup.solverColor).toBe('w');
    expect(setup.expectedMove).toBe('c6e7');
    expect(setup.totalPlayerMoves).toBe(2);

    const board = new Chess(setup.fen);
    expect(board.turn()).toBe('w');
  });

  it('validates multi-move solutions and rejects wrong moves', () => {
    const setup = applyPuzzleSetup(SAMPLE_TWO_MOVE_FORK);

    // Wrong move
    const wrong = evaluatePuzzleMove(setup.fen, SAMPLE_TWO_MOVE_FORK, 1, 'c6d4');
    expect(wrong.outcome).toBe('wrong');

    // First correct move -> continues with opponent reply
    const step1 = evaluatePuzzleMove(setup.fen, SAMPLE_TWO_MOVE_FORK, 1, 'c6e7');
    expect(step1.outcome).toBe('continue');
    if (step1.outcome !== 'continue') throw new Error('Expected continue');
    expect(step1.replyUci).toBe('g8f7');

    // Apply opponent reply, then play final solution move
    const reply = applyPuzzleUci(step1.afterFen, step1.replyUci);
    expect(reply.san).toBe('Kf7');

    const step2 = evaluatePuzzleMove(reply.fen, SAMPLE_TWO_MOVE_FORK, 3, 'e7f5');
    expect(step2.outcome).toBe('solved');
  });

  it('accepts alternative checkmate moves even if different from canonical UCI', () => {
    const setup = applyPuzzleSetup(ALT_CHECKMATE_PUZZLE);
    // Canonical move is e2e8 (Qe8#), alternative checkmate is a1a8 (Ra8#)
    const alt = evaluatePuzzleMove(setup.fen, ALT_CHECKMATE_PUZZLE, 1, 'a1a8');
    expect(alt.outcome).toBe('solved');
    if (alt.outcome === 'solved') {
      expect(alt.checkmate).toBe(true);
      expect(alt.san).toBe('Ra8#');
    }
  });

  it('updates rating, solved count, and daily streak accurately', () => {
    const up = updatePuzzleRating(1200, 1200, true);
    expect(up.delta).toBe(16);
    expect(up.rating).toBe(1216);

    const down = updatePuzzleRating(1200, 1200, false);
    expect(down.delta).toBe(-16);
    expect(down.rating).toBe(1184);

    let stats = defaultPuzzleStats();
    expect(stats.rating).toBe(DEFAULT_PUZZLE_RATING);

    // Day 1 solve
    const day1 = recordPuzzleSolve(stats, SAMPLE_TWO_MOVE_FORK, {
      ratedWin: true,
      isDaily: true,
      todayKey: '2026-12-10',
    });
    expect(day1.stats.dailyStreak).toBe(1);
    expect(day1.stats.solvedCount).toBe(1);
    expect(day1.stats.dailyPuzzleSolvedDate).toBe('2026-12-10');
    expect(day1.stats.rating).toBeGreaterThan(1200);

    // Same day solve keeps streak at 1
    const sameDay = recordPuzzleSolve(day1.stats, ALT_CHECKMATE_PUZZLE, {
      ratedWin: true,
      todayKey: '2026-12-10',
    });
    expect(sameDay.stats.dailyStreak).toBe(1);
    expect(sameDay.stats.solvedCount).toBe(2);

    // Consecutive next day solve increments streak to 2
    const nextDay = recordPuzzleSolve(sameDay.stats, SAMPLE_TWO_MOVE_FORK, {
      ratedWin: true,
      todayKey: '2026-12-11',
    });
    expect(nextDay.stats.dailyStreak).toBe(2);

    // Missed a day resets streak to 1
    const gapDay = recordPuzzleSolve(nextDay.stats, SAMPLE_TWO_MOVE_FORK, {
      ratedWin: false,
      todayKey: '2026-12-14',
    });
    expect(gapDay.stats.dailyStreak).toBe(1);

    // Failure updates rating downward
    const fail = recordPuzzleFailure(gapDay.stats, SAMPLE_TWO_MOVE_FORK);
    expect(fail.ratingDelta).toBeLessThan(0);
    expect(fail.stats.rating).toBeLessThan(gapDay.stats.rating);
  });

  it('persists stats to localStorage and selects daily & rating-matched puzzles', async () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });

    const stats = {
      ...defaultPuzzleStats(),
      rating: 1450,
      solvedCount: 5,
      dailyStreak: 3,
      lastSolvedDate: '2026-12-14',
      dailyPuzzleSolvedDate: '2026-12-14',
      solvedIds: ['009tE'],
    };
    writePuzzleStats(stats);
    expect(readPuzzleStats()).toEqual(stats);

    const pack = await loadPuzzlePack();
    const dailyA = pickDailyPuzzle(pack, '2026-12-14');
    const dailyB = pickDailyPuzzle(pack, '2026-12-14');
    expect(dailyA.id).toBe(dailyB.id);

    const matched = pickNextPuzzle(pack, {
      targetRating: 1500,
      theme: 'fork',
      solvedIds: new Set(['009tE']),
      rng: () => 0,
    });
    expect(matchesPuzzleTheme(matched, 'fork')).toBe(true);
    expect(Math.abs(matched.rating - 1500)).toBeLessThan(200);
  });

  it('builds valid exploration PGN from a puzzle position', () => {
    const { pgn, ply } = puzzleToExplorationInput(SAMPLE_TWO_MOVE_FORK, ['c6e7']);
    expect(ply).toBe(2);
    const tree = parseGame(pgn);
    const line = mainline(tree);
    expect(line).toHaveLength(3);
    expect(line[1].uci).toBe('f6g5');
    expect(line[2].uci).toBe('c6e7');
  });
});
