import { useEffect, useRef } from 'react';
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
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (promotion) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [promotion]);

  if (!promotion) return null;
  return (
    <dialog
      ref={dialogRef}
      className="promotion-overlay"
      aria-label="Choose promotion piece"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="promotion-box">
        <strong>Promote pawn</strong>
        <div>
          {PROMO_PIECES.map(([piece, name]) => (
            <button
              type="button"
              key={piece}
              aria-label={`Promote to ${name}`}
              onClick={() => onChoose(piece)}
            >
              <Piece type={piece} color={turnColor} />
            </button>
          ))}
        </div>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </dialog>
  );
}
