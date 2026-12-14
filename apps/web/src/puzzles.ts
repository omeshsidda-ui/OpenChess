import { Chess, type Square } from 'chess.js';

export type PuzzleThemeFilter =
  | 'all'
  | 'mate'
  | 'fork'
  | 'pin'
  | 'endgame'
  | 'skewer'
  | 'discoveredAttack';

export interface PuzzleEntry {
  id: string;
  fen: string;
  moves: readonly string[];
  rating: number;
  themes: readonly string[];
}

export interface PuzzleStats {
  rating: number;
  solvedCount: number;
  dailyStreak: number;
  lastSolvedDate: string | null;
  dailyPuzzleSolvedDate: string | null;
  solvedIds: string[];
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

export const PUZZLE_THEME_FILTERS: readonly {
  id: PuzzleThemeFilter;
  label: string;
}[] = [
  { id: 'all', label: 'All' },
  { id: 'mate', label: 'Mate' },
  { id: 'fork', label: 'Forks' },
  { id: 'pin', label: 'Pins' },
  { id: 'endgame', label: 'Endgames' },
];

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
      !(t === 'mate' && (present.includes('mateIn1') || present.includes('mateIn2'))),
  );
  return filtered.slice(0, 2).map(formatPuzzleTheme);
}

let cachedPack: Promise<readonly PuzzleEntry[]> | undefined;

export function loadPuzzlePack(): Promise<readonly PuzzleEntry[]> {
  cachedPack ??= import('./data/puzzles.json').then(
    (mod) => mod.default as readonly PuzzleEntry[],
  );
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
    promotion: (uci.slice(4) || undefined) as
      | 'q'
      | 'r'
      | 'b'
      | 'n'
      | undefined,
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
    dailyStreak: 0,
    lastSolvedDate: null,
    dailyPuzzleSolvedDate: null,
    solvedIds: [],
  };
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
      dailyStreak:
        typeof parsed.dailyStreak === 'number' && parsed.dailyStreak >= 0
          ? Math.floor(parsed.dailyStreak)
          : 0,
      lastSolvedDate:
        typeof parsed.lastSolvedDate === 'string' ? parsed.lastSolvedDate : null,
      dailyPuzzleSolvedDate:
        typeof parsed.dailyPuzzleSolvedDate === 'string'
          ? parsed.dailyPuzzleSolvedDate
          : null,
      solvedIds: Array.isArray(parsed.solvedIds)
        ? parsed.solvedIds.filter((x): x is string => typeof x === 'string')
        : [],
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

export function recordPuzzleSolve(
  stats: PuzzleStats,
  puzzle: PuzzleEntry,
  options: {
    ratedWin: boolean;
    isDaily?: boolean;
    todayKey?: string;
  },
): { stats: PuzzleStats; ratingDelta: number } {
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

  const nextSolvedIds = stats.solvedIds.includes(puzzle.id)
    ? stats.solvedIds
    : [...stats.solvedIds, puzzle.id].slice(-1000);

  return {
    ratingDelta,
    stats: {
      rating: nextRating,
      solvedCount: stats.solvedCount + 1,
      dailyStreak: nextStreak,
      lastSolvedDate: todayKey,
      dailyPuzzleSolvedDate: options.isDaily
        ? todayKey
        : stats.dailyPuzzleSolvedDate,
      solvedIds: nextSolvedIds,
    },
  };
}

export function recordPuzzleFailure(
  stats: PuzzleStats,
  puzzle: PuzzleEntry,
): { stats: PuzzleStats; ratingDelta: number } {
  const updated = updatePuzzleRating(stats.rating, puzzle.rating, false);
  return {
    ratingDelta: updated.delta,
    stats: {
      ...stats,
      rating: updated.rating,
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
    rng?: () => number;
  },
): PuzzleEntry {
  const theme = options.theme ?? 'all';
  const rng = options.rng ?? Math.random;
  let pool = pack.filter((p) => matchesPuzzleTheme(p, theme));
  if (!pool.length) pool = [...pack];
  if (!pool.length) throw new Error('Puzzle pack is empty.');

  const withoutCurrent =
    pool.length > 1 && options.excludeId
      ? pool.filter((p) => p.id !== options.excludeId)
      : pool;
  const unsolved = options.solvedIds
    ? withoutCurrent.filter((p) => !options.solvedIds!.has(p.id))
    : withoutCurrent;
  const candidates = unsolved.length ? unsolved : withoutCurrent;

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
