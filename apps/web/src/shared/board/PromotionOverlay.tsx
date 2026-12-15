import { Piece } from './Piece';

const PROMO_PIECES = [
  ['q', 'queen'],
  ['r', 'rook'],
  ['b', 'bishop'],
  ['n', 'knight'],
] as const;

export function PromotionOverlay({
  promotion,
  turnColor,
  onChoose,
  onCancel,
}: {
  promotion: { from: string; to: string } | null;
  turnColor: 'w' | 'b';
  onChoose: (piece: string) => void;
  onCancel: () => void;
}) {
  if (!promotion) return null;
  return (
    <div
      className="promotion-overlay"
      role="dialog"
      aria-label="Choose promotion piece"
    >
      <div className="promotion-box">
        <strong>Promote pawn</strong>
        <div>
          {PROMO_PIECES.map(([piece, name]) => (
            <button
              key={piece}
              aria-label={`Promote to ${name}`}
              onClick={() => onChoose(piece)}
            >
              <Piece type={piece} color={turnColor} />
            </button>
          ))}
        </div>
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
