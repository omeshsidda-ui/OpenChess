export const PATH_ARRIVAL_OFFSET_PX = 180;
export const PATH_ARRIVAL_DURATION_MS = 450;

export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - (1 - clamped) ** 3;
}

/**
 * Computes the starting scrollTop for the soft downward arrival glide.
 * Caps start distance so long paths never cause dizzying or slow scrolling.
 */
export function computeArrivalStart(
  target: number,
  offsetPx = PATH_ARRIVAL_OFFSET_PX,
): number {
  if (target <= 0) return 0;
  return Math.max(0, target - offsetPx);
}

/**
 * Determines whether a mobile Puzzle Path activation should run the arrival glide:
 * true on first visit, or when returning near the active level tile.
 * Preserves the player's manual scroll spot if they had scrolled far away.
 */
export function shouldRunArrivalGlide(options: {
  hasVisited: boolean;
  savedScrollTop: number;
  targetScrollTop: number;
  manualThresholdPx?: number;
}): boolean {
  if (options.targetScrollTop <= 8) return false;
  if (!options.hasVisited) return true;
  const threshold = options.manualThresholdPx ?? 48;
  return (
    Math.abs(options.savedScrollTop - options.targetScrollTop) <= threshold
  );
}

export interface AnimateScrollOptions {
  onFrame?: () => void;
  onComplete?: () => void;
  onCancel?: () => void;
}

/**
 * Smoothly animates `scroller.scrollTop` from `from` to `to` with easeOutCubic easing.
 * Immediately cancels on user touch, pointer, or wheel input so gestures always win.
 */
export function animateScrollTop(
  scroller: HTMLElement,
  from: number,
  to: number,
  durationMs = PATH_ARRIVAL_DURATION_MS,
  options: AnimateScrollOptions = {},
): () => void {
  let rafId = 0;
  let stopped = false;

  const cleanup = () => {
    delete scroller.dataset.gliding;
    scroller.removeEventListener('touchstart', handleUserInterrupt);
    scroller.removeEventListener('pointerdown', handleUserInterrupt);
    scroller.removeEventListener('wheel', handleUserInterrupt);
  };

  const cancel = () => {
    if (stopped) return;
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
    cleanup();
    options.onCancel?.();
  };

  function handleUserInterrupt() {
    cancel();
  }

  scroller.scrollTop = from;
  scroller.dataset.gliding = 'true';
  scroller.addEventListener('touchstart', handleUserInterrupt, {
    passive: true,
    once: true,
  });
  scroller.addEventListener('pointerdown', handleUserInterrupt, {
    passive: true,
    once: true,
  });
  scroller.addEventListener('wheel', handleUserInterrupt, {
    passive: true,
    once: true,
  });

  const startTime = performance.now();
  const distance = to - from;

  const step = (now: number) => {
    if (stopped) return;
    const elapsed = now - startTime;
    const progress = durationMs <= 0 ? 1 : Math.min(1, elapsed / durationMs);
    scroller.scrollTop = from + distance * easeOutCubic(progress);
    options.onFrame?.();

    if (progress >= 1) {
      stopped = true;
      scroller.scrollTop = to;
      cleanup();
      options.onComplete?.();
      return;
    }
    rafId = requestAnimationFrame(step);
  };

  rafId = requestAnimationFrame(step);
  return cancel;
}
