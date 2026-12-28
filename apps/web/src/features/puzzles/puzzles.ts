import { Chess, type Square } from 'chess.js';

export type PuzzleThemeFilter =
  'all' | 'mate' | 'fork' | 'pin' | 'skewer' | 'discoveredAttack' | 'endgame';

export type PuzzleMode =
  'path' | 'rated' | 'daily' | 'theme' | 'streak' | 'storm';

export interface PuzzleEntry {
  id: string;
  fen: string;
  moves: readonly string[];
  rating: number;
  themes: readonly string[];
}

export interface PuzzleAttemptRecord {
  id: string;
  puzzleId: string;
  rating: number;
  themes: string[];
  mode: PuzzleMode;
  outcome: 'solved' | 'failed';
  usedHint: boolean;
  pointsEarned: number;
  timestamp: number;
}

export interface PuzzleStats {
  rating: number;
  solvedCount: number;
  attemptedCount: number;
  points: number;
  dailyStreak: number;
  bestStreakRun: number;
  bestStormScore: number;
  lastSolvedDate: string | null;
  dailyPuzzleSolvedDate: string | null;
  solvedIds: string[];
  history: PuzzleAttemptRecord[];
}

export interface PuzzleTier {
  id:
    | 'wood'
    | 'stone'
    | 'bronze'
    | 'silver'
    | 'crystal'
    | 'elite'
    | 'champion'
    | 'legend';
  name: string;
  levels: number;
  pointsPerLevel: number;
  targetRatingMin: number;
  targetRatingMax: number;
  accent: string;
  accentLight: string;
}

export interface PuzzlePathProgress {
  tierIndex: number;
  tier: PuzzleTier;
  nextTier: PuzzleTier | null;
  level: number;
  levelPoints: number;
  levelPointsRequired: number;
  levelProgress: number;
  totalPoints: number;
  targetRating: number;
  prestige: number;
}

export interface PuzzleSetup {
  fen: string;
  parentFen: string;
  setupMove: string;
  setupSan: string;
  solverColor: 'w' | 'b';
  expectedMove: string;
  totalPlayerMoves: number;
}

export type PuzzleMoveEvaluation =
  | {
      outcome: 'solved';
      uci: string;
      san: string;
      afterFen: string;
      checkmate: boolean;
    }
  | {
      outcome: 'continue';
      uci: string;
      san: string;
      afterFen: string;
      nextIndex: number;
      replyUci: string;
    }
  | {
      outcome: 'wrong';
      uci: string;
      san: string;
      afterFen: string;
    };

export const DEFAULT_PUZZLE_RATING = 1200;
const STATS_STORAGE_KEY = 'openchess-puzzle-stats';

export const PUZZLE_TIERS: readonly PuzzleTier[] = [
  {
    id: 'wood',
    name: 'Wood',
    levels: 20,
    pointsPerLevel: 40,
    targetRatingMin: 680,
    targetRatingMax: 920,
    accent: '#8b5a2b',
    accentLight: '#d6a56c',
  },
  {
    id: 'stone',
    name: 'Stone',
    levels: 20,
    pointsPerLevel: 60,
    targetRatingMin: 900,
    targetRatingMax: 1120,
    accent: '#6e7681',
    accentLight: '#aeb7c2',
  },
  {
    id: 'bronze',
    name: 'Bronze',
    levels: 20,
    pointsPerLevel: 85,
    targetRatingMin: 1080,
    targetRatingMax: 1300,
    accent: '#a86434',
    accentLight: '#e09a64',
  },
  {
    id: 'silver',
    name: 'Silver',
    levels: 20,
    pointsPerLevel: 115,
    targetRatingMin: 1260,
    targetRatingMax: 1480,
    accent: '#7e8b99',
    accentLight: '#ced8e3',
  },
  {
    id: 'crystal',
    name: 'Crystal',
    levels: 20,
    pointsPerLevel: 150,
    targetRatingMin: 1440,
    targetRatingMax: 1660,
    accent: '#2b8fb8',
    accentLight: '#7ad4f5',
  },
  {
    id: 'elite',
    name: 'Elite',
    levels: 20,
    pointsPerLevel: 190,
    targetRatingMin: 1620,
    targetRatingMax: 1840,
    accent: '#6d48b8',
    accentLight: '#b494f6',
  },
  {
    id: 'champion',
    name: 'Champion',
    levels: 20,
    pointsPerLevel: 240,
    targetRatingMin: 1800,
    targetRatingMax: 2020,
    accent: '#c77d1a',
    accentLight: '#f7c35c',
  },
  {
    id: 'legend',
    name: 'Legend',
    levels: 20,
    pointsPerLevel: 300,
    targetRatingMin: 1960,
    targetRatingMax: 2200,
    accent: '#b8324f',
    accentLight: '#ff7a96',
  },
];

export const PUZZLE_THEME_FILTERS: readonly {
  id: PuzzleThemeFilter;
  label: string;
  description: string;
}[] = [
  {
    id: 'all',
    label: 'All',
    description: 'Every tactical motif mixed together',
  },
  {
    id: 'mate',
    label: 'Mate',
    description: 'Mate in 1, Mate in 2, and forced checkmates',
  },
  {
    id: 'fork',
    label: 'Forks',
    description: 'Double attacks on two targets at once',
  },
  {
    id: 'pin',
    label: 'Pins',
    description: 'Freeze defenders against a higher-value piece',
  },
  {
    id: 'skewer',
    label: 'Skewers',
    description: 'Force a valuable piece aside to win behind it',
  },
  {
    id: 'discoveredAttack',
    label: 'Discovered Attack',
    description: 'Unleash hidden lines with a tempo move',
  },
  {
    id: 'endgame',
    label: 'Endgames',
    description: 'Convert king, pawn, and rook endings',
  },
];

export const STORM_DURATION_SECONDS = 180;
export const STORM_WRONG_PENALTY_SECONDS = 10;

export function stormBonusForCombo(combo: number): number {
  if (combo === 5) return 3;
  if (combo === 12) return 5;
  if (combo === 20) return 7;
  if (combo >= 30 && combo % 10 === 0) return 10;
  return 0;
}

export function stormComboProgress(combo: number): {
  previousMilestone: number;
  nextMilestone: number;
  nextBonus: number;
  fraction: number;
} {
  if (combo < 5) {
    return {
      previousMilestone: 0,
      nextMilestone: 5,
      nextBonus: 3,
      fraction: combo / 5,
    };
  }
  if (combo < 12) {
    return {
      previousMilestone: 5,
      nextMilestone: 12,
      nextBonus: 5,
      fraction: (combo - 5) / 7,
    };
  }
  if (combo < 20) {
    return {
      previousMilestone: 12,
      nextMilestone: 20,
      nextBonus: 7,
      fraction: (combo - 12) / 8,
    };
  }
  if (combo < 30) {
    return {
      previousMilestone: 20,
      nextMilestone: 30,
      nextBonus: 10,
      fraction: (combo - 20) / 10,
    };
  }
  const prev = Math.floor(combo / 10) * 10;
  const next = prev + 10;
  return {
    previousMilestone: prev,
    nextMilestone: next,
    nextBonus: 10,
    fraction: (combo - prev) / 10,
  };
}

export function getPuzzlePathProgress(points: number): PuzzlePathProgress {
  const safePoints = Math.max(0, Math.floor(points));
  const cyclePoints = PUZZLE_TIERS.reduce(
    (sum, t) => sum + t.levels * t.pointsPerLevel,
    0,
  );
  const prestige = Math.floor(safePoints / cyclePoints);
  let remaining = safePoints % cyclePoints;

  for (let i = 0; i < PUZZLE_TIERS.length; i++) {
    const tier = PUZZLE_TIERS[i];
    const tierSpan = tier.levels * tier.pointsPerLevel;
    if (remaining < tierSpan || i === PUZZLE_TIERS.length - 1) {
      const levelIndex = Math.min(
        tier.levels - 1,
        Math.floor(remaining / tier.pointsPerLevel),
      );
      const level = levelIndex + 1;
      const levelPoints = remaining - levelIndex * tier.pointsPerLevel;
      const levelPointsRequired = tier.pointsPerLevel;
      const levelRatio = (level - 1) / Math.max(1, tier.levels - 1);
      const targetRating = Math.round(
        tier.targetRatingMin +
          (tier.targetRatingMax - tier.targetRatingMin) * levelRatio,
      );
      return {
        tierIndex: i,
        tier,
        nextTier: PUZZLE_TIERS[i + 1] ?? null,
        level,
        levelPoints,
        levelPointsRequired,
        levelProgress: Math.min(1, levelPoints / levelPointsRequired),
        totalPoints: safePoints,
        targetRating,
        prestige,
      };
    }
    remaining -= tierSpan;
  }

  const first = PUZZLE_TIERS[0];
  return {
    tierIndex: 0,
    tier: first,
    nextTier: PUZZLE_TIERS[1],
    level: 1,
    levelPoints: 0,
    levelPointsRequired: first.pointsPerLevel,
    levelProgress: 0,
    totalPoints: safePoints,
    targetRating: first.targetRatingMin,
    prestige: 0,
  };
}

export function calculatePuzzlePoints(
  puzzleRating: number,
  options: {
    usedHint?: boolean;
    hadMistake?: boolean;
    tierIndex?: number;
  } = {},
): number {
  const base = Math.round(18 + Math.max(0, puzzleRating - 600) / 30);
  const tierBonus = 1 + (options.tierIndex ?? 0) * 0.08;
  let total = base * tierBonus;
  if (options.usedHint) total *= 0.5;
  if (options.hadMistake) total *= 0.5;
  return Math.max(5, Math.round(total));
}

const THEME_LABELS: Record<string, string> = {
  mateIn1: 'Mate in 1',
  mateIn2: 'Mate in 2',
  mate: 'Checkmate',
  fork: 'Fork',
  pin: 'Pin',
  skewer: 'Skewer',
  discoveredAttack: 'Discovered Attack',
  endgame: 'Endgame',
};

export function formatPuzzleTheme(theme: string): string {
  return THEME_LABELS[theme] ?? theme;
}

export function puzzleDisplayThemes(puzzle: PuzzleEntry): string[] {
  const ordered = [
    'mateIn1',
    'mateIn2',
    'fork',
    'pin',
    'skewer',
    'discoveredAttack',
    'endgame',
    'mate',
  ];
  const present = ordered.filter((t) => puzzle.themes.includes(t));
  const filtered = present.filter(
    (t) =>
      !(
        t === 'mate' &&
        (present.includes('mateIn1') || present.includes('mateIn2'))
      ),
  );
  return filtered.slice(0, 2).map(formatPuzzleTheme);
}

let cachedPack: Promise<readonly PuzzleEntry[]> | undefined;

export function loadPuzzlePack(): Promise<readonly PuzzleEntry[]> {
  cachedPack ??= import('./puzzles.json')
    .then((mod) => mod.default as readonly PuzzleEntry[])
    .catch((error) => {
      cachedPack = undefined;
      throw error;
    });
  return cachedPack;
}

export function resetPuzzlePackCacheForTests() {
  cachedPack = undefined;
}

export function parsePuzzleUci(uci: string): {
  from: Square;
  to: Square;
  promotion?: 'q' | 'r' | 'b' | 'n';
} {
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    promotion: (uci.slice(4) || undefined) as 'q' | 'r' | 'b' | 'n' | undefined,
  };
}

export function applyPuzzleSetup(puzzle: PuzzleEntry): PuzzleSetup {
  if (puzzle.moves.length < 2) {
    throw new Error(`Puzzle ${puzzle.id} has fewer than 2 moves.`);
  }
  const chess = new Chess(puzzle.fen);
  const setupMove = puzzle.moves[0];
  const move = chess.move(parsePuzzleUci(setupMove));
  if (!move) {
    throw new Error(`Invalid setup move ${setupMove} for puzzle ${puzzle.id}`);
  }
  return {
    fen: chess.fen(),
    parentFen: puzzle.fen,
    setupMove,
    setupSan: move.san,
    solverColor: chess.turn(),
    expectedMove: puzzle.moves[1],
    totalPlayerMoves: Math.ceil((puzzle.moves.length - 1) / 2),
  };
}

export function evaluatePuzzleMove(
  fen: string,
  puzzle: PuzzleEntry,
  solutionIndex: number,
  uci: string,
): PuzzleMoveEvaluation {
  const chess = new Chess(fen);
  const move = chess.move(parsePuzzleUci(uci));
  if (!move) {
    throw new Error(`Illegal puzzle move ${uci}`);
  }
  const normalized = move.from + move.to + (move.promotion ?? '');
  const expected = puzzle.moves[solutionIndex];
  const checkmate = chess.isCheckmate();

  if (normalized === expected || checkmate) {
    if (checkmate || solutionIndex + 1 >= puzzle.moves.length) {
      return {
        outcome: 'solved',
        uci: normalized,
        san: move.san,
        afterFen: chess.fen(),
        checkmate,
      };
    }
    return {
      outcome: 'continue',
      uci: normalized,
      san: move.san,
      afterFen: chess.fen(),
      nextIndex: solutionIndex + 1,
      replyUci: puzzle.moves[solutionIndex + 1],
    };
  }

  return {
    outcome: 'wrong',
    uci: normalized,
    san: move.san,
    afterFen: chess.fen(),
  };
}

export function applyPuzzleUci(
  fen: string,
  uci: string,
): { fen: string; san: string; uci: string } {
  const chess = new Chess(fen);
  const move = chess.move(parsePuzzleUci(uci));
  return {
    fen: chess.fen(),
    san: move.san,
    uci: move.from + move.to + (move.promotion ?? ''),
  };
}

export function updatePuzzleRating(
  userRating: number,
  puzzleRating: number,
  solved: boolean,
): { rating: number; delta: number } {
  const expected = 1 / (1 + 10 ** ((puzzleRating - userRating) / 400));
  const score = solved ? 1 : 0;
  const rawDelta = Math.round(32 * (score - expected));
  const nextRating = Math.max(400, Math.min(2800, userRating + rawDelta));
  return {
    rating: nextRating,
    delta: nextRating - userRating,
  };
}

export function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function previousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return localDateKey(dt);
}

export function defaultPuzzleStats(): PuzzleStats {
  return {
    rating: DEFAULT_PUZZLE_RATING,
    solvedCount: 0,
    attemptedCount: 0,
    points: 0,
    dailyStreak: 0,
    bestStreakRun: 0,
    bestStormScore: 0,
    lastSolvedDate: null,
    dailyPuzzleSolvedDate: null,
    solvedIds: [],
    history: [],
  };
}

function sanitizeHistory(raw: unknown): PuzzleAttemptRecord[] {
  if (!Array.isArray(raw)) return [];
  const valid: PuzzleAttemptRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<PuzzleAttemptRecord>;
    if (
      typeof rec.id === 'string' &&
      typeof rec.puzzleId === 'string' &&
      typeof rec.rating === 'number' &&
      (rec.outcome === 'solved' || rec.outcome === 'failed') &&
      typeof rec.timestamp === 'number'
    ) {
      valid.push({
        id: rec.id,
        puzzleId: rec.puzzleId,
        rating: rec.rating,
        themes: Array.isArray(rec.themes)
          ? rec.themes.filter((t): t is string => typeof t === 'string')
          : [],
        mode: typeof rec.mode === 'string' ? (rec.mode as PuzzleMode) : 'rated',
        outcome: rec.outcome,
        usedHint: Boolean(rec.usedHint),
        pointsEarned:
          typeof rec.pointsEarned === 'number' && rec.pointsEarned >= 0
            ? Math.round(rec.pointsEarned)
            : 0,
        timestamp: rec.timestamp,
      });
    }
  }
  return valid.slice(0, 50);
}

export function readPuzzleStats(): PuzzleStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return defaultPuzzleStats();
    const parsed = JSON.parse(raw) as Partial<PuzzleStats>;
    return {
      rating:
        typeof parsed.rating === 'number' && Number.isFinite(parsed.rating)
          ? Math.max(400, Math.min(2800, Math.round(parsed.rating)))
          : DEFAULT_PUZZLE_RATING,
      solvedCount:
        typeof parsed.solvedCount === 'number' && parsed.solvedCount >= 0
          ? Math.floor(parsed.solvedCount)
          : 0,
      attemptedCount:
        typeof parsed.attemptedCount === 'number' &&
        Number.isFinite(parsed.attemptedCount) &&
        parsed.attemptedCount >= 0
          ? Math.floor(parsed.attemptedCount)
          : typeof parsed.solvedCount === 'number' &&
              Number.isFinite(parsed.solvedCount) &&
              parsed.solvedCount >= 0
            ? Math.floor(parsed.solvedCount)
            : 0,
      points:
        typeof parsed.points === 'number' &&
        Number.isFinite(parsed.points) &&
        parsed.points >= 0
          ? Math.floor(parsed.points)
          : 0,
      dailyStreak:
        typeof parsed.dailyStreak === 'number' &&
        Number.isFinite(parsed.dailyStreak) &&
        parsed.dailyStreak >= 0
          ? Math.floor(parsed.dailyStreak)
          : 0,
      bestStreakRun:
        typeof parsed.bestStreakRun === 'number' &&
        Number.isFinite(parsed.bestStreakRun) &&
        parsed.bestStreakRun >= 0
          ? Math.floor(parsed.bestStreakRun)
          : 0,
      bestStormScore:
        typeof parsed.bestStormScore === 'number' &&
        Number.isFinite(parsed.bestStormScore) &&
        parsed.bestStormScore >= 0
          ? Math.floor(parsed.bestStormScore)
          : 0,
      lastSolvedDate:
        typeof parsed.lastSolvedDate === 'string'
          ? parsed.lastSolvedDate
          : null,
      dailyPuzzleSolvedDate:
        typeof parsed.dailyPuzzleSolvedDate === 'string'
          ? parsed.dailyPuzzleSolvedDate
          : null,
      solvedIds: Array.isArray(parsed.solvedIds)
        ? parsed.solvedIds.filter((x): x is string => typeof x === 'string')
        : [],
      history: sanitizeHistory(parsed.history),
    };
  } catch {
    return defaultPuzzleStats();
  }
}

export function writePuzzleStats(stats: PuzzleStats): void {
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Session-only fallback when storage is unavailable
  }
}

let attemptSequence = 0;

function nextAttemptId(puzzleId: string, timestamp: number): string {
  attemptSequence += 1;
  return `${puzzleId}-${timestamp}-${attemptSequence}`;
}

export function recordPuzzleSolve(
  stats: PuzzleStats,
  puzzle: PuzzleEntry,
  options: {
    ratedWin: boolean;
    isDaily?: boolean;
    todayKey?: string;
    mode?: PuzzleMode;
    usedHint?: boolean;
    hadMistake?: boolean;
    awardPoints?: boolean;
    timestamp?: number;
  },
): { stats: PuzzleStats; ratingDelta: number; pointsEarned: number } {
  const todayKey = options.todayKey ?? localDateKey();
  const yesterdayKey = previousDateKey(todayKey);

  let nextStreak = stats.dailyStreak;
  if (stats.lastSolvedDate === todayKey) {
    nextStreak = Math.max(1, stats.dailyStreak);
  } else if (stats.lastSolvedDate === yesterdayKey) {
    nextStreak = stats.dailyStreak + 1;
  } else {
    nextStreak = 1;
  }

  let nextRating = stats.rating;
  let ratingDelta = 0;
  if (options.ratedWin) {
    const updated = updatePuzzleRating(stats.rating, puzzle.rating, true);
    nextRating = updated.rating;
    ratingDelta = updated.delta;
  }

  const progress = getPuzzlePathProgress(stats.points);
  const pointsEarned =
    options.awardPoints === false
      ? 0
      : calculatePuzzlePoints(puzzle.rating, {
          usedHint: options.usedHint,
          hadMistake: options.hadMistake,
          tierIndex: progress.tierIndex,
        });

  const nextSolvedIds = stats.solvedIds.includes(puzzle.id)
    ? stats.solvedIds
    : [...stats.solvedIds, puzzle.id].slice(-1000);

  const ts = options.timestamp ?? Date.now();
  const attemptEntry: PuzzleAttemptRecord = {
    id: nextAttemptId(puzzle.id, ts),
    puzzleId: puzzle.id,
    rating: puzzle.rating,
    themes: puzzleDisplayThemes(puzzle),
    mode: options.mode ?? (options.isDaily ? 'daily' : 'rated'),
    outcome: 'solved',
    usedHint: Boolean(options.usedHint),
    pointsEarned,
    timestamp: ts,
  };

  return {
    ratingDelta,
    pointsEarned,
    stats: {
      ...stats,
      rating: nextRating,
      solvedCount: stats.solvedCount + 1,
      attemptedCount: stats.attemptedCount + 1,
      points: stats.points + pointsEarned,
      dailyStreak: nextStreak,
      lastSolvedDate: todayKey,
      dailyPuzzleSolvedDate: options.isDaily
        ? todayKey
        : stats.dailyPuzzleSolvedDate,
      solvedIds: nextSolvedIds,
      history: [attemptEntry, ...stats.history].slice(0, 50),
    },
  };
}

export function recordPuzzleFailure(
  stats: PuzzleStats,
  puzzle: PuzzleEntry,
  options: {
    mode?: PuzzleMode;
    ratedLoss?: boolean;
    timestamp?: number;
  } = {},
): { stats: PuzzleStats; ratingDelta: number } {
  const ratedLoss = options.ratedLoss ?? true;
  const updated = ratedLoss
    ? updatePuzzleRating(stats.rating, puzzle.rating, false)
    : { rating: stats.rating, delta: 0 };

  const ts = options.timestamp ?? Date.now();
  const attemptEntry: PuzzleAttemptRecord = {
    id: nextAttemptId(puzzle.id, ts),
    puzzleId: puzzle.id,
    rating: puzzle.rating,
    themes: puzzleDisplayThemes(puzzle),
    mode: options.mode ?? 'rated',
    outcome: 'failed',
    usedHint: false,
    pointsEarned: 0,
    timestamp: ts,
  };

  return {
    ratingDelta: updated.delta,
    stats: {
      ...stats,
      rating: updated.rating,
      attemptedCount: stats.attemptedCount + 1,
      history: [attemptEntry, ...stats.history].slice(0, 50),
    },
  };
}

export function matchesPuzzleTheme(
  puzzle: PuzzleEntry,
  filter: PuzzleThemeFilter,
): boolean {
  if (filter === 'all') return true;
  if (filter === 'mate') {
    return (
      puzzle.themes.includes('mate') ||
      puzzle.themes.includes('mateIn1') ||
      puzzle.themes.includes('mateIn2')
    );
  }
  return puzzle.themes.includes(filter);
}

export function pickDailyPuzzle(
  pack: readonly PuzzleEntry[],
  dateKey: string = localDateKey(),
): PuzzleEntry {
  if (!pack.length) throw new Error('Puzzle pack is empty.');
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = (hash >>> 0) % pack.length;
  return pack[index];
}

export function pickNextPuzzle(
  pack: readonly PuzzleEntry[],
  options: {
    targetRating: number;
    theme?: PuzzleThemeFilter;
    solvedIds?: ReadonlySet<string>;
    excludeId?: string;
    excludeIds?: ReadonlySet<string>;
    rng?: () => number;
  },
): PuzzleEntry {
  const theme = options.theme ?? 'all';
  const rng = options.rng ?? Math.random;
  let pool = pack.filter((p) => matchesPuzzleTheme(p, theme));
  if (!pool.length) pool = [...pack];
  if (!pool.length) throw new Error('Puzzle pack is empty.');

  const withoutExcluded =
    pool.length > 1
      ? pool.filter(
          (p) => p.id !== options.excludeId && !options.excludeIds?.has(p.id),
        )
      : pool;
  const basePool = withoutExcluded.length ? withoutExcluded : pool;
  const unsolved = options.solvedIds
    ? basePool.filter((p) => !options.solvedIds!.has(p.id))
    : basePool;
  const candidates = unsolved.length ? unsolved : basePool;

  const sorted = [...candidates].sort(
    (a, b) =>
      Math.abs(a.rating - options.targetRating) -
      Math.abs(b.rating - options.targetRating),
  );
  const windowSize = Math.min(8, sorted.length);
  const pickIndex = Math.floor(
    Math.max(0, Math.min(0.999999, rng())) * windowSize,
  );
  return sorted[pickIndex];
}

export function pickStreakPuzzle(
  pack: readonly PuzzleEntry[],
  streakStep: number,
  seenIds?: ReadonlySet<string>,
  rng?: () => number,
): PuzzleEntry {
  const targetRating = Math.min(2200, 680 + streakStep * 45);
  return pickNextPuzzle(pack, {
    targetRating,
    excludeIds: seenIds,
    rng,
  });
}

export function pickStormPuzzle(
  pack: readonly PuzzleEntry[],
  solvedCount: number,
  seenIds?: ReadonlySet<string>,
  rng?: () => number,
): PuzzleEntry {
  const targetRating = Math.min(1850, 720 + solvedCount * 35);
  return pickNextPuzzle(pack, {
    targetRating,
    excludeIds: seenIds,
    rng,
  });
}

export function puzzleToExplorationInput(
  puzzle: PuzzleEntry,
  playedMoves: readonly string[] = [],
): { pgn: string; ply: number } {
  const allMoves = [puzzle.moves[0], ...playedMoves];
  const chess = new Chess(puzzle.fen);
  const tokens: string[] = [];

  for (let i = 0; i < allMoves.length; i++) {
    const moveNum = Number(chess.fen().split(' ')[5]) || 1;
    const turn = chess.turn();
    const m = chess.move(parsePuzzleUci(allMoves[i]));
    if (!m) break;
    if (turn === 'w') {
      tokens.push(`${moveNum}. ${m.san}`);
    } else if (i === 0) {
      tokens.push(`${moveNum}... ${m.san}`);
    } else {
      tokens.push(m.san);
    }
  }

  const pgn = [
    `[Event "Lichess CC0 Puzzle ${puzzle.id}"]`,
    `[Site "https://lichess.org/training/${puzzle.id}"]`,
    `[SetUp "1"]`,
    `[FEN "${puzzle.fen}"]`,
    `[Result "*"]`,
    '',
    `${tokens.join(' ')} *`,
  ].join('\n');

  return { pgn, ply: allMoves.length };
}
