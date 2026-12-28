import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  formatFriendStatus,
  mergeHomeFriends,
  readStoredLocalFriends,
  sanitizeFriendUsername,
  writeStoredLocalFriends,
} from './useLocalFriends';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    removeItem: (key) => {
      map.delete(key);
    },
    setItem: (key, value) => {
      map.set(key, String(value));
    },
  };
}

describe('useLocalFriends helpers', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sanitizes Lichess usernames and strips leading @', () => {
    expect(sanitizeFriendUsername('  @Alice_99 ')).toBe('Alice_99');
    expect(sanitizeFriendUsername('bob-chess')).toBe('bob-chess');
    expect(sanitizeFriendUsername('a')).toBeNull();
    expect(sanitizeFriendUsername('bad user!')).toBeNull();
  });

  it('persists and deduplicates local friends case-insensitively', () => {
    writeStoredLocalFriends(['Alice', 'bob', 'alice']);
    expect(readStoredLocalFriends()).toEqual(['Alice', 'bob']);
  });

  it('merges Lichess following with local friends and sorts playing/online first', () => {
    const merged = mergeHomeFriends(
      [
        { id: 'carlos', username: 'Carlos', online: false, seenAt: 1000 },
        { id: 'dana', username: 'Dana', online: true, playing: true },
      ],
      ['carlos', 'erin'],
      new Map([['erin', { id: 'erin', username: 'Erin', online: true }]]),
    );

    expect(
      merged.map((f) => [f.username, f.source, Boolean(f.online)]),
    ).toEqual([
      ['Dana', 'lichess', true],
      ['Erin', 'local', true],
      ['Carlos', 'lichess', false],
    ]);
  });

  it('formats friend online and relative seenAt status labels cleanly', () => {
    const now = 1_700_000_000_000;
    expect(
      formatFriendStatus(
        { id: 'a', username: 'A', playing: true, source: 'lichess' },
        now,
      ),
    ).toBe('Playing now');
    expect(
      formatFriendStatus(
        { id: 'b', username: 'B', online: true, source: 'local' },
        now,
      ),
    ).toBe('Online now');
    expect(
      formatFriendStatus(
        {
          id: 'c',
          username: 'C',
          seenAt: now - 9 * 60_000,
          source: 'lichess',
        },
        now,
      ),
    ).toBe('Online 9m ago');
  });
});
