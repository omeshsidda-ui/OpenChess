import { Chess, type Square } from 'chess.js';
import type { EvaluateOptions, PositionEval } from '@openchess/engine-uci';

export type BotTier = 'Beginner' | 'Intermediate' | 'Advanced' | 'Master';

export const BOT_TIERS: readonly BotTier[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
  'Master',
];

export interface BotPreset {
  id: string;
  name: string;
  elo: number;
  tier: BotTier;
  title: string;
  greeting: string;
  tagline: string;
  piece: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
  skillLevel?: number;
  uciElo?: number;
  depth: number;
  budgetMs: number;
  bookMaxPly: number;
  whiteOpenings: readonly string[];
  preferredEcoPrefixes?: readonly string[];
}

export const BOT_PRESETS: readonly BotPreset[] = [
  {
    id: 'sunny',
    name: 'Sunny',
    elo: 600,
    tier: 'Beginner',
    title: 'Curious',
    greeting: "Hi, I'm Sunny! Ready for a fun game?",
    tagline: 'Cheerful newcomer who loves active pieces.',
    piece: 'p',
    skillLevel: 0,
    depth: 1,
    budgetMs: 90,
    bookMaxPly: 2,
    whiteOpenings: ['e2e4', 'd2d4', 'c2c4'],
    preferredEcoPrefixes: ['A', 'C'],
  },
  {
    id: 'pip',
    name: 'Pip',
    elo: 800,
    tier: 'Beginner',
    title: 'Casual',
    greeting: "Hi, I'm Pip! Let's play!",
    tagline: 'Playful beginner. Loves pushing pawns and quick attacks.',
    piece: 'p',
    skillLevel: 0,
    depth: 2,
    budgetMs: 120,
    bookMaxPly: 4,
    whiteOpenings: ['e2e4', 'd2d4', 'c2c4', 'g1f3', 'b2b3'],
    preferredEcoPrefixes: ['A', 'B', 'C'],
  },
  {
    id: 'milo',
    name: 'Milo',
    elo: 1050,
    tier: 'Beginner',
    title: 'Club Novice',
    greeting: "Hey, I'm Milo! Watch out for my knights!",
    tagline: 'Spots simple forks and enjoys open tactical skirmishes.',
    piece: 'n',
    skillLevel: 3,
    depth: 4,
    budgetMs: 180,
    bookMaxPly: 6,
    whiteOpenings: ['e2e4', 'd2d4'],
    preferredEcoPrefixes: ['B', 'C', 'D'],
  },
  {
    id: 'clara',
    name: 'Clara',
    elo: 1320,
    tier: 'Intermediate',
    title: 'Positional',
    greeting: "Hello, I'm Clara. Let's play a clean opening!",
    tagline: 'Classical openings, steady development, and sound structure.',
    piece: 'b',
    uciElo: 1320,
    depth: 6,
    budgetMs: 250,
    bookMaxPly: 8,
    whiteOpenings: ['e2e4', 'd2d4', 'c2c4'],
    preferredEcoPrefixes: ['C', 'D'],
  },
  {
    id: 'soren',
    name: 'Soren',
    elo: 1460,
    tier: 'Intermediate',
    title: 'Solid',
    greeting: "I'm Soren. I won't give up a pawn easily.",
    tagline: 'Patient defender who castles early and trades cleanly.',
    piece: 'b',
    uciElo: 1460,
    depth: 7,
    budgetMs: 300,
    bookMaxPly: 8,
    whiteOpenings: ['d2d4', 'c2c4', 'g1f3'],
    preferredEcoPrefixes: ['D', 'A'],
  },
  {
    id: 'viktor',
    name: 'Viktor',
    elo: 1600,
    tier: 'Intermediate',
    title: 'Tactician',
    greeting: "I'm Viktor. Leave a piece loose and I'll find it.",
    tagline: 'Sharp counterattacks. Punishes loose pieces and slow play.',
    piece: 'r',
    uciElo: 1600,
    depth: 8,
    budgetMs: 350,
    bookMaxPly: 10,
    whiteOpenings: ['e2e4', 'd2d4'],
    preferredEcoPrefixes: ['B', 'C', 'E'],
  },
  {
    id: 'nadia',
    name: 'Nadia',
    elo: 1750,
    tier: 'Advanced',
    title: 'Dynamic',
    greeting: "Hi, I'm Nadia! Ready for some kingside pressure?",
    tagline: 'Active piece play, initiative, and daring sacrifices.',
    piece: 'q',
    uciElo: 1750,
    depth: 9,
    budgetMs: 400,
    bookMaxPly: 10,
    whiteOpenings: ['e2e4', 'c2c4', 'd2d4'],
    preferredEcoPrefixes: ['B', 'C', 'E'],
  },
  {
    id: 'elena',
    name: 'Elena',
    elo: 1900,
    tier: 'Advanced',
    title: 'Endgame',
    greeting: "I'm Elena. Every tempo matters in the endgame.",
    tagline: 'Patient positional pressure and accurate endgame technique.',
    piece: 'q',
    uciElo: 1900,
    depth: 10,
    budgetMs: 450,
    bookMaxPly: 12,
    whiteOpenings: ['d2d4', 'c2c4', 'g1f3', 'e2e4'],
    preferredEcoPrefixes: ['D', 'E', 'B', 'C'],
  },
  {
    id: 'kael',
    name: 'Kael',
    elo: 2050,
    tier: 'Master',
    title: 'Strategist',
    greeting: "I'm Kael. Let's test your long-term planning.",
    tagline: 'Prophylactic plans and surgical pawn breaks.',
    piece: 'r',
    uciElo: 2050,
    depth: 11,
    budgetMs: 520,
    bookMaxPly: 12,
    whiteOpenings: ['c2c4', 'd2d4', 'g1f3', 'e2e4'],
    preferredEcoPrefixes: ['D', 'E', 'A'],
  },
  {
    id: 'atlas',
    name: 'Atlas',
    elo: 2200,
    tier: 'Master',
    title: 'Grandmaster',
    greeting: "I'm Atlas. Bring your sharpest preparation.",
    tagline: 'Deep calculation, broad repertoire, and relentless precision.',
    piece: 'k',
    uciElo: 2200,
    depth: 12,
    budgetMs: 600,
    bookMaxPly: 14,
    whiteOpenings: ['e2e4', 'd2d4', 'c2c4', 'g1f3'],
    preferredEcoPrefixes: ['B', 'C', 'D', 'E'],
  },
];

export type TimeControlId = 'untimed' | '3+2' | '5+0' | '10+0';

export interface TimeControlPreset {
  id: TimeControlId;
  label: string;
  shortLabel: string;
  initialMs: number | null;
  incrementMs: number;
  pgn: string;
}

export const TIME_CONTROLS: readonly TimeControlPreset[] = [
  {
    id: '10+0',
    label: '10 min',
    shortLabel: '10+0',
    initialMs: 10 * 60 * 1000,
    incrementMs: 0,
    pgn: '600+0',
  },
  {
    id: '5+0',
    label: '5 min',
    shortLabel: '5+0',
    initialMs: 5 * 60 * 1000,
    incrementMs: 0,
    pgn: '300+0',
  },
  {
    id: '3+2',
    label: '3 | 2',
    shortLabel: '3+2',
    initialMs: 3 * 60 * 1000,
    incrementMs: 2 * 1000,
    pgn: '180+2',
  },
  {
    id: 'untimed',
    label: 'Untimed',
    shortLabel: 'No clock',
    initialMs: null,
    incrementMs: 0,
    pgn: '-',
  },
];

export const BOT_DELAY_MIN_MS = 400;
export const BOT_DELAY_MAX_MS = 700;

export function randomBotDelayMs(rng: () => number = Math.random): number {
  const clamped = Math.max(0, Math.min(0.999999, rng()));
  return (
    BOT_DELAY_MIN_MS +
    Math.floor(clamped * (BOT_DELAY_MAX_MS - BOT_DELAY_MIN_MS + 1))
  );
}

export function getBotPreset(id: string): BotPreset {
  return BOT_PRESETS.find((bot) => bot.id === id) ?? BOT_PRESETS[0];
}

export function getTimeControl(id: TimeControlId): TimeControlPreset {
  return TIME_CONTROLS.find((tc) => tc.id === id) ?? TIME_CONTROLS[0];
}

export interface OpeningIndex {
  openingBookMoves(fen: string): string[];
  lookupOpeningPosition(fen: string): { eco: string; name: string } | null;
}

let cachedOpeningBook: Promise<OpeningIndex | null> | undefined;

export function loadOpeningIndex(): Promise<OpeningIndex | null> {
  cachedOpeningBook ??= import('@/features/openings/openings')
    .then((m) => m.loadOpeningBook())
    .catch(() => {
      cachedOpeningBook = undefined;
      return null;
    });
  return cachedOpeningBook;
}

const RISKY_EARLY_MOVES = new Set([
  'f2f3',
  'g2g4',
  'h2h4',
  'a2a4',
  'f7f6',
  'g7g5',
]);

export function pickBotBookMove(
  fen: string,
  ply: number,
  bot: BotPreset,
  book: OpeningIndex | null | undefined,
  rng: () => number = Math.random,
): string | undefined {
  if (!book || ply >= bot.bookMaxPly) return undefined;
  const bookMoves = book.openingBookMoves(fen);
  if (!bookMoves.length) return undefined;

  const chess = new Chess(fen);
  const legalByUci = new Map<string, string>();
  for (const move of chess.moves({ verbose: true })) {
    const uci = move.from + move.to + (move.promotion ?? '');
    legalByUci.set(uci, move.after);
  }

  let candidates = bookMoves.filter((uci) => legalByUci.has(uci));
  if (!candidates.length) return undefined;

  if (ply <= 3) {
    const safe = candidates.filter((uci) => !RISKY_EARLY_MOVES.has(uci));
    if (safe.length) candidates = safe;
  }

  if (ply === 0 && bot.whiteOpenings.length) {
    const preferredFirst = candidates.filter((uci) =>
      bot.whiteOpenings.includes(uci),
    );
    if (preferredFirst.length) candidates = preferredFirst;
  } else if (bot.preferredEcoPrefixes?.length) {
    const preferredByEco = candidates.filter((uci) => {
      const afterFen = legalByUci.get(uci);
      const match = afterFen ? book.lookupOpeningPosition(afterFen) : null;
      return (
        match != null &&
        bot.preferredEcoPrefixes!.some((prefix) => match.eco.startsWith(prefix))
      );
    });
    if (preferredByEco.length) candidates = preferredByEco;
  }

  const index = Math.floor(
    Math.max(0, Math.min(0.999999, rng())) * candidates.length,
  );
  return candidates[index];
}

export interface BotEngine {
  evaluate(fen: string, options?: EvaluateOptions): Promise<PositionEval>;
  dispose(): void;
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException('Search aborted', 'AbortError');
  }
}

export async function selectBotMove({
  fen,
  startFen,
  moves,
  ply,
  bot,
  engine,
  signal,
  book,
  rng = Math.random,
}: {
  fen: string;
  startFen: string;
  moves: readonly string[];
  ply: number;
  bot: BotPreset;
  engine: BotEngine;
  signal?: AbortSignal;
  book?: OpeningIndex | null;
  rng?: () => number;
}): Promise<{ uci: string; source: 'book' | 'engine' | 'fallback' }> {
  throwIfAborted(signal);

  const resolvedBook =
    book !== undefined ? book : ply < bot.bookMaxPly ? await loadOpeningIndex() : null;
  throwIfAborted(signal);

  const bookMove = pickBotBookMove(fen, ply, bot, resolvedBook, rng);
  if (bookMove) {
    return { uci: bookMove, source: 'book' };
  }

  const chess = new Chess(fen);
  const legal = chess
    .moves({ verbose: true })
    .map((m) => m.from + m.to + (m.promotion ?? ''));
  if (!legal.length) {
    throw new Error('No legal moves in position');
  }

  try {
    const evalResult = await engine.evaluate(fen, {
      startFen,
      moves,
      depth: bot.depth,
      budgetMs: bot.budgetMs,
      skillLevel: bot.skillLevel,
      elo: bot.uciElo,
      signal,
    });
    throwIfAborted(signal);
    const candidate = evalResult.pv[0];
    if (candidate && legal.includes(candidate)) {
      return { uci: candidate, source: 'engine' };
    }
  } catch (error) {
    if (
      signal?.aborted ||
      (error instanceof Error && error.name === 'AbortError')
    ) {
      throw error;
    }
  }

  throwIfAborted(signal);
  const fallbackIndex = Math.floor(
    Math.max(0, Math.min(0.999999, rng())) * legal.length,
  );
  return { uci: legal[fallbackIndex], source: 'fallback' };
}

export function parseUciMove(uci: string): {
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
