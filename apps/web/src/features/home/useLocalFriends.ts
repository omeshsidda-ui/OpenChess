import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchLichessUsersStatus,
  type LichessFollowedUser,
} from '@/features/play-online/lichess';

const STORAGE_KEY = 'openchess-local-friends';
const USERNAME_RE = /^[a-zA-Z0-9_-]{2,30}$/;
const STATUS_CACHE_TTL_MS = 60_000;
const STATUS_DEBOUNCE_MS = 250;
const EMPTY_STATUS_MAP: ReadonlyMap<string, LichessFollowedUser> = new Map();

const statusCache = new Map<
  string,
  { user: LichessFollowedUser; fetchedAt: number }
>();

export function clearFriendStatusCacheForTests(): void {
  statusCache.clear();
}

export interface HomeFriend {
  id: string;
  username: string;
  title?: string;
  online?: boolean;
  playing?: boolean;
  seenAt?: number;
  source: 'lichess' | 'local';
}

export function sanitizeFriendUsername(raw: string): string | null {
  const cleaned = raw.trim().replace(/^@+/, '');
  return USERNAME_RE.test(cleaned) ? cleaned : null;
}

export function readStoredLocalFriends(): string[] {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const valid = sanitizeFriendUsername(item);
      if (!valid) continue;
      const key = valid.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(valid);
      }
    }
    return out;
  } catch {
    return [];
  }
}

const localFriendsListeners = new Set<() => void>();

export function subscribeLocalFriends(listener: () => void): () => void {
  localFriendsListeners.add(listener);
  return () => {
    localFriendsListeners.delete(listener);
  };
}

function notifyLocalFriends(): void {
  for (const listener of localFriendsListeners) {
    listener();
  }
}

export function writeStoredLocalFriends(names: readonly string[]): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(names));
  } catch {
    /* Ignore private-browsing storage errors. */
  }
  notifyLocalFriends();
}

export function mergeHomeFriends(
  following: readonly LichessFollowedUser[],
  localNames: readonly string[],
  liveStatuses: ReadonlyMap<string, LichessFollowedUser>,
): HomeFriend[] {
  const seen = new Set<string>();
  const merged: HomeFriend[] = [];

  for (const user of following) {
    const key = user.id.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const live = liveStatuses.get(key);
    merged.push({
      id: key,
      username: live?.username ?? user.username,
      title: live?.title ?? user.title,
      online: live?.online ?? user.online,
      playing: live?.playing ?? user.playing,
      seenAt: user.seenAt ?? live?.seenAt,
      source: 'lichess',
    });
  }

  for (const name of localNames) {
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const live = liveStatuses.get(key);
    merged.push({
      id: key,
      username: live?.username ?? name,
      title: live?.title,
      online: live?.online,
      playing: live?.playing,
      seenAt: live?.seenAt,
      source: 'local',
    });
  }

  return merged.sort((a, b) => {
    const rank = (f: HomeFriend) => (f.playing ? 2 : f.online ? 1 : 0);
    return rank(b) - rank(a);
  });
}

export function formatFriendStatus(
  friend: HomeFriend,
  now = Date.now(),
): string {
  if (friend.playing) return 'Playing now';
  if (friend.online) return 'Online now';
  if (friend.seenAt && friend.seenAt > 0) {
    const mins = Math.max(1, Math.round((now - friend.seenAt) / 60_000));
    if (mins < 60) return `Online ${mins}m ago`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `Online ${hours}h ago`;
    const days = Math.round(hours / 24);
    return `Online ${days}d ago`;
  }
  return friend.source === 'lichess' ? 'Following on Lichess' : 'Saved friend';
}

export function useLocalFriends(
  following: readonly LichessFollowedUser[],
  active: boolean,
  selfUsername?: string,
) {
  const [localNames, setLocalNames] = useState<string[]>(() =>
    readStoredLocalFriends(),
  );
  const [liveStatuses, setLiveStatuses] = useState<
    ReadonlyMap<string, LichessFollowedUser>
  >(() => new Map());

  useEffect(() => {
    return subscribeLocalFriends(() => {
      setLocalNames(readStoredLocalFriends());
    });
  }, []);

  const followingIds = useMemo(
    () => new Set(following.map((u) => u.id.toLowerCase())),
    [following],
  );

  const allFriendIds = useMemo(() => {
    const ids: string[] = [];
    const seen = new Set<string>();
    for (const user of following) {
      const key = user.id.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        ids.push(key);
      }
    }
    for (const name of localNames) {
      const key = name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        ids.push(key);
      }
    }
    return ids.slice(0, 50);
  }, [following, localNames]);

  const allFriendKey = allFriendIds.join(',');

  useEffect(() => {
    if (!active || !allFriendKey) return;
    const ids = allFriendKey.split(',').filter(Boolean);
    const now = Date.now();
    const staleIds = ids.filter((id) => {
      const cached = statusCache.get(id);
      return !cached || now - cached.fetchedAt >= STATUS_CACHE_TTL_MS;
    });

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      if (!staleIds.length) {
        const fromCache = new Map<string, LichessFollowedUser>();
        for (const id of ids) {
          const cached = statusCache.get(id);
          if (cached) fromCache.set(id, cached.user);
        }
        setLiveStatuses(fromCache);
        return;
      }
      void fetchLichessUsersStatus(staleIds, { signal: controller.signal })
        .then((users) => {
          if (controller.signal.aborted) return;
          const fetchedAt = Date.now();
          for (const u of users) {
            statusCache.set(u.id.toLowerCase(), { user: u, fetchedAt });
          }
          const map = new Map<string, LichessFollowedUser>();
          for (const id of ids) {
            const cached = statusCache.get(id);
            if (cached) map.set(id, cached.user);
          }
          setLiveStatuses(map);
        })
        .catch(() => {
          /* Status lookup is optional; ignore offline or rate-limit failures. */
        });
    }, STATUS_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [active, allFriendKey]);

  const addFriend = useCallback(
    (raw: string): { ok: boolean; error?: string } => {
      const valid = sanitizeFriendUsername(raw);
      if (!valid) {
        return {
          ok: false,
          error:
            'Enter a valid Lichess username (2–30 letters, numbers, _ or -).',
        };
      }
      const key = valid.toLowerCase();
      if (selfUsername && key === selfUsername.trim().toLowerCase()) {
        return {
          ok: false,
          error: 'You cannot add your own username as a friend.',
        };
      }
      if (followingIds.has(key)) {
        return {
          ok: false,
          error: `You already follow @${valid} on Lichess.`,
        };
      }
      const current = readStoredLocalFriends();
      if (current.some((n) => n.toLowerCase() === key)) {
        return {
          ok: false,
          error: `@${valid} is already in your friends list.`,
        };
      }
      const next = [valid, ...current].slice(0, 20);
      writeStoredLocalFriends(next);
      return { ok: true };
    },
    [followingIds, selfUsername],
  );

  const removeFriend = useCallback((username: string) => {
    const target = username.toLowerCase();
    const next = readStoredLocalFriends().filter(
      (n) => n.toLowerCase() !== target,
    );
    writeStoredLocalFriends(next);
  }, []);

  const effectiveStatuses =
    active && allFriendKey ? liveStatuses : EMPTY_STATUS_MAP;

  const friends = useMemo(
    () => mergeHomeFriends(following, localNames, effectiveStatuses),
    [following, localNames, effectiveStatuses],
  );

  return { friends, localNames, addFriend, removeFriend };
}
