import { db, type Feed, type Provider } from './db';
import type { ImportedGame } from './imports';

export function playerColor(game: ImportedGame, username?: string) {
  const name = username?.toLowerCase();
  if (name === game.white.toLowerCase()) return 'white';
  if (name === game.black.toLowerCase()) return 'black';
}

export interface RecentGames {
  feeds: Feed[];
  messages: Partial<Record<Provider, string>>;
  remember: (
    source: Provider,
    username: string,
    games: ImportedGame[],
    signal?: AbortSignal,
  ) => Promise<void>;
  remove: (source: Provider, expectedUsername?: string) => Promise<void>;
  refresh: (excluded?: Provider) => void;
}

export async function putRecentFeed(feed: Feed, signal?: AbortSignal) {
  if (!signal) return db.feeds.put(feed);

  signal.throwIfAborted();
  let abortTransaction: (() => void) | undefined;
  try {
    return await db.transaction('rw', db.feeds, async (transaction) => {
      signal.throwIfAborted();
      abortTransaction = () => {
        if (transaction.active) transaction.abort();
      };
      signal.addEventListener('abort', abortTransaction, { once: true });
      return db.feeds.put(feed);
    });
  } finally {
    if (abortTransaction) signal.removeEventListener('abort', abortTransaction);
  }
}
