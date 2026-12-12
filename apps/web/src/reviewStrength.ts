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
  try {
    localStorage.setItem(
      REVIEW_STRENGTH_KEY,
      normalizeReviewStrength(strength),
    );
  } catch {
    sessionOverride = normalizeReviewStrength(strength);
    return;
  }
  sessionOverride = undefined;
}

// Per-position soft limits. Capture the setting once for the entire review.
export const reviewBudgets = {
  quick: { sweep: 105, refine: 280 },
  deep: { sweep: 250, refine: 750 },
  maximum: { sweep: 600, refine: 1800 },
} as const;
