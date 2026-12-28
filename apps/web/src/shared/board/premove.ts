import { useSyncExternalStore } from 'react';
import type { Chess, PieceSymbol, Square } from 'chess.js';
import { readStorageItem, writeStorageItem } from '@/shared/lib/safeStorage';

export const PREMOVE_STORAGE_KEY = 'openchess-premoves';

export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

export interface QueuedPremove {
  from: Square;
  to: Square;
  promotion?: PromotionPiece;
}

export interface BoardPiece {
  color: 'w' | 'b';
  type: PieceSymbol;
}

export type BoardPieceMap = Partial<Record<Square, BoardPiece>>;

const preferenceListeners = new Set<() => void>();
let inMemoryPremoveEnabled: boolean | null = null;

export function getPremoveEnabled(): boolean {
  const stored = readStorageItem(PREMOVE_STORAGE_KEY);
  if (stored === 'on') return true;
  if (stored === 'off') return false;
  return inMemoryPremoveEnabled ?? false;
}

export function setPremoveEnabled(enabled: boolean): void {
  inMemoryPremoveEnabled = enabled;
  writeStorageItem(PREMOVE_STORAGE_KEY, enabled ? 'on' : 'off');
  for (const listener of preferenceListeners) listener();
}

function subscribePremovePreference(listener: () => void): () => void {
  preferenceListeners.add(listener);
  return () => preferenceListeners.delete(listener);
}

export function usePremovePreference() {
  const enabled = useSyncExternalStore(
    subscribePremovePreference,
    getPremoveEnabled,
    () => false,
  );
  return {
    enabled,
    setEnabled: setPremoveEnabled,
    toggle: () => setPremoveEnabled(!getPremoveEnabled()),
  };
}

const FILES = 'abcdefgh';

function coordsToSquare(file: number, rank: number): Square | null {
  if (file < 0 || file > 7 || rank < 1 || rank > 8) return null;
  return `${FILES[file]}${rank}` as Square;
}

function squareToCoords(square: Square): [number, number] {
  return [square.charCodeAt(0) - 97, Number(square[1])];
}

export function parseFenPlacement(fen: string): {
  pieces: BoardPieceMap;
  castling: string;
} {
  const parts = fen.trim().split(/\s+/);
  const placement = parts[0] ?? '';
  const castling = parts[2] ?? '-';
  const pieces: BoardPieceMap = {};
  const ranks = placement.split('/');
  for (let rIdx = 0; rIdx < Math.min(8, ranks.length); rIdx += 1) {
    const rank = 8 - rIdx;
    let file = 0;
    for (const ch of ranks[rIdx]) {
      if (ch >= '1' && ch <= '8') {
        file += Number(ch);
      } else {
        const sq = coordsToSquare(file, rank);
        const lower = ch.toLowerCase();
        if (sq && 'pnbrqk'.includes(lower)) {
          pieces[sq] = {
            color: ch === lower ? 'b' : 'w',
            type: lower as PieceSymbol,
          };
        }
        file += 1;
      }
    }
  }
  return { pieces, castling };
}

export function boardMapToFen(
  pieces: BoardPieceMap,
  templateFen: string,
): string {
  const rows: string[] = [];
  for (let rank = 8; rank >= 1; rank -= 1) {
    let row = '';
    let empty = 0;
    for (let file = 0; file < 8; file += 1) {
      const sq = coordsToSquare(file, rank)!;
      const piece = pieces[sq];
      if (!piece) {
        empty += 1;
      } else {
        if (empty > 0) {
          row += String(empty);
          empty = 0;
        }
        row += piece.color === 'w' ? piece.type.toUpperCase() : piece.type;
      }
    }
    if (empty > 0) row += String(empty);
    rows.push(row);
  }
  const suffix = templateFen.trim().split(/\s+/).slice(1).join(' ');
  return suffix ? `${rows.join('/')} ${suffix}` : `${rows.join('/')} w - - 0 1`;
}

function stripCastlingChars(castling: string, chars: string): string {
  if (castling === '-') return '-';
  let next = castling;
  for (const ch of chars) next = next.replace(ch, '');
  return next || '-';
}

export function projectPremoveBoard(
  fen: string,
  queue: readonly QueuedPremove[],
): {
  pieces: BoardPieceMap;
  castling: string;
  displayFen: string;
} {
  const { pieces, castling: initialCastling } = parseFenPlacement(fen);
  let castling = initialCastling;

  for (const move of queue) {
    const piece = pieces[move.from];
    if (!piece) continue;
    delete pieces[move.from];

    const [fromFile, fromRank] = squareToCoords(move.from);
    const [toFile] = squareToCoords(move.to);

    if (piece.type === 'k' && Math.abs(fromFile - toFile) === 2) {
      const kingSide = toFile > fromFile;
      const rookFrom = `${kingSide ? 'h' : 'a'}${fromRank}` as Square;
      const rookTo = `${kingSide ? 'f' : 'd'}${fromRank}` as Square;
      const rook = pieces[rookFrom];
      if (rook && rook.color === piece.color && rook.type === 'r') {
        delete pieces[rookFrom];
        pieces[rookTo] = rook;
      }
    }

    if (piece.type === 'k') {
      castling = stripCastlingChars(
        castling,
        piece.color === 'w' ? 'KQ' : 'kq',
      );
    } else if (move.from === 'h1' || move.to === 'h1') {
      castling = stripCastlingChars(castling, 'K');
    } else if (move.from === 'a1' || move.to === 'a1') {
      castling = stripCastlingChars(castling, 'Q');
    } else if (move.from === 'h8' || move.to === 'h8') {
      castling = stripCastlingChars(castling, 'k');
    } else if (move.from === 'a8' || move.to === 'a8') {
      castling = stripCastlingChars(castling, 'q');
    }

    pieces[move.to] = {
      color: piece.color,
      type: move.promotion ?? piece.type,
    };
  }

  return {
    pieces,
    castling,
    displayFen: queue.length > 0 ? boardMapToFen(pieces, fen) : fen,
  };
}

function collectRays(
  file: number,
  rank: number,
  directions: readonly (readonly [number, number])[],
): Square[] {
  const targets: Square[] = [];
  for (const [df, dr] of directions) {
    let f = file + df;
    let r = rank + dr;
    while (f >= 0 && f <= 7 && r >= 1 && r <= 8) {
      const sq = coordsToSquare(f, r);
      if (sq) targets.push(sq);
      f += df;
      r += dr;
    }
  }
  return targets;
}

const ORTHOGONAL = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

const DIAGONAL = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

const KNIGHT_DELTAS = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
] as const;

export function getPremoveDestinations(
  pieces: BoardPieceMap,
  from: Square,
  playerColor: 'w' | 'b',
  castling: string,
): Square[] {
  const piece = pieces[from];
  if (!piece || piece.color !== playerColor) return [];
  const [file, rank] = squareToCoords(from);
  const targets: Square[] = [];
  const push = (f: number, r: number) => {
    const sq = coordsToSquare(f, r);
    if (sq) targets.push(sq);
  };

  switch (piece.type) {
    case 'p': {
      const dir = playerColor === 'w' ? 1 : -1;
      const startRank = playerColor === 'w' ? 2 : 7;
      push(file, rank + dir);
      if (rank === startRank) push(file, rank + 2 * dir);
      push(file - 1, rank + dir);
      push(file + 1, rank + dir);
      return targets;
    }
    case 'n': {
      for (const [df, dr] of KNIGHT_DELTAS) push(file + df, rank + dr);
      return targets;
    }
    case 'b':
      return collectRays(file, rank, DIAGONAL);
    case 'r':
      return collectRays(file, rank, ORTHOGONAL);
    case 'q':
      return collectRays(file, rank, [...ORTHOGONAL, ...DIAGONAL]);
    case 'k': {
      for (const [df, dr] of [...ORTHOGONAL, ...DIAGONAL]) {
        push(file + df, rank + dr);
      }
      if (playerColor === 'w' && from === 'e1') {
        if (castling.includes('K')) targets.push('g1');
        if (castling.includes('Q')) targets.push('c1');
      } else if (playerColor === 'b' && from === 'e8') {
        if (castling.includes('k')) targets.push('g8');
        if (castling.includes('q')) targets.push('c8');
      }
      return targets;
    }
  }
}

export function isPremovePromotion(
  pieces: BoardPieceMap,
  from: Square,
  to: Square,
  playerColor: 'w' | 'b',
): boolean {
  const piece = pieces[from];
  if (!piece || piece.color !== playerColor || piece.type !== 'p') return false;
  return (
    (playerColor === 'w' && to[1] === '8') ||
    (playerColor === 'b' && to[1] === '1')
  );
}

export function resolveLegalPremoveUci(
  chess: Chess,
  premove: QueuedPremove,
): string | null {
  const legal = chess.moves({ square: premove.from, verbose: true });
  const match = legal.find(
    (candidate) =>
      candidate.to === premove.to &&
      (premove.promotion
        ? candidate.promotion === premove.promotion
        : !candidate.promotion),
  );
  if (!match) return null;
  return match.from + match.to + (match.promotion ?? '');
}
