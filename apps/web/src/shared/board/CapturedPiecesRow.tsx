import { Piece } from './Piece';
import type { CapturedGroup, CapturedPieceType } from './capturedPieces';

const PIECE_NAMES: Record<CapturedPieceType, [string, string]> = {
  p: ['pawn', 'pawns'],
  n: ['knight', 'knights'],
  b: ['bishop', 'bishops'],
  r: ['rook', 'rooks'],
  q: ['queen', 'queens'],
};

function formatCapturedLabel(
  groups: readonly CapturedGroup[],
  advantage: number,
): string {
  const parts = groups.map((group) => {
    const [singular, plural] = PIECE_NAMES[group.type];
    return `${group.count} ${group.count === 1 ? singular : plural}`;
  });
  const base = parts.length > 0 ? `Captured ${parts.join(', ')}` : '';
  if (advantage > 0) {
    return base
      ? `${base}, plus ${advantage}`
      : `Material advantage plus ${advantage}`;
  }
  return base;
}

export function CapturedPiecesRow({
  groups,
  advantage,
  pieceColor,
  className,
}: {
  groups: readonly CapturedGroup[];
  advantage: number;
  pieceColor: 'w' | 'b';
  className?: string;
}) {
  const hasContent = groups.length > 0 || advantage > 0;
  return (
    <div
      className={className ? `captured-row ${className}` : 'captured-row'}
      aria-label={
        hasContent ? formatCapturedLabel(groups, advantage) : undefined
      }
      aria-hidden={hasContent ? undefined : true}
      data-piece-color={pieceColor}
    >
      {groups.map((group) => (
        <span className="captured-group" key={group.type} aria-hidden="true">
          {Array.from({ length: group.count }, (_, idx) => (
            <Piece key={idx} color={pieceColor} type={group.type} />
          ))}
        </span>
      ))}
      {advantage > 0 && (
        <span className="captured-adv" aria-hidden="true">
          +{advantage}
        </span>
      )}
    </div>
  );
}
