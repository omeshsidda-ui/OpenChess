import { afterEach, describe, expect, it, vi } from 'vitest';
import { randomId } from './randomId';

const UUID_V4_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('randomId', () => {
  it('uses crypto.randomUUID when available', () => {
    const mockUuid = vi.fn(() => '11111111-2222-4333-8444-555555555555');
    vi.stubGlobal('crypto', { randomUUID: mockUuid });
    expect(randomId()).toBe('11111111-2222-4333-8444-555555555555');
    expect(mockUuid).toHaveBeenCalledOnce();
  });

  it('falls back to crypto.getRandomValues UUIDv4 in non-secure contexts', () => {
    vi.stubGlobal('crypto', {
      randomUUID: undefined,
      getRandomValues: (arr: Uint8Array) => {
        for (let i = 0; i < arr.length; i += 1) arr[i] = (i * 17 + 3) & 0xff;
        return arr;
      },
    });
    const id = randomId();
    expect(id).toMatch(UUID_V4_RE);
  });

  it('falls back safely when crypto is absent', () => {
    vi.stubGlobal('crypto', undefined);
    const a = randomId();
    const b = randomId();
    expect(a.length).toBeGreaterThan(8);
    expect(b.length).toBeGreaterThan(8);
  });
});
