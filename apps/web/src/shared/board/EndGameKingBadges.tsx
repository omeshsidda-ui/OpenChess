import type { CSSProperties } from 'react';
import { Clock, Crown, Flag } from 'lucide-react';
import { parseFenPlacement } from './premove';

function findKingSquare(fen: string, color: 'w' | 'b'): string | null {
  try {
    const { pieces } = parseFenPlacement(fen);
    for (const [sq, piece] of Object.entries(pieces)) {
      if (piece?.color === color && piece.type === 'k') return sq;
    }
  } catch {
    return null;
  }
  return null;
}

function squareBadgePosition(square: string, flipped: boolean): CSSProperties {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]);
  const col = flipped ? 7 - file : file;
  const row = flipped ? rank - 1 : 8 - rank;
  return {
    left: `${(col + 1) * 12.5}%`,
    top: `${row * 12.5}%`,
  };
}

export function EndGameKingBadges({
  fen,
  flipped,
  winner,
  reason,
  className,
}: {
  fen: string;
  flipped: boolean;
  winner: 'w' | 'b' | null;
  reason: string;
  className?: string;
}) {
  if (reason === 'aborted' || reason === 'noStart') return null;
  const whiteKingSq = findKingSquare(fen, 'w');
  const blackKingSq = findKingSquare(fen, 'b');
  const isMate = reason === 'mate' || reason === 'checkmate';
  const isTimeout = reason === 'outoftime' || reason === 'timeout';

  return (
    <div
      className={className ? `end-king-badges ${className}` : 'end-king-badges'}
      aria-hidden="true"
    >
      {(['w', 'b'] as const).map((side) => {
        const sq = side === 'w' ? whiteKingSq : blackKingSq;
        if (!sq) return null;
        const kind =
          winner === null ? 'draw' : winner === side ? 'winner' : 'loser';
        const loserSymbol = isMate ? (
          '#'
        ) : isTimeout ? (
          <Clock size={12} strokeWidth={2.6} />
        ) : (
          <Flag size={11} strokeWidth={2.6} fill="currentColor" />
        );
        return (
          <span
            key={side}
            className={`end-king-badge is-${kind}`}
            data-edge={(flipped ? sq[0] === 'a' : sq[0] === 'h') || undefined}
            style={squareBadgePosition(sq, flipped)}
          >
            {kind === 'winner' ? (
              <Crown size={12} strokeWidth={2.6} fill="currentColor" />
            ) : kind === 'loser' ? (
              loserSymbol
            ) : (
              '½'
            )}
          </span>
        );
      })}
    </div>
  );
}
