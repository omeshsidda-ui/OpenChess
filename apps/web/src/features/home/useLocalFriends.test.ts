import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  formatFriendStatus,
  mergeHomeFriends,
  readStoredLocalFriends,
  sanitizeFriendUsername,
  subscribeLocalFriends,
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

  it('merges Lichess following with local friends, overlays live presence, and sorts playing/online first', () => {
    const merged = mergeHomeFriends(
      [
        { id: 'carlos', username: 'Carlos', seenAt: 1000 },
        { id: 'dana', username: 'Dana', seenAt: 2000 },
      ],
      ['carlos', 'erin'],
      new Map([
        ['dana', { id: 'dana', username: 'Dana', online: true, playing: true }],
        ['erin', { id: 'erin', username: 'Erin', online: true }],
      ]),
    );

    expect(
      merged.map((f) => [
        f.username,
        f.source,
        Boolean(f.online),
        Boolean(f.playing),
        f.seenAt,
      ]),
    ).toEqual([
      ['Dana', 'lichess', true, true, 2000],
      ['Erin', 'local', true, false, undefined],
      ['Carlos', 'lichess', false, false, 1000],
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

  it('notifies subscribers when local friends change and stops after unsubscribe', () => {
    const calls: string[][] = [];
    const unsubscribe = subscribeLocalFriends(() => {
      calls.push(readStoredLocalFriends());
    });
    writeStoredLocalFriends(['Alice']);
    writeStoredLocalFriends(['Alice', 'Bob']);
    unsubscribe();
    writeStoredLocalFriends(['Cara']);

    expect(calls).toEqual([['Alice'], ['Alice', 'Bob']]);
  });
});
