export type ReviewStrength = 'quick' | 'deep' | 'maximum';

export const REVIEW_STRENGTH_KEY = 'openchess-review-strength';

export const REVIEW_STRENGTH_OPTIONS: readonly {
  value: ReviewStrength;
  label: string;
}[] = [
  { value: 'quick', label: 'Quick' },
  { value: 'deep', label: 'Deep' },
  { value: 'maximum', label: 'Maximum' },
];

/** Normalizes any stored or input value to a valid ReviewStrength, defaulting to Quick. */
export function normalizeReviewStrength(
  value: string | null | undefined,
): ReviewStrength {
  return value === 'deep' || value === 'maximum' ? value : 'quick';
}

let sessionOverride: ReviewStrength | undefined;
const strengthListeners = new Set<() => void>();

export function subscribeReviewStrength(listener: () => void): () => void {
  strengthListeners.add(listener);
  return () => strengthListeners.delete(listener);
}

/** Reads the persisted review strength from localStorage with graceful fallback to Quick. */
export function readReviewStrength(): ReviewStrength {
  if (sessionOverride) return sessionOverride;
  try {
    return normalizeReviewStrength(localStorage.getItem(REVIEW_STRENGTH_KEY));
  } catch {
    return 'quick';
  }
}

/** Persists the selected review strength to localStorage. */
export function writeReviewStrength(strength: ReviewStrength): void {
  const normalized = normalizeReviewStrength(strength);
  try {
    localStorage.setItem(REVIEW_STRENGTH_KEY, normalized);
    sessionOverride = undefined;
  } catch {
    sessionOverride = normalized;
  }
  for (const listener of strengthListeners) listener();
}

// Per-position soft limits. Capture the setting once for the entire review.
export const reviewBudgets = {
  quick: { sweep: 36, refine: 240, offer: 900, offerPool: 3000 },
  deep: { sweep: 60, refine: 400, offer: 1600, offerPool: 4800 },
  maximum: { sweep: 105, refine: 440, offer: 2000, offerPool: 6400 },
} as const;
