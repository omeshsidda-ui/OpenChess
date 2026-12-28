import { useEffect, type RefObject } from 'react';

export interface TopPullElement {
  readonly scrollTop: number;
  addEventListener: (
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: AddEventListenerOptions | boolean,
  ) => void;
  removeEventListener: (
    type: string,
    listener: EventListenerOrEventListenerObject,
  ) => void;
}

const AXIS_LOCK_THRESHOLD_PX = 6;

/**
 * Attach iOS Safari / WebKit top rubber-band pull-down guard to a scroll
 * viewport when already at scrollTop === 0, without blocking nested dialogs,
 * horizontal carousel swipes, downward scrolling, or form controls.
 */
export function attachPreventTopPull(el: TopPullElement): () => void {
  let startX = 0;
  let startY = 0;
  let tracking = false;
  let axis: 'x' | 'y' | null = null;

  const onTouchStart = (rawEvent: Event) => {
    const event = rawEvent as TouchEvent;
    if (event.touches.length !== 1) {
      tracking = false;
      axis = null;
      return;
    }
    const target = event.target as HTMLElement | null;
    if (
      typeof target?.closest === 'function' &&
      target.closest('dialog, input, textarea, select')
    ) {
      tracking = false;
      axis = null;
      return;
    }
    const touch = event.touches[0];
    startX = touch.clientX;
    startY = touch.clientY;
    tracking = true;
    axis = null;
  };

  const onTouchMove = (rawEvent: Event) => {
    const event = rawEvent as TouchEvent;
    if (!tracking || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (axis === null && Math.hypot(dx, dy) >= AXIS_LOCK_THRESHOLD_PX) {
      axis = absX >= absY ? 'x' : 'y';
    }
    if (axis === 'x') return;

    // Only block vertical downward pull when already pinned at the very top.
    const isDownwardPull =
      dy > 0 && (axis === 'y' || (dy > 4 && dy > absX * 1.4));
    if (el.scrollTop <= 0 && isDownwardPull) {
      if (event.cancelable) event.preventDefault();
    }
  };

  const onTouchEnd = () => {
    tracking = false;
    axis = null;
  };

  el.addEventListener('touchstart', onTouchStart, { passive: true });
  el.addEventListener('touchmove', onTouchMove, { passive: false });
  el.addEventListener('touchend', onTouchEnd, { passive: true });
  el.addEventListener('touchcancel', onTouchEnd, { passive: true });

  return () => {
    el.removeEventListener('touchstart', onTouchStart);
    el.removeEventListener('touchmove', onTouchMove);
    el.removeEventListener('touchend', onTouchEnd);
    el.removeEventListener('touchcancel', onTouchEnd);
  };
}

/**
 * Prevent iOS Safari / WebKit top rubber-band pull-down when a mobile scroll
 * viewport is already at scrollTop === 0, without blocking nested dialogs,
 * horizontal carousel swipes, downward scrolling, or form controls.
 */
export function usePreventTopPull(
  ref: RefObject<HTMLElement | null>,
  enabled = true,
): void {
  useEffect(() => {
    if (!enabled) return;
    const el = ref.current;
    if (!el) return;
    return attachPreventTopPull(el);
  }, [ref, enabled]);
}
