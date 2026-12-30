import { describe, expect, it } from 'vitest';
import { createLowTimeGuard } from './playGameShared';

describe('createLowTimeGuard', () => {
  it('fires once when crossing downward past the threshold and re-arms after increment', () => {
    const guard = createLowTimeGuard(10_000, 10_500);
    guard.arm('w', 30_000);

    expect(guard.check('w', 12_000)).toBe(false);
    expect(guard.check('w', 10_001)).toBe(false);
    expect(guard.check('w', 10_000)).toBe(true);
    // Subsequent ticks below 10s stay quiet
    expect(guard.check('w', 9_500)).toBe(false);
    expect(guard.check('w', 10_200)).toBe(false);
    // Increment pushes clock past rearmMs -> re-arms for next crossing
    expect(guard.check('w', 11_000)).toBe(false);
    expect(guard.check('w', 9_900)).toBe(true);
  });

  it('tracks sides independently and ignores 0ms timeout or already-low starts', () => {
    const guard = createLowTimeGuard(10_000, 10_500);
    guard.arm('w', 8_000);
    guard.arm('b', 15_000);

    expect(guard.check('w', 7_500)).toBe(false);
    expect(guard.check('b', 9_900)).toBe(true);
    expect(guard.check('b', 0)).toBe(false);

    guard.reset();
    expect(guard.check('b', 9_000)).toBe(false);
  });
});
