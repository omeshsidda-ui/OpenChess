import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  readStorageItem,
  removeStorageItem,
  writeStorageItem,
} from './safeStorage';

describe('safeStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads, writes, and removes items when localStorage is available', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    });

    expect(readStorageItem('missing')).toBeNull();
    writeStorageItem('theme', 'dark');
    expect(readStorageItem('theme')).toBe('dark');
    removeStorageItem('theme');
    expect(readStorageItem('theme')).toBeNull();
  });

  it('returns null and does not throw when localStorage is unavailable', () => {
    vi.stubGlobal('localStorage', undefined);

    expect(readStorageItem('theme')).toBeNull();
    expect(() => writeStorageItem('theme', 'dark')).not.toThrow();
    expect(() => removeStorageItem('theme')).not.toThrow();
  });

  it('handles private-browsing SecurityError on getItem, setItem, and removeItem', () => {
    const securityError = Object.assign(new Error('Access is denied'), {
      name: 'SecurityError',
    });
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(() => {
        throw securityError;
      }),
      setItem: vi.fn(() => {
        throw securityError;
      }),
      removeItem: vi.fn(() => {
        throw securityError;
      }),
    });

    expect(readStorageItem('key')).toBeNull();
    expect(() => writeStorageItem('key', 'val')).not.toThrow();
    expect(() => removeStorageItem('key')).not.toThrow();
  });

  it('swallows QuotaExceededError when storage is full', () => {
    const quotaError = Object.assign(new Error('Quota exceeded'), {
      name: 'QuotaExceededError',
    });
    const setItem = vi.fn(() => {
      throw quotaError;
    });
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(() => 'existing'),
      setItem,
      removeItem: vi.fn(),
    });

    expect(() => writeStorageItem('large', 'x'.repeat(1024))).not.toThrow();
    expect(setItem).toHaveBeenCalledTimes(1);
    expect(readStorageItem('large')).toBe('existing');
  });
});
