import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  REVIEW_STRENGTH_KEY,
  normalizeReviewStrength,
  readReviewStrength,
  reviewBudgets,
  writeReviewStrength,
  type ReviewStrength,
} from './reviewStrength';

function createFakeStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    store,
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
  };
}

describe('reviewStrength', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('normalizes valid strengths and falls back to quick', () => {
    expect(normalizeReviewStrength('quick')).toBe('quick');
    expect(normalizeReviewStrength('deep')).toBe('deep');
    expect(normalizeReviewStrength('maximum')).toBe('maximum');
    expect(normalizeReviewStrength(null)).toBe('quick');
    expect(normalizeReviewStrength(undefined)).toBe('quick');
    expect(normalizeReviewStrength('')).toBe('quick');
    expect(normalizeReviewStrength('invalid')).toBe('quick');
    expect(normalizeReviewStrength('DEEP')).toBe('quick');
  });

  it('reads and writes review strength using storage', () => {
    const storage = createFakeStorage();
    vi.stubGlobal('localStorage', storage);

    expect(readReviewStrength()).toBe('quick');

    writeReviewStrength('deep');
    expect(storage.setItem).toHaveBeenCalledWith(REVIEW_STRENGTH_KEY, 'deep');
    expect(readReviewStrength()).toBe('deep');

    writeReviewStrength('maximum');
    expect(storage.store.get(REVIEW_STRENGTH_KEY)).toBe('maximum');
    expect(readReviewStrength()).toBe('maximum');

    storage.store.set(REVIEW_STRENGTH_KEY, 'unknown');
    expect(readReviewStrength()).toBe('quick');

    writeReviewStrength('unknown' as ReviewStrength);
    expect(storage.store.get(REVIEW_STRENGTH_KEY)).toBe('quick');
  });

  it('handles storage read and write errors gracefully', () => {
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(() => {
        throw new Error('storage read blocked');
      }),
      setItem: vi.fn(() => {
        throw new Error('storage quota exceeded');
      }),
    });

    expect(readReviewStrength()).toBe('quick');
    expect(() => writeReviewStrength('deep')).not.toThrow();
    expect(readReviewStrength()).toBe('deep');
    vi.stubGlobal('localStorage', createFakeStorage());
    writeReviewStrength('quick');
  });

  it('defines increasing budgets within a 13 second 40-move search target', () => {
    // At most 81 positions and ten refinement roots, before book skips.
    for (const { sweep, refine } of Object.values(reviewBudgets))
      expect(81 * sweep + 10 * refine).toBeLessThan(13000);
    expect(reviewBudgets.quick.sweep).toBeLessThan(reviewBudgets.deep.sweep);
    expect(reviewBudgets.deep.sweep).toBeLessThan(reviewBudgets.maximum.sweep);
    expect(reviewBudgets.quick.refine).toBeLessThan(reviewBudgets.deep.refine);
    expect(reviewBudgets.deep.refine).toBeLessThan(
      reviewBudgets.maximum.refine,
    );
  });
});
