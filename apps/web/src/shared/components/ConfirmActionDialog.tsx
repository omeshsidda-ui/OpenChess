import { useRef } from 'react';
import { useDialogMotion } from './useDialogMotion';
import './app-settings.css';

export function ConfirmActionDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { requestClose } = useDialogMotion(dialogRef, open, onCancel, 160);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className="oc-confirm-dialog"
      aria-labelledby="oc-confirm-title"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <h2 id="oc-confirm-title">{title}</h2>
      <p>{message}</p>
      <div className="oc-confirm-actions">
        <button
          type="button"
          className="oc-confirm-cancel"
          onClick={() => requestClose()}
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`oc-confirm-ok${danger ? ' is-danger' : ''}`}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
