import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  resetMobilePrefetchForTests,
  scheduleIdleMobilePrefetch,
} from './mobilePrefetch';

describe('mobilePrefetch', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetMobilePrefetchForTests();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    resetMobilePrefetchForTests();
  });

  it('resets idleScheduled when cancelled before completion (StrictMode / early resize)', () => {
    const timers: Array<{ cb: () => void; ms: number }> = [];
    const setTimeoutSpy = vi.fn((cb: () => void, ms: number) => {
      timers.push({ cb, ms });
      return timers.length;
    });
    const clearTimeoutSpy = vi.fn();

    vi.stubGlobal('window', {
      setTimeout: setTimeoutSpy,
      clearTimeout: clearTimeoutSpy,
    });
    vi.stubGlobal('navigator', {});

    const cancelFirst = scheduleIdleMobilePrefetch();
    expect(setTimeoutSpy).toHaveBeenCalledTimes(1);
    expect(timers[0].ms).toBe(2500);

    // Cancel before the 2500ms timer fires (e.g. StrictMode double-effect or early resize)
    cancelFirst();
    expect(clearTimeoutSpy).toHaveBeenCalledWith(1);

    // Subsequent mount must be able to schedule idle prefetch again
    const cancelSecond = scheduleIdleMobilePrefetch();
    expect(setTimeoutSpy).toHaveBeenCalledTimes(2);
    expect(timers[1].ms).toBe(2500);
    cancelSecond();
  });

  it('skips idle prefetch when saveData is enabled or connection is 2g/slow-2g', () => {
    const setTimeoutSpy = vi.fn();
    vi.stubGlobal('window', {
      setTimeout: setTimeoutSpy,
      clearTimeout: vi.fn(),
    });

    vi.stubGlobal('navigator', { connection: { saveData: true } });
    scheduleIdleMobilePrefetch();
    expect(setTimeoutSpy).not.toHaveBeenCalled();

    vi.stubGlobal('navigator', { connection: { effectiveType: '2g' } });
    scheduleIdleMobilePrefetch();
    expect(setTimeoutSpy).not.toHaveBeenCalled();

    vi.stubGlobal('navigator', { connection: { effectiveType: 'slow-2g' } });
    scheduleIdleMobilePrefetch();
    expect(setTimeoutSpy).not.toHaveBeenCalled();

    vi.stubGlobal('navigator', { connection: { effectiveType: '4g' } });
    const cancel = scheduleIdleMobilePrefetch();
    expect(setTimeoutSpy).toHaveBeenCalledTimes(1);
    cancel();
  });
});
