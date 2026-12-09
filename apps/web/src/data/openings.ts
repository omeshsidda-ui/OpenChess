import { openingPositions } from './opening-positions';
function positionKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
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
