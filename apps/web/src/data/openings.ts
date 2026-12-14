import { openingPositions } from './opening-positions';
import { positionKey } from './openingHistory';
import type { ReviewNode } from '@openchess/review-engine';

export function traceOpening(
  nodes: readonly ReviewNode[],
  mateDecision?: string,
) {
  const ids = new Set<string>();
  let name = '',
    key = '',
    last = '',
    departure: string | undefined;
  for (let i = 1; i < nodes.length; i++) {
    const node = nodes[i];
    if (!node.uci || !isOpeningMove(nodes[i - 1].fen, node.uci)) {
      if (last) departure = node.id;
      break;
    }
    ids.add(node.id);
    last = node.id;
    const match = lookupOpeningPosition(node.fen);
    if (match) {
      name = `${match.eco} · ${match.name}`;
      key = positionKey(node.fen);
    }
  }
  // A played mate can override a book grade without changing the book boundary.
  if (mateDecision) ids.delete(mateDecision);
  return { ids, name, key, last, departure };
}

/** A move is in book if it appears from this position, including transpositions. */
export function isOpeningMove(fen: string, uci: string): boolean {
  return openingPositions[positionKey(fen)]?.[uci] === 1;
}
/** The named opening at a position, including transpositions. */
export function lookupOpeningPosition(
  fen: string,
): { eco: string; name: string } | null {
  const found = openingPositions[positionKey(fen)]?._;
  return Array.isArray(found) ? { eco: found[0], name: found[1] } : null;
}

/** Return all CC0 opening book moves (in UCI notation) available from this FEN. */
export function openingBookMoves(fen: string): string[] {
  const entry = openingPositions[positionKey(fen)];
  if (!entry) return [];
  return Object.entries(entry)
    .filter(([key, value]) => key !== '_' && value === 1)
    .map(([uci]) => uci);
}
