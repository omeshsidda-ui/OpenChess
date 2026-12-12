import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  importChessComGames,
  importLichessGames,
  type Provider,
  type Feed,
  type ImportedGame,
} from './data';

export function playerColor(game: ImportedGame, username?: string) {
  const name = username?.toLowerCase();
  if (name === game.white.toLowerCase()) return 'white';
  if (name === game.black.toLowerCase()) return 'black';
}

export function useRecentGames() {
  const feeds = useLiveQuery(() => db.feeds.toArray(), [], []);
  const pending = useRef(new Map<Provider, AbortController>());
  const lastAttempt = useRef(new Map<Provider, number>());
  const [messages, setMessages] = useState<Partial<Record<Provider, string>>>(
    {},
  );
  function cancel(source: Provider) {
    pending.current.get(source)?.abort();
    pending.current.delete(source);
    lastAttempt.current.delete(source);
    setMessages((old) => ({ ...old, [source]: undefined }));
  }

  async function remember(
    source: Provider,
    username: string,
    games: ImportedGame[],
  ) {
    cancel(source);
    await db.feeds.put({
      source,
      username,
      games: games.slice(0, 5),
      checkedAt: Date.now(),
    });
  }

  async function remove(source: Provider) {
    cancel(source);
    await db.feeds.delete(source);
  }

  async function update(feed: Feed, manual: boolean) {
    const { source, username } = feed;
    if (pending.current.has(source)) return;
    const now = Date.now();
    const last = lastAttempt.current.get(source) ?? 0;
    const message = (value: string) =>
      setMessages((old) => ({ ...old, [source]: value }));
    if (!manual && now - Math.max(last, feed.checkedAt) < 300000) return;
    if (now - last < 15000) {
      message('Please wait a few seconds before refreshing again.');
      return;
    }
    lastAttempt.current.set(source, now);
    const controller = new AbortController();
    pending.current.set(source, controller);
    message('Refreshing…');
    try {
      const load =
        source === 'lichess' ? importLichessGames : importChessComGames;
      const games = await load(username, {
        signal: controller.signal,
        limit: 5,
      });
      if (controller.signal.aborted) return;
      if (!games.length)
        throw new Error('No recent games found. Showing saved results.');
      await db.transaction('rw', db.feeds, async () => {
        const current = await db.feeds.get(source);
        if (
          !controller.signal.aborted &&
          current?.username === username &&
          current.checkedAt === feed.checkedAt
        )
          await db.feeds.put({
            source,
            username,
            games,
            checkedAt: Date.now(),
          });
      });
      if (!controller.signal.aborted) message('');
    } catch (error) {
      if (!controller.signal.aborted)
        message(
          error instanceof Error
            ? error.message
            : 'Refresh failed. Showing saved results.',
        );
    } finally {
      if (pending.current.get(source) === controller)
        pending.current.delete(source);
    }
  }

  useEffect(() => {
    const controllers = pending.current;
    return () => controllers.forEach((controller) => controller.abort());
  }, []);
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) feeds.forEach((feed) => void update(feed, false));
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [feeds]);

  return {
    feeds,
    messages,
    remember,
    remove,
    refresh: () => feeds.forEach((feed) => void update(feed, true)),
  };
}
export type RecentGames = ReturnType<typeof useRecentGames>;
