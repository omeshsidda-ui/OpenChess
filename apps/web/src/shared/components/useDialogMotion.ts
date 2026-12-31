import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { prefersReducedMotion, triggerHaptic } from '@/shared/lib/nativeMotion';

const SHEET_SELECTOR =
  '.mobile-sheet, .oc-settings-sheet, .mobile-online-time-sheet';
const HANDLE_SELECTOR = '.mobile-sheet-handle, .oc-settings-sheet-handle';
const HEADER_SELECTOR =
  '.mobile-sheet-header, .oc-settings-sheet-header, .play-options-sheet-header';
const INTERACTIVE_SELECTOR =
  'button, a, input, select, textarea, label, [role="button"], [role="switch"]';

const SNAP_BACK_MS = 220;

export interface DialogMotionOptions {
  /** Override automatic bottom-sheet vertical swipe-to-dismiss detection. */
  swipeToDismiss?: boolean;
}

/** Smooth upward rubber-band resistance (capped at -18 px) when pulling a sheet above its resting top. */
export function computeSheetRubberBand(dy: number): number {
  if (dy >= 0) return dy;
  return -18 * (1 - Math.exp(dy / 70));
}

/** Returns true when a downward sheet drag passes the distance or velocity dismiss threshold. */
export function shouldDismissSheetDrag(
  dy: number,
  velocityY: number,
  dialogHeight: number,
): boolean {
  if (dy <= 0) return false;
  const effectiveHeight = dialogHeight > 0 ? dialogHeight : 360;
  const distanceThreshold = Math.min(120, Math.max(80, effectiveHeight * 0.28));
  return dy >= distanceThreshold || (velocityY >= 0.48 && dy >= 36);
}

function clearDragAttributes(dialog: HTMLDialogElement) {
  delete dialog.dataset.dragging;
  delete dialog.dataset.snapping;
  delete dialog.dataset.dragClosing;
  dialog.style?.removeProperty('--sheet-drag-y');
}

/**
 * Adds a reliable exit-animation phase (`data-closing="true"`) and native vertical
 * pointer-drag swipe-to-dismiss to `<dialog>` bottom sheets/modals so open, drag,
 * snap-back, and close transitions run cleanly across iOS Safari and Chromium.
 */
export function useDialogMotion(
  dialogRef: React.RefObject<HTMLDialogElement | null>,
  open: boolean,
  onClose: () => void,
  durationMs = 220,
  options?: DialogMotionOptions,
) {
  const closingTimer = useRef<number | undefined>(undefined);
  const snapTimer = useRef<number | undefined>(undefined);
  const closingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const swipeOverride = options?.swipeToDismiss;

  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      closingRef.current = false;
      delete dialog.dataset.closing;
      clearDragAttributes(dialog);
      window.clearTimeout(closingTimer.current);
      window.clearTimeout(snapTimer.current);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      delete dialog.dataset.closing;
      clearDragAttributes(dialog);
      closingRef.current = false;
      window.clearTimeout(closingTimer.current);
      window.clearTimeout(snapTimer.current);
      dialog.close();
    }
  }, [dialogRef, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog || typeof dialog.addEventListener !== 'function') {
      return;
    }

    const isSheet =
      swipeOverride !== undefined
        ? swipeOverride
        : typeof dialog.matches === 'function' &&
          dialog.matches(SHEET_SELECTOR);
    if (!isSheet) return;

    let pointerId: number | null = null;
    let fromHandle = false;
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let lastY = 0;
    let lastTime = 0;
    let velocityY = 0;
    let currentDy = 0;

    const resetGesture = () => {
      if (pointerId !== null) {
        try {
          dialog.releasePointerCapture?.(pointerId);
        } catch {
          // Ignore if capture was already released.
        }
      }
      pointerId = null;
      fromHandle = false;
      dragging = false;
      velocityY = 0;
      currentDy = 0;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (closingRef.current || !dialog.open) return;
      if (event.isPrimary === false || event.button !== 0) return;
      const target = event.target as HTMLElement | null;
      if (!target || typeof target.closest !== 'function') return;

      const onHandle = Boolean(target.closest(HANDLE_SELECTOR));
      const onHeader =
        !onHandle &&
        Boolean(target.closest(HEADER_SELECTOR)) &&
        !target.closest(INTERACTIVE_SELECTOR);
      if (!onHandle && !onHeader) return;

      window.clearTimeout(snapTimer.current);
      delete dialog.dataset.snapping;

      pointerId = event.pointerId;
      fromHandle = onHandle;
      dragging = false;
      startX = event.clientX;
      startY = event.clientY;
      lastY = event.clientY;
      lastTime = event.timeStamp || Date.now();
      velocityY = 0;
      currentDy = 0;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (pointerId === null || event.pointerId !== pointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;

      if (!dragging) {
        if (fromHandle) {
          if (Math.abs(dy) < 2) return;
        } else {
          if (dy <= 8 || Math.abs(dy) <= Math.abs(dx) * 1.2) {
            if (Math.abs(dx) > 12 || dy < -8) {
              resetGesture();
            }
            return;
          }
        }
        dragging = true;
        dialog.dataset.dragging = 'true';
        try {
          dialog.setPointerCapture?.(event.pointerId);
        } catch {
          // Ignore synthetic/unsupported pointer capture.
        }
      }

      const now = event.timeStamp || Date.now();
      const dt = now - lastTime;
      if (dt > 0) {
        const instantVelocity = (event.clientY - lastY) / dt;
        velocityY = velocityY * 0.4 + instantVelocity * 0.6;
        lastY = event.clientY;
        lastTime = now;
      }

      currentDy = dy;
      const offsetY =
        dy < 0 ? (prefersReducedMotion() ? 0 : computeSheetRubberBand(dy)) : dy;
      dialog.style?.setProperty('--sheet-drag-y', `${offsetY.toFixed(1)}px`);
      event.preventDefault();
    };

    const onPointerUp = (event: PointerEvent) => {
      if (pointerId === null || event.pointerId !== pointerId) return;
      const wasDragging = dragging;
      const finalDy = currentDy;
      const finalVelocity = velocityY;
      resetGesture();

      if (!wasDragging) return;

      const dialogHeight = dialog.getBoundingClientRect?.().height ?? 360;
      if (shouldDismissSheetDrag(finalDy, finalVelocity, dialogHeight)) {
        triggerHaptic('light');
        if (prefersReducedMotion()) {
          clearDragAttributes(dialog);
          onCloseRef.current();
          return;
        }
        closingRef.current = true;
        // Force a layout read so the transition begins cleanly from the live drag offset.
        void dialog.offsetHeight;
        delete dialog.dataset.dragging;
        dialog.dataset.dragClosing = 'true';
        window.clearTimeout(closingTimer.current);
        closingTimer.current = window.setTimeout(() => {
          closingRef.current = false;
          clearDragAttributes(dialog);
          onCloseRef.current();
        }, durationMs);
        return;
      }

      delete dialog.dataset.dragging;
      if (prefersReducedMotion() || Math.abs(finalDy) < 1) {
        clearDragAttributes(dialog);
        return;
      }
      void dialog.offsetHeight;
      dialog.dataset.snapping = 'true';
      window.clearTimeout(snapTimer.current);
      snapTimer.current = window.setTimeout(() => {
        clearDragAttributes(dialog);
      }, SNAP_BACK_MS);
    };

    const onPointerCancel = (event: PointerEvent) => {
      if (pointerId === null || event.pointerId !== pointerId) return;
      resetGesture();
      clearDragAttributes(dialog);
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointermove', onPointerMove);
    dialog.addEventListener('pointerup', onPointerUp);
    dialog.addEventListener('pointercancel', onPointerCancel);

    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointermove', onPointerMove);
      dialog.removeEventListener('pointerup', onPointerUp);
      dialog.removeEventListener('pointercancel', onPointerCancel);
      resetGesture();
      clearDragAttributes(dialog);
    };
  }, [dialogRef, open, durationMs, swipeOverride]);

  useEffect(() => {
    return () => {
      window.clearTimeout(closingTimer.current);
      window.clearTimeout(snapTimer.current);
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
      clearDragAttributes(dialog);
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
