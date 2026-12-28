import { afterEach, describe, expect, it, vi } from 'vitest';
import { prefersReducedMotion, triggerHaptic } from './nativeMotion';

describe('nativeMotion', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubDom({
    reduced = false,
    motion = '',
    vibrate,
  }: {
    reduced?: boolean;
    motion?: string;
    vibrate?: unknown;
  }) {
    const dataset: Record<string, string | undefined> = motion
      ? { motion }
      : {};
    vi.stubGlobal('window', {
      matchMedia: vi.fn().mockReturnValue({ matches: reduced }),
    });
    vi.stubGlobal('document', {
      documentElement: { dataset },
    });
    vi.stubGlobal('navigator', { vibrate });
  }

  it('respects both data-motion="off" and prefers-reduced-motion', () => {
    stubDom({ reduced: false });
    expect(prefersReducedMotion()).toBe(false);

    stubDom({ reduced: false, motion: 'off' });
    expect(prefersReducedMotion()).toBe(true);

    stubDom({ reduced: true });
    expect(prefersReducedMotion()).toBe(true);
  });

  it('vibrates only when supported and motion is allowed', () => {
    const vibrate = vi.fn().mockReturnValue(true);
    stubDom({ vibrate });

    triggerHaptic('light');
    expect(vibrate).toHaveBeenCalledWith(8);

    stubDom({ motion: 'off', vibrate });
    triggerHaptic('success');
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it('is a safe no-op when navigator.vibrate is missing (iOS Safari)', () => {
    stubDom({ vibrate: undefined });
    expect(() => triggerHaptic('medium')).not.toThrow();
  });
});
