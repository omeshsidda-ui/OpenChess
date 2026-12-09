import Dexie, { type Table } from 'dexie';
import type { ImportedGame } from './imports';

export interface SavedReview {
  id: string;
  gameId: string;
  createdAt: number;
  payload: unknown;
}
class OpenChessDatabase extends Dexie {
  games!: Table<ImportedGame, string>;
  reviews!: Table<SavedReview, string>;
  constructor() {
    super('openchess');
    this.version(1).stores({
      games: 'id, source, savedAt, playedAt',
      reviews: 'id, gameId, createdAt',
    });
  }
}
export const db = new OpenChessDatabase();
