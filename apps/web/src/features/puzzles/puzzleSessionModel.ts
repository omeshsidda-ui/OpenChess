import type { BoardSoundsApi } from '@/shared/board/boardSounds';
import { prefersReducedMotion } from '@/shared/lib/nativeMotion';
import {
  getPuzzlePathProgress,
  localDateKey,
  pickDailyPuzzle,
  pickNextPuzzle,
  pickStormPuzzle,
  pickStreakPuzzle,
  puzzleDisplayThemes,
  stormComboProgress,
  type PuzzleEntry,
  type PuzzleMode,
  type PuzzleStats,
  type PuzzleThemeFilter,
} from './puzzles';

export type PuzzleView = 'path' | 'browse' | 'themes' | 'history' | 'solve';

export type PuzzleStatus =
  | 'idle'
  | 'loading'
  | 'setup'
  | 'playing'
  | 'replying'
  | 'wrong'
  | 'solved'
  | 'solution'
  | 'streak_over'
  | 'storm_over';

export interface PuzzleStep {
  fen: string;
  parentFen: string;
  uci: string;
  san: string;
  role: 'pre' | 'setup' | 'player' | 'opponent' | 'wrong';
}

export interface StormFlash {
  id: number;
  text: string;
  kind: 'bonus' | 'penalty';
}

export type PuzzleCelebrationKind = 'level' | 'tier' | 'prestige';

export interface PendingPathEvent {
  id: number;
  fromPoints: number;
  toPoints: number;
  fromTierIndex: number;
  toTierIndex: number;
  fromLevel: number;
  toLevel: number;
  fromPrestige: number;
  toPrestige: number;
  celebrationKind: PuzzleCelebrationKind | null;
}

function resolveCelebrationKind(
  fromPrestige: number,
  toPrestige: number,
  fromTierIndex: number,
  toTierIndex: number,
  fromLevel: number,
  toLevel: number,
): PuzzleCelebrationKind | null {
  if (toPrestige > fromPrestige) return 'prestige';
  if (toTierIndex > fromTierIndex) return 'tier';
  if (toLevel > fromLevel) return 'level';
  return null;
}

export function mergePendingPathEvent(
  existing: PendingPathEvent | null,
  prevPoints: number,
  nextPoints: number,
  nextId: number,
): PendingPathEvent | null {
  if (nextPoints <= prevPoints) return existing;
  const fromPoints = existing ? existing.fromPoints : prevPoints;
  const fromProg = getPuzzlePathProgress(fromPoints);
  const toProg = getPuzzlePathProgress(nextPoints);
  return {
    id: nextId,
    fromPoints,
    toPoints: nextPoints,
    fromTierIndex: existing ? existing.fromTierIndex : fromProg.tierIndex,
    toTierIndex: toProg.tierIndex,
    fromLevel: existing ? existing.fromLevel : fromProg.level,
    toLevel: toProg.level,
    fromPrestige: existing ? existing.fromPrestige : fromProg.prestige,
    toPrestige: toProg.prestige,
    celebrationKind: resolveCelebrationKind(
      existing ? existing.fromPrestige : fromProg.prestige,
      toProg.prestige,
      existing ? existing.fromTierIndex : fromProg.tierIndex,
      toProg.tierIndex,
      existing ? existing.fromLevel : fromProg.level,
      toProg.level,
    ),
  };
}

export interface UsePuzzlesOptions {
  sounds?: BoardSoundsApi;
  loadPack?: () => Promise<readonly PuzzleEntry[]>;
  setupDelayMs?: number;
  replyDelayMs?: number;
  solutionStepMs?: number;
}

export interface PuzzlePreviewCache {
  dailyPack: readonly PuzzleEntry[] | null;
  dailyPuzzle: PuzzleEntry | null;
  ratedKey: string;
  ratedPuzzle: PuzzleEntry | null;
}

export function createPuzzlePreviewCache(): PuzzlePreviewCache {
  return {
    dailyPack: null,
    dailyPuzzle: null,
    ratedKey: '',
    ratedPuzzle: null,
  };
}

export function puzzleBackView(mode: PuzzleMode): PuzzleView {
  return mode === 'theme' ? 'themes' : mode === 'path' ? 'path' : 'browse';
}

export { prefersReducedMotion };

export function initialFeedbackForMode(mode: PuzzleMode): string {
  if (mode === 'storm') return 'Play fast to build your time combo!';
  if (mode === 'streak') return 'One mistake ends your streak.';
  return 'Spot the best continuation on the board.';
}

export function getPuzzlePreviews(
  pack: readonly PuzzleEntry[] | null,
  stats: PuzzleStats,
  cache: PuzzlePreviewCache,
): { daily: PuzzleEntry | null; rated: PuzzleEntry | null } {
  if (!pack) {
    cache.dailyPack = null;
    cache.dailyPuzzle = null;
    cache.ratedKey = '';
    cache.ratedPuzzle = null;
    return { daily: null, rated: null };
  }
  if (cache.dailyPack !== pack) {
    cache.dailyPack = pack;
    cache.dailyPuzzle = pickDailyPuzzle(pack);
  }
  const ratedKey = `${stats.rating}:${stats.solvedIds.length}:${cache.dailyPuzzle?.id ?? ''}`;
  if (cache.ratedKey !== ratedKey) {
    cache.ratedKey = ratedKey;
    cache.ratedPuzzle = pickNextPuzzle(pack, {
      targetRating: stats.rating,
      solvedIds: new Set(stats.solvedIds),
      excludeId: cache.dailyPuzzle?.id,
      rng: () => 0.15,
    });
  }
  return { daily: cache.dailyPuzzle, rated: cache.ratedPuzzle };
}

export function pickPuzzleForMode(
  loaded: readonly PuzzleEntry[],
  requestedMode: PuzzleMode,
  requestedTheme: PuzzleThemeFilter,
  stats: PuzzleStats,
  seen: { streakSeen: Set<string>; stormSeen: Set<string> },
  excludeId?: string,
): PuzzleEntry {
  if (requestedMode === 'daily') return pickDailyPuzzle(loaded);
  if (requestedMode === 'streak') {
    return pickStreakPuzzle(loaded, 0, seen.streakSeen);
  }
  if (requestedMode === 'storm') {
    return pickStormPuzzle(loaded, 0, seen.stormSeen);
  }
  const pathProgress = getPuzzlePathProgress(stats.points);
  const targetRating =
    requestedMode === 'path'
      ? Math.round((pathProgress.targetRating + stats.rating) / 2)
      : stats.rating;
  return pickNextPuzzle(loaded, {
    targetRating,
    theme: requestedMode === 'theme' ? requestedTheme : 'all',
    solvedIds: new Set(stats.solvedIds),
    excludeId,
  });
}

export interface PuzzleSnapshotInput {
  pack: readonly PuzzleEntry[] | null;
  error: string | null;
  stats: PuzzleStats;
  view: PuzzleView;
  mode: PuzzleMode;
  returnView: PuzzleView | null;
  themeFilter: PuzzleThemeFilter;
  puzzle: PuzzleEntry | null;
  status: PuzzleStatus;
  steps: PuzzleStep[];
  viewCursor: number;
  solverColor: 'w' | 'b';
  flipped: boolean;
  hintSquare: string | undefined;
  ratingDelta: number | null;
  pointsEarned: number | null;
  levelUpBanner: string | null;
  pendingPathEvent: PendingPathEvent | null;
  feedback: string;
  streakRun: number;
  streakSkipsLeft: number;
  stormRemainingMs: number;
  stormScore: number;
  stormCombo: number;
  stormBestCombo: number;
  stormMistakes: number;
  stormFlash: StormFlash | null;
}

export function buildPuzzleSnapshot(
  input: PuzzleSnapshotInput,
  previewCache: PuzzlePreviewCache,
) {
  const currentStep: PuzzleStep | undefined =
    input.steps[input.viewCursor] ?? input.steps[0];
  const previews = getPuzzlePreviews(input.pack, input.stats, previewCache);
  return {
    pack: input.pack,
    packLoaded: input.pack !== null,
    error: input.error,
    stats: input.stats,
    pathProgress: getPuzzlePathProgress(input.stats.points),
    view: input.view,
    mode: input.mode,
    backView: input.returnView ?? puzzleBackView(input.mode),
    themeFilter: input.themeFilter,
    puzzle: input.puzzle,
    themes: input.puzzle ? puzzleDisplayThemes(input.puzzle) : ([] as string[]),
    status: input.status,
    steps: input.steps,
    viewCursor: input.viewCursor,
    currentFen: currentStep?.fen ?? input.puzzle?.fen ?? '',
    lastMoveUci: (currentStep?.uci || null) as string | null,
    lastParentFen:
      currentStep?.role === 'pre'
        ? undefined
        : (currentStep?.parentFen as string | undefined),
    solverColor: input.solverColor,
    flipped: input.flipped,
    hintSquare: input.hintSquare,
    ratingDelta: input.ratingDelta,
    pointsEarned: input.pointsEarned,
    levelUpBanner: input.levelUpBanner,
    pendingPathEvent: input.pendingPathEvent,
    feedback: input.feedback,
    dailySolvedToday: input.stats.dailyPuzzleSolvedDate === localDateKey(),
    dailyPreviewPuzzle: previews.daily,
    ratedPreviewPuzzle: previews.rated,
    streakRun: input.streakRun,
    streakSkipsLeft: input.streakSkipsLeft,
    stormRemainingMs: input.stormRemainingMs,
    stormScore: input.stormScore,
    stormCombo: input.stormCombo,
    stormBestCombo: input.stormBestCombo,
    stormMistakes: input.stormMistakes,
    stormFlash: input.stormFlash,
    stormComboState: stormComboProgress(input.stormCombo),
    boardLocked:
      input.status !== 'playing' || input.viewCursor !== input.steps.length - 1,
  };
}
