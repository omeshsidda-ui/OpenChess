import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  importChessComGames,
  importLichessGames,
  type Provider,
  type Feed,
  type ImportedGame,
} from '@/shared/data';
import {
  playerColor,
  putRecentFeed,
  type RecentGames,
} from '@/shared/data/recentGames';

export { playerColor, type RecentGames };

export interface RecentGamesDeps {
  loadGames?: (
    source: Provider,
    username: string,
    options: { signal: AbortSignal; limit: number },
  ) => Promise<ImportedGame[]>;
  commitFeedIfUnchanged?: (
    source: Provider,
    username: string,
    expectedCheckedAt: number,
    nextFeed: Feed,
    signal: AbortSignal,
  ) => Promise<unknown>;
  putFeed?: (feed: Feed, signal?: AbortSignal) => Promise<unknown>;
  deleteFeed?: (
    source: Provider,
    expectedUsername?: string,
  ) => Promise<unknown>;
  now?: () => number;
}

export function createRecentGamesManager(deps: RecentGamesDeps = {}) {
  const loadGames =
    deps.loadGames ??
    ((source, username, options) =>
      (source === 'lichess' ? importLichessGames : importChessComGames)(
        username,
        options,
      ));
  const putFeed = deps.putFeed ?? putRecentFeed;
  const commitFeedIfUnchanged =
    deps.commitFeedIfUnchanged ??
    ((source, username, expectedCheckedAt, nextFeed, signal) =>
      db.transaction('rw', db.feeds, async () => {
        const current = await db.feeds.get(source);
        if (
          !signal.aborted &&
          current?.username === username &&
          current.checkedAt === expectedCheckedAt
        ) {
          await db.feeds.put(nextFeed);
        }
      }));
  const deleteFeed =
    deps.deleteFeed ??
    ((source, expectedUsername) =>
      expectedUsername === undefined
        ? db.feeds.delete(source)
        : db.feeds
            .where('source')
            .equals(source)
            .and((feed) => feed.username === expectedUsername)
            .delete());
  const nowFn = deps.now ?? Date.now;

  const pending = new Map<Provider, AbortController>();
  const lastAttempt = new Map<Provider, number>();
  let messages: Partial<Record<Provider, string>> = {};
  const listeners = new Set<() => void>();

  function setMessage(source: Provider, value: string | undefined) {
    messages = { ...messages, [source]: value };
    for (const listener of listeners) listener();
  }

  function cancel(source: Provider) {
    pending.get(source)?.abort();
    pending.delete(source);
    lastAttempt.delete(source);
    setMessage(source, undefined);
  }

  async function remember(
    source: Provider,
    username: string,
    games: ImportedGame[],
    signal?: AbortSignal,
  ) {
    signal?.throwIfAborted();
    cancel(source);
    await putFeed(
      {
        source,
        username,
        games: games.slice(0, 5),
        checkedAt: nowFn(),
      },
      signal,
    );
  }

  async function remove(source: Provider, expectedUsername?: string) {
    cancel(source);
    await deleteFeed(source, expectedUsername);
  }

  async function update(feed: Feed, manual: boolean) {
    const { source, username } = feed;
    if (pending.has(source)) return;
    const now = nowFn();
    const last = lastAttempt.get(source) ?? 0;
    if (!manual && now - Math.max(last, feed.checkedAt) < 300000) return;
    if (now - last < 15000) {
      setMessage(source, 'Please wait a few seconds before refreshing again.');
      return;
    }
    lastAttempt.set(source, now);
    const controller = new AbortController();
    pending.set(source, controller);
    setMessage(source, 'Refreshing…');
    try {
      const games = await loadGames(source, username, {
        signal: controller.signal,
        limit: 5,
      });
      if (controller.signal.aborted) return;
      if (!games.length)
        throw new Error('No recent games found. Showing saved results.');
      await commitFeedIfUnchanged(
        source,
        username,
        feed.checkedAt,
        {
          source,
          username,
          games,
          checkedAt: nowFn(),
        },
        controller.signal,
      );
      if (!controller.signal.aborted) setMessage(source, '');
    } catch (error) {
      if (!controller.signal.aborted) {
        setMessage(
          source,
          error instanceof Error
            ? error.message
            : 'Refresh failed. Showing saved results.',
        );
      }
    } finally {
      if (pending.get(source) === controller) pending.delete(source);
    }
  }

  function abortAll() {
    for (const controller of pending.values()) controller.abort();
    pending.clear();
  }

  return {
    getMessages: () => messages,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    remember,
    remove,
    update,
    abortAll,
  };
}

export function useRecentGames(): RecentGames {
  const feeds = useLiveQuery(
    async () => {
      try {
        return await db.feeds.toArray();
      } catch {
        return [];
      }
    },
    [],
    [],
  );

  const [manager] = useState(() => createRecentGamesManager());
  const [messages, setMessages] = useState(manager.getMessages);
  const feedsRef = useRef(feeds);

  useLayoutEffect(() => {
    feedsRef.current = feeds;
  }, [feeds]);

  useEffect(() => {
    return manager.subscribe(() => setMessages(manager.getMessages()));
  }, [manager]);

  useEffect(() => {
    if (!document.hidden) {
      feeds.forEach((feed) => void manager.update(feed, false));
    }
  }, [feeds, manager]);

  useEffect(() => {
    const refreshVisible = () => {
      if (!document.hidden) {
        feedsRef.current.forEach((feed) => void manager.update(feed, false));
      }
    };
    document.addEventListener('visibilitychange', refreshVisible);
    window.addEventListener('online', refreshVisible);
    return () => {
      document.removeEventListener('visibilitychange', refreshVisible);
      window.removeEventListener('online', refreshVisible);
      manager.abortAll();
    };
  }, [manager]);

  const refresh = useCallback(
    (excluded?: Provider) => {
      feedsRef.current.forEach((feed) => {
        if (feed.source !== excluded) void manager.update(feed, true);
      });
    },
    [manager],
  );

  return {
    feeds,
    messages,
    remember: manager.remember,
    remove: manager.remove,
    refresh,
  };
}
