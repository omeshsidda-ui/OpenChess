import { START_FEN } from './playGameShared';
import { parseFenPlacement } from './premove';

export type CapturedPieceType = 'p' | 'n' | 'b' | 'r' | 'q';

export interface CapturedGroup {
  type: CapturedPieceType;
  count: number;
}

export interface CapturedSummary {
  /** Black pieces missing vs initialFen (captured by White), ordered p -> q. */
  byWhite: readonly CapturedGroup[];
  /** White pieces missing vs initialFen (captured by Black), ordered p -> q. */
  byBlack: readonly CapturedGroup[];
  /** Net board material: positive favors White, negative favors Black. */
  materialDiff: number;
  /** Material advantage badge for White (> 0) or 0. */
  whiteAdvantage: number;
  /** Material advantage badge for Black (> 0) or 0. */
  blackAdvantage: number;
}

const PIECE_ORDER: readonly CapturedPieceType[] = ['p', 'n', 'b', 'r', 'q'];
const PIECE_VALUES: Record<CapturedPieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
};

const EMPTY_SUMMARY: CapturedSummary = {
  byWhite: [],
  byBlack: [],
  materialDiff: 0,
  whiteAdvantage: 0,
  blackAdvantage: 0,
};

type ColorCounts = Record<CapturedPieceType, number>;

function createEmptyCounts(): ColorCounts {
  return { p: 0, n: 0, b: 0, r: 0, q: 0 };
}

function countBoardPieces(
  fen: string,
): { w: ColorCounts; b: ColorCounts } | null {
  const placement = fen.trim().split(/\s+/)[0] ?? '';
  const ranks = placement.split('/');
  if (ranks.length !== 8) return null;

  for (const rank of ranks) {
    let files = 0;
    for (const ch of rank) {
      if (ch >= '1' && ch <= '8') {
        files += Number(ch);
      } else if ('pnbrqkPNBRQK'.includes(ch)) {
        files += 1;
      } else {
        return null;
      }
    }
    if (files !== 8) return null;
  }

  const { pieces } = parseFenPlacement(fen);
  const counts = { w: createEmptyCounts(), b: createEmptyCounts() };
  for (const piece of Object.values(pieces)) {
    if (!piece || piece.type === 'k') continue;
    counts[piece.color][piece.type] += 1;
  }
  return counts;
}

function materialTotal(counts: ColorCounts): number {
  let total = 0;
  for (const type of PIECE_ORDER) {
    total += counts[type] * PIECE_VALUES[type];
  }
  return total;
}

function buildGroups(
  start: ColorCounts,
  current: ColorCounts,
): CapturedGroup[] {
  const groups: CapturedGroup[] = [];
  for (const type of PIECE_ORDER) {
    const missing = Math.max(0, start[type] - current[type]);
    if (missing > 0) groups.push({ type, count: missing });
  }
  return groups;
}

/**
 * Compute captured pieces and net material balance by diffing currentFen
 * against initialFen (matching Chess.com live player bars).
 */
export function computeCapturedPieces(
  initialFen: string | undefined,
  currentFen: string,
): CapturedSummary {
  const startCounts = countBoardPieces(initialFen || START_FEN);
  const currentCounts = countBoardPieces(currentFen);
  if (!startCounts || !currentCounts) return EMPTY_SUMMARY;

  const byWhite = buildGroups(startCounts.b, currentCounts.b);
  const byBlack = buildGroups(startCounts.w, currentCounts.w);
  const materialDiff =
    materialTotal(currentCounts.w) - materialTotal(currentCounts.b);

  return {
    byWhite,
    byBlack,
    materialDiff,
    whiteAdvantage: materialDiff > 0 ? materialDiff : 0,
    blackAdvantage: materialDiff < 0 ? -materialDiff : 0,
  };
}
