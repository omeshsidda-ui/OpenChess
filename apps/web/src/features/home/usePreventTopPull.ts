import { useEffect, type RefObject } from 'react';

/**
 * Prevent iOS Safari / WebKit top rubber-band pull-down when a mobile scroll
 * viewport is already at scrollTop === 0, without blocking horizontal carousel
 * swipes, downward scrolling, or form controls.
 */
export function usePreventTopPull(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let startX = 0;
    let startY = 0;
    let tracking = false;

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        tracking = false;
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select')) {
        tracking = false;
        return;
      }
      const touch = event.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      tracking = true;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!tracking || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      // Only block vertical downward pull when already pinned at the very top.
      if (el.scrollTop <= 0 && dy > 0 && Math.abs(dy) > Math.abs(dx)) {
        if (event.cancelable) event.preventDefault();
      }
    };

    const onTouchEnd = () => {
      tracking = false;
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
  }, [ref]);
}
