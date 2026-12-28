import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMatchRecovery } from './localMatchRecovery';

describe('local match recovery', () => {
  beforeEach(() => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('protects the newer match from a previous tab saving or clearing it', () => {
    const first = createMatchRecovery<{ ply: number }>('bot', true);
    first.save({ ply: 1 }, true);
    const second = createMatchRecovery<{ ply: number }>('bot', true);
    expect(second.read()).toEqual({ ply: 1 });

    second.save({ ply: 2 });
    first.save({ ply: 3 });
    first.clear();
    expect(second.read()).toEqual({ ply: 2 });
  });
});
