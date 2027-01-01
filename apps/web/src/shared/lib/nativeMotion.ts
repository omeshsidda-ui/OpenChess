import { useSyncExternalStore } from 'react';
import { readStorageItem, writeStorageItem } from './safeStorage';

export type HapticKind =
  'light' | 'move' | 'medium' | 'warning' | 'success' | 'error' | 'celebrate';

export type HapticRequestResult =
  'disabled' | 'reduced-motion' | 'unavailable' | 'rejected' | 'requested';

const HAPTIC_PATTERNS: Record<HapticKind, number | number[]> = {
  light: 7,
  move: 9,
  medium: 16,
  warning: [12, 36, 16],
  success: [10, 38, 14],
  error: [20, 42, 20],
  celebrate: [12, 36, 14, 36, 22],
};

const HAPTICS_STORAGE_KEY = 'openchess-haptics';
const HAPTICS_EVENT = 'openchess-haptics-change';

function prefersOsReducedMotion(): boolean {
  return (
    typeof window === 'undefined' ||
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

/** Returns true when OS reduced motion OR the in-app Move animation toggle disables motion. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return (
    document.documentElement.dataset.motion === 'off' ||
    prefersOsReducedMotion()
  );
}

/** Returns true unless the user explicitly disabled haptic feedback. */
export function isHapticsEnabled(): boolean {
  return readStorageItem(HAPTICS_STORAGE_KEY) !== 'off';
}

export function setHapticsEnabled(enabled: boolean): void {
  writeStorageItem(HAPTICS_STORAGE_KEY, enabled ? 'on' : 'off');
  if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent(HAPTICS_EVENT));
  }
}

function subscribeHaptics(listener: () => void) {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === HAPTICS_STORAGE_KEY) listener();
  };
  window.addEventListener(HAPTICS_EVENT, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(HAPTICS_EVENT, listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function useHapticsPreference() {
  const enabled = useSyncExternalStore(
    subscribeHaptics,
    isHapticsEnabled,
    () => true,
  );
  const toggle = () => {
    const next = !enabled;
    setHapticsEnabled(next);
    return next ? triggerHaptic('light') : 'disabled';
  };
  return { enabled, toggle, setEnabled: setHapticsEnabled };
}

/** Maps a canonical SAN move + optional game outcome to a semantic haptic pattern. */
export function hapticForMove(
  san: string,
  outcome?: 'win' | 'lose' | 'draw' | null,
): HapticKind {
  if (outcome === 'win') return 'celebrate';
  if (outcome === 'lose' || outcome === 'draw') return 'medium';
  if (san.endsWith('#')) return 'celebrate';
  if (san.endsWith('+')) return 'warning';
  if (san.includes('=')) return 'success';
  if (san.includes('x') || san.startsWith('O-O')) return 'medium';
  return 'move';
}

/** Requests vibration without confirming that the device actually vibrated. */
export function triggerHaptic(kind: HapticKind): HapticRequestResult {
  if (!isHapticsEnabled()) return 'disabled';
  if (prefersOsReducedMotion()) return 'reduced-motion';
  try {
    if (
      typeof navigator === 'undefined' ||
      typeof navigator.vibrate !== 'function'
    ) {
      return 'unavailable';
    }
    return navigator.vibrate(HAPTIC_PATTERNS[kind]) ? 'requested' : 'rejected';
  } catch {
    return 'rejected';
  }
}
