import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  hapticForMove,
  isHapticsEnabled,
  prefersReducedMotion,
  setHapticsEnabled,
  triggerHaptic,
} from './nativeMotion';

describe('nativeMotion', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubDom({
    reduced = false,
    motion = '',
    vibrate,
    storage = new Map<string, string>(),
  }: {
    reduced?: boolean;
    motion?: string;
    vibrate?: unknown;
    storage?: Map<string, string>;
  }) {
    const dataset: Record<string, string | undefined> = motion
      ? { motion }
      : {};
    vi.stubGlobal('window', {
      matchMedia: vi.fn().mockReturnValue({ matches: reduced }),
      dispatchEvent: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal('document', {
      documentElement: { dataset },
    });
    vi.stubGlobal('navigator', { vibrate });
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => {
        storage.set(k, v);
      },
      removeItem: (k: string) => {
        storage.delete(k);
      },
    });
  }

  it('respects both data-motion="off" and prefers-reduced-motion', () => {
    stubDom({ reduced: false });
    expect(prefersReducedMotion()).toBe(false);

    stubDom({ reduced: false, motion: 'off' });
    expect(prefersReducedMotion()).toBe(true);

    stubDom({ reduced: true });
    expect(prefersReducedMotion()).toBe(true);
  });

  it('requests semantic patterns while haptics are enabled', () => {
    const vibrate = vi.fn().mockReturnValue(true);
    const storage = new Map<string, string>();
    stubDom({ vibrate, storage });

    expect(isHapticsEnabled()).toBe(true);
    triggerHaptic('light');
    expect(vibrate).toHaveBeenCalledWith(7);

    triggerHaptic('celebrate');
    expect(vibrate).toHaveBeenLastCalledWith([12, 36, 14, 36, 22]);

    setHapticsEnabled(false);
    expect(isHapticsEnabled()).toBe(false);
    expect(triggerHaptic('success')).toBe('disabled');
    expect(vibrate).toHaveBeenCalledTimes(2);
  });

  it('requests haptics with Move animation off even if the browser declines', () => {
    const vibrate = vi.fn().mockReturnValue(false);
    stubDom({ motion: 'off', vibrate });

    expect(prefersReducedMotion()).toBe(true);
    const result = triggerHaptic('light');
    expect(vibrate).toHaveBeenCalledExactlyOnceWith(7);
    expect(result).toBe('rejected');
  });

  it('skips haptics when the OS requests reduced motion', () => {
    const vibrate = vi.fn();
    stubDom({ reduced: true, vibrate });

    expect(triggerHaptic('move')).toBe('reduced-motion');
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('maps chess moves and outcomes to appropriate haptic patterns', () => {
    expect(hapticForMove('e4')).toBe('move');
    expect(hapticForMove('exd5')).toBe('medium');
    expect(hapticForMove('O-O')).toBe('medium');
    expect(hapticForMove('Qh5+')).toBe('warning');
    expect(hapticForMove('e8=Q')).toBe('success');
    expect(hapticForMove('Qh4#')).toBe('celebrate');
    expect(hapticForMove('e4', 'win')).toBe('celebrate');
    expect(hapticForMove('e4', 'lose')).toBe('medium');
  });

  it('reports an unavailable Vibration API', () => {
    stubDom({});
    expect(triggerHaptic('medium')).toBe('unavailable');
  });

  it('handles a thrown vibration request', () => {
    const vibrate = vi.fn(() => {
      throw new Error('Vibration blocked');
    });
    stubDom({ vibrate });
    expect(triggerHaptic('move')).toBe('rejected');
    expect(vibrate).toHaveBeenCalledExactlyOnceWith(9);
  });
});
