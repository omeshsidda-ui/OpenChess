import Dexie, { type Table } from 'dexie';
import type { ImportedGame } from './imports';

export interface SavedReview {
  id: string;
  gameId: string;
  createdAt: number;
  payload: unknown;
}
class OpenChessDatabase extends Dexie {
  feeds!: Table<Feed, Provider>;
  games!: Table<ImportedGame, string>;
  reviews!: Table<SavedReview, string>;
  constructor() {
    super('openchess');
    this.version(1).stores({
      games: 'id, source, savedAt, playedAt',
      reviews: 'id, gameId, createdAt',
    });
    this.version(2).stores({ feeds: 'source' });
  }
}
export const db = new OpenChessDatabase();

export type Provider = Exclude<ImportedGame['source'], 'paste'>;
export interface Feed {
  source: Provider;
  username: string;
  checkedAt: number;
  games: ImportedGame[];
}
