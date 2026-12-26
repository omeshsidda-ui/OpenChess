export type HapticKind = 'light' | 'medium' | 'success' | 'error';

const HAPTIC_PATTERNS: Record<HapticKind, number | number[]> = {
  light: 8,
  medium: 16,
  success: [10, 40, 14],
  error: [20, 45, 20],
};

/** Returns true when OS reduced motion OR the in-app Move animation toggle disables motion. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return (
    document.documentElement.dataset.motion === 'off' ||
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

/**
 * Progressive-enhancement haptic feedback.
 * Works on Android Chrome; safe no-op on iOS Safari (no Vibration API) and under reduced motion.
 */
export function triggerHaptic(kind: HapticKind): void {
  if (prefersReducedMotion()) return;
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.vibrate !== 'function'
  ) {
    return;
  }
  try {
    navigator.vibrate(HAPTIC_PATTERNS[kind]);
  } catch {
    // Ignore blocked vibration calls (e.g. before user activation).
  }
}
