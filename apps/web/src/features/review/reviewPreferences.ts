import { useSyncExternalStore } from 'react';
import { readStorageItem, writeStorageItem } from '@/shared/lib/safeStorage';

export type ReviewSide = 'both' | 'w' | 'b';
export type EvalBarLocation = 'top' | 'off';
export type ArrowsMode = 'both' | 'best' | 'coach' | 'off';

export type ReviewPreferences = {
  reviewSide: ReviewSide;
  evalBarLocation: EvalBarLocation;
};

const SIDE_KEY = 'openchess-review-side';
const EVAL_BAR_KEY = 'openchess-eval-bar-location';

const DEFAULT_PREFS: ReviewPreferences = {
  reviewSide: 'both',
  evalBarLocation: 'top',
};

const listeners = new Set<() => void>();
let cached: ReviewPreferences | null = null;

function normalizeSide(value: string | null | undefined): ReviewSide {
  return value === 'w' || value === 'b' ? value : 'both';
}

function normalizeEvalBar(value: string | null | undefined): EvalBarLocation {
  return value === 'off' ? 'off' : 'top';
}

export function getReviewPreferences(): ReviewPreferences {
  if (!cached) {
    cached = {
      reviewSide: normalizeSide(readStorageItem(SIDE_KEY)),
      evalBarLocation: normalizeEvalBar(readStorageItem(EVAL_BAR_KEY)),
    };
  }
  return cached;
}

export function setReviewSide(side: ReviewSide): void {
  const normalized = normalizeSide(side);
  const current = getReviewPreferences();
  if (current.reviewSide === normalized) return;
  cached = { ...current, reviewSide: normalized };
  writeStorageItem(SIDE_KEY, normalized);
  for (const listener of listeners) listener();
}

export function setEvalBarLocation(location: EvalBarLocation): void {
  const normalized = normalizeEvalBar(location);
  const current = getReviewPreferences();
  if (current.evalBarLocation === normalized) return;
  cached = { ...current, evalBarLocation: normalized };
  writeStorageItem(EVAL_BAR_KEY, normalized);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useReviewPreferences() {
  const prefs = useSyncExternalStore(
    subscribe,
    getReviewPreferences,
    () => DEFAULT_PREFS,
  );
  return {
    prefs,
    setReviewSide,
    setEvalBarLocation,
  };
}

export function layersToArrowsMode(layers: {
  coach: boolean;
  best: boolean;
}): ArrowsMode {
  if (layers.coach && layers.best) return 'both';
  if (layers.best) return 'best';
  if (layers.coach) return 'coach';
  return 'off';
}

export function arrowsModeToLayers(mode: ArrowsMode): {
  coach: boolean;
  best: boolean;
} {
  switch (mode) {
    case 'both':
      return { coach: true, best: true };
    case 'best':
      return { coach: false, best: true };
    case 'coach':
      return { coach: true, best: false };
    case 'off':
      return { coach: false, best: false };
  }
}
