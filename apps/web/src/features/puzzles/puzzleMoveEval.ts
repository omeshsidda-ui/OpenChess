import {
  STORM_WRONG_PENALTY_SECONDS,
  applyPuzzleSetup,
  applyPuzzleUci,
  evaluatePuzzleMove,
  getPuzzlePathProgress,
  puzzleToExplorationInput,
  recordPuzzleFailure,
  recordPuzzleSolve,
  type PuzzleEntry,
  type PuzzleMode,
  type PuzzleMoveEvaluation,
  type PuzzleSetup,
  type PuzzleStats,
} from './puzzles';
import type { PuzzleStatus, PuzzleStep } from './puzzleSessionModel';

export function evaluateCandidateMove(
  fen: string,
  puzzle: PuzzleEntry,
  solutionIndex: number,
  uci: string,
): PuzzleMoveEvaluation | null {
  try {
    return evaluatePuzzleMove(fen, puzzle, solutionIndex, uci);
  } catch {
    return null;
  }
}

export function buildSetupStep(setup: PuzzleSetup): PuzzleStep {
  return {
    fen: setup.fen,
    parentFen: setup.parentFen,
    uci: setup.setupMove,
    san: setup.setupSan,
    role: 'setup',
  };
}

export function buildPreSetupStep(setup: PuzzleSetup): PuzzleStep {
  return {
    fen: setup.parentFen,
    parentFen: setup.parentFen,
    uci: '',
    san: '',
    role: 'pre',
  };
}

export function buildOpponentReplyStep(
  fenBeforeReply: string,
  replyUci: string,
): PuzzleStep {
  const reply = applyPuzzleUci(fenBeforeReply, replyUci);
  return {
    fen: reply.fen,
    parentFen: fenBeforeReply,
    uci: reply.uci,
    san: reply.san,
    role: 'opponent',
  };
}

export function buildSolutionSteps(
  puzzle: PuzzleEntry,
  existingSteps: readonly PuzzleStep[],
): {
  baseSteps: PuzzleStep[];
  added: PuzzleStep[];
  fullSteps: PuzzleStep[];
} | null {
  let baseSteps = existingSteps.filter((s) => s.role !== 'wrong');
  if (baseSteps.length === 0 || baseSteps[0].role === 'pre') {
    baseSteps = [buildSetupStep(applyPuzzleSetup(puzzle))];
  }
  let currentFen = baseSteps[baseSteps.length - 1]?.fen;
  if (!currentFen) return null;

  const added: PuzzleStep[] = [];
  for (let i = baseSteps.length; i < puzzle.moves.length; i++) {
    const applied = applyPuzzleUci(currentFen, puzzle.moves[i]);
    added.push({
      fen: applied.fen,
      parentFen: currentFen,
      uci: applied.uci,
      san: applied.san,
      role: i % 2 === 1 ? 'player' : 'opponent',
    });
    currentFen = applied.fen;
  }

  return {
    baseSteps,
    added,
    fullSteps: [...baseSteps, ...added],
  };
}

export function buildExplorationInput(
  puzzle: PuzzleEntry | null,
  steps: readonly PuzzleStep[],
  viewCursor: number,
) {
  if (!puzzle) return null;
  const validSteps = steps
    .slice(1, viewCursor + 1)
    .filter((s) => s.role !== 'wrong' && s.role !== 'pre')
    .map((s) => s.uci);
  return puzzleToExplorationInput(puzzle, validSteps);
}

export function resolveWrongMoveOutcome({
  mode,
  stats,
  puzzle,
  san,
  streakRun,
  attemptPenalized,
  usedSolution,
}: {
  mode: PuzzleMode;
  stats: PuzzleStats;
  puzzle: PuzzleEntry;
  san: string;
  streakRun: number;
  attemptPenalized: boolean;
  usedSolution: boolean;
}): {
  status: PuzzleStatus;
  stats: PuzzleStats;
  statsChanged: boolean;
  attemptPenalized: boolean;
  ratingDelta?: number;
  feedback: string;
} {
  if (mode === 'streak') {
    const failure = recordPuzzleFailure(stats, puzzle, {
      mode: 'streak',
      ratedLoss: false,
    });
    return {
      status: 'streak_over',
      stats: {
        ...failure.stats,
        bestStreakRun: Math.max(failure.stats.bestStreakRun, streakRun),
      },
      statsChanged: true,
      attemptPenalized,
      feedback: `Streak ended at ${streakRun}! ${san} was not the winning move.`,
    };
  }
  if (mode === 'storm') {
    const failure = recordPuzzleFailure(stats, puzzle, {
      mode: 'storm',
      ratedLoss: false,
    });
    return {
      status: 'wrong',
      stats: failure.stats,
      statsChanged: true,
      attemptPenalized,
      feedback: `${san} missed! -${STORM_WRONG_PENALTY_SECONDS}s`,
    };
  }
  if (!attemptPenalized && !usedSolution) {
    const failure = recordPuzzleFailure(stats, puzzle, {
      mode,
      ratedLoss: true,
    });
    return {
      status: 'wrong',
      stats: failure.stats,
      statsChanged: true,
      attemptPenalized: true,
      ratingDelta: failure.ratingDelta,
      feedback: `${san} is not the best move (${failure.ratingDelta}). Tap Retry to try again.`,
    };
  }
  return {
    status: 'wrong',
    stats,
    statsChanged: false,
    attemptPenalized,
    feedback: `${san} is not the best move. Tap Retry to try again.`,
  };
}

export function resolveSolvedStandardOutcome({
  mode,
  stats,
  puzzle,
  san,
  attemptPenalized,
  usedHint,
  usedSolution,
}: {
  mode: PuzzleMode;
  stats: PuzzleStats;
  puzzle: PuzzleEntry;
  san: string;
  attemptPenalized: boolean;
  usedHint: boolean;
  usedSolution: boolean;
}): {
  stats: PuzzleStats;
  pointsEarned: number;
  ratingDelta: number | null;
  levelUpBanner: string | null;
  levelUpKind: 'level' | 'tier' | 'prestige' | null;
  feedback: string;
} {
  const prevProgress = getPuzzlePathProgress(stats.points);
  const ratedWin = !attemptPenalized && !usedHint && !usedSolution;
  const solved = recordPuzzleSolve(stats, puzzle, {
    ratedWin,
    isDaily: mode === 'daily',
    mode,
    usedHint,
    hadMistake: attemptPenalized,
  });
  const nextProgress = getPuzzlePathProgress(solved.stats.points);
  let levelUpBanner: string | null = null;
  let levelUpKind: 'level' | 'tier' | 'prestige' | null = null;
  if (nextProgress.prestige > prevProgress.prestige) {
    levelUpBanner = `Prestige ${nextProgress.prestige}!`;
    levelUpKind = 'prestige';
  } else if (nextProgress.tierIndex > prevProgress.tierIndex) {
    levelUpBanner = `Promoted to ${nextProgress.tier.name} Tier!`;
    levelUpKind = 'tier';
  } else if (nextProgress.level > prevProgress.level) {
    levelUpBanner = `${nextProgress.tier.name} Level ${nextProgress.level}!`;
    levelUpKind = 'level';
  }
  const feedback = ratedWin
    ? `Solved with ${san}! +${solved.pointsEarned} pts (+${solved.ratingDelta} rating)`
    : usedHint
      ? `Solved with ${san}! +${solved.pointsEarned} pts (Hint used)`
      : `Solved with ${san}! +${solved.pointsEarned} pts`;
  return {
    stats: solved.stats,
    pointsEarned: solved.pointsEarned,
    ratingDelta: ratedWin ? solved.ratingDelta : null,
    levelUpBanner,
    levelUpKind,
    feedback,
  };
}
