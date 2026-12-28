import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchLichessUsersStatus,
  type LichessFollowedUser,
} from '@/features/play-online/lichess';

const STORAGE_KEY = 'openchess-local-friends';
const USERNAME_RE = /^[a-zA-Z0-9_-]{2,30}$/;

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

export function writeStoredLocalFriends(names: readonly string[]): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(names));
  } catch {
    /* Ignore private-browsing storage errors. */
  }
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
    merged.push({
      id: key,
      username: user.username,
      title: user.title,
      online: user.online,
      playing: user.playing,
      seenAt: user.seenAt,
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
) {
  const [localNames, setLocalNames] = useState<string[]>(() =>
    readStoredLocalFriends(),
  );
  const [liveStatuses, setLiveStatuses] = useState<
    Map<string, LichessFollowedUser>
  >(() => new Map());

  const followingIds = useMemo(
    () => new Set(following.map((u) => u.id.toLowerCase())),
    [following],
  );

  const localOnlyIds = useMemo(
    () =>
      localNames
        .map((n) => n.toLowerCase())
        .filter((id) => !followingIds.has(id)),
    [localNames, followingIds],
  );

  const localOnlyKey = localOnlyIds.join(',');

  useEffect(() => {
    if (!active || !localOnlyKey) return;
    const ids = localOnlyKey.split(',').filter(Boolean);
    const controller = new AbortController();
    void fetchLichessUsersStatus(ids, { signal: controller.signal })
      .then((users) => {
        if (controller.signal.aborted) return;
        const map = new Map<string, LichessFollowedUser>();
        for (const u of users) map.set(u.id.toLowerCase(), u);
        setLiveStatuses(map);
      })
      .catch(() => {
        /* Status lookup is optional; ignore offline or rate-limit failures. */
      });
    return () => controller.abort();
  }, [active, localOnlyKey]);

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
      setLocalNames((prev) => {
        if (prev.some((n) => n.toLowerCase() === valid.toLowerCase()))
          return prev;
        const next = [valid, ...prev].slice(0, 20);
        writeStoredLocalFriends(next);
        return next;
      });
      return { ok: true };
    },
    [],
  );

  const removeFriend = useCallback((username: string) => {
    const target = username.toLowerCase();
    setLocalNames((prev) => {
      const next = prev.filter((n) => n.toLowerCase() !== target);
      writeStoredLocalFriends(next);
      return next;
    });
  }, []);

  const friends = useMemo(
    () => mergeHomeFriends(following, localNames, liveStatuses),
    [following, localNames, liveStatuses],
  );

  return { friends, localNames, addFriend, removeFriend };
}
