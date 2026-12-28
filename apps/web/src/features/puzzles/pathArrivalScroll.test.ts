import { describe, expect, it } from 'vitest';
import {
  computeArrivalStart,
  easeOutCubic,
  shouldRunArrivalGlide,
} from './pathArrivalScroll';

describe('pathArrivalScroll', () => {
  it('eases monotonically from 0 to 1 and clamps out-of-range inputs', () => {
    expect(easeOutCubic(-0.2)).toBe(0);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875, 5);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(1.5)).toBe(1);
    expect(easeOutCubic(0.25)).toBeLessThan(easeOutCubic(0.5));
    expect(easeOutCubic(0.5)).toBeLessThan(easeOutCubic(0.75));
  });

  it('caps the arrival offset and never returns negative scroll positions', () => {
    expect(computeArrivalStart(0)).toBe(0);
    expect(computeArrivalStart(-20)).toBe(0);
    expect(computeArrivalStart(120)).toBe(0);
    expect(computeArrivalStart(180)).toBe(0);
    expect(computeArrivalStart(640)).toBe(460);
    expect(computeArrivalStart(640, 120)).toBe(520);
  });

  it('glides on first visit or when resting near target, preserving manual scrolls', () => {
    expect(
      shouldRunArrivalGlide({
        hasVisited: false,
        savedScrollTop: 0,
        targetScrollTop: 0,
      }),
    ).toBe(false);

    expect(
      shouldRunArrivalGlide({
        hasVisited: false,
        savedScrollTop: 0,
        targetScrollTop: 520,
      }),
    ).toBe(true);

    expect(
      shouldRunArrivalGlide({
        hasVisited: true,
        savedScrollTop: 495,
        targetScrollTop: 520,
      }),
    ).toBe(true);

    expect(
      shouldRunArrivalGlide({
        hasVisited: true,
        savedScrollTop: 120,
        targetScrollTop: 520,
      }),
    ).toBe(false);
  });
});
