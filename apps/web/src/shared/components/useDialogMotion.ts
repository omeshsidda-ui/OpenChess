import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/shared/lib/nativeMotion';

/**
 * Adds a reliable exit-animation phase (`data-closing="true"`) to native `<dialog>`
 * sheets/modals before invoking `onClose()` so closing transitions run cleanly across
 * both iOS Safari and Chromium without depending solely on `@starting-style`.
 */
export function useDialogMotion(
  dialogRef: React.RefObject<HTMLDialogElement | null>,
  open: boolean,
  onClose: () => void,
  durationMs = 220,
) {
  const closingTimer = useRef<number | undefined>(undefined);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      closingRef.current = false;
      delete dialog.dataset.closing;
      window.clearTimeout(closingTimer.current);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      delete dialog.dataset.closing;
      closingRef.current = false;
      window.clearTimeout(closingTimer.current);
      dialog.close();
    }
  }, [dialogRef, open]);

  useEffect(() => {
    return () => {
      window.clearTimeout(closingTimer.current);
    };
  }, []);

  const requestClose = useCallback(
    (afterClose?: () => void) => {
      const finish = afterClose ?? onCloseRef.current;
      const dialog = dialogRef.current;
      if (!dialog || !dialog.open || prefersReducedMotion()) {
        finish();
        return;
      }
      if (closingRef.current) return;
      closingRef.current = true;
      dialog.dataset.closing = 'true';
      window.clearTimeout(closingTimer.current);
      closingTimer.current = window.setTimeout(() => {
        closingRef.current = false;
        delete dialog.dataset.closing;
        finish();
      }, durationMs);
    },
    [dialogRef, durationMs],
  );

  return { requestClose };
}
