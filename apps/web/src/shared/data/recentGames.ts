import type { Feed, Provider } from './db';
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
  ) => Promise<void>;
  remove: (source: Provider) => Promise<void>;
  refresh: (excluded?: Provider) => void;
}
