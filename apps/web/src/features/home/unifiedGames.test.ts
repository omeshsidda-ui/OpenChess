import { describe, expect, it } from 'vitest';
import type { ImportedGame } from '@/shared/data';
import { filterUnifiedGames, mergeUnifiedGames } from './unifiedGames';

const syncedPgn =
  '[Site "https://lichess.org/abc12345"]\n[White "Alice"]\n[Black "Carlos"]\n[BlackElo "1724"]\n[TimeControl "600+5"]\n[Result "1-0"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0';

describe('mergeUnifiedGames', () => {
  it('deduplicates a game present in both recent feeds and saved history while preserving saved accuracy', () => {
    const feedGame: ImportedGame = {
      id: 'lichess-abc12345',
      source: 'lichess',
      pgn: syncedPgn,
      white: 'Alice',
      black: 'Carlos',
      result: '1-0',
      playedAt: '2026-12-18T17:04:00.000Z',
      timeControl: '600+5',
    };
    const savedCopy: ImportedGame = {
      ...feedGame,
      savedAt: Date.parse('2026-12-18T17:10:00.000Z'),
      accuracy: { white: 89.6, black: 7.1 },
    };

    const items = mergeUnifiedGames({
      saved: [savedCopy],
      recent: {
        feeds: [
          {
            source: 'lichess',
            username: 'Alice',
            games: [feedGame],
            checkedAt: Date.now(),
          },
        ],
      },
    });

    expect(items).toHaveLength(1);
    expect(items[0]?.isSaved).toBe(true);
    expect(items[0]?.outcomeLabel).toBe('Win');
    expect(items[0]?.outcomeTone).toBe('win');
    expect(items[0]?.opponent).toBe('Carlos');
    expect(items[0]?.opponentRating).toBe('1724');
    expect(items[0]?.selfAccuracy).toBe(89.6);
  });

  it('sorts newest games first and filters by player query and source', () => {
    const olderBot: ImportedGame = {
      id: 'bot-1',
      source: 'bot',
      pgn: '[White "You"]\n[Black "Leo"]\n[Result "0-1"]\n\n1. e4 e5 0-1',
      white: 'You',
      black: 'Leo',
      result: '0-1',
      savedAt: 1_000,
    };
    const newerFeed: ImportedGame = {
      id: 'cc-1',
      source: 'chess.com',
      pgn: '[Site "https://www.chess.com/game/live/99"]\n[White "Rook0"]\n[Black "Tester"]\n[TimeControl "180+2"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1',
      white: 'Rook0',
      black: 'Tester',
      result: '0-1',
      playedAt: '2026-12-20T12:00:00.000Z',
      timeControl: '180+2',
    };

    const merged = mergeUnifiedGames({
      saved: [olderBot],
      recent: {
        feeds: [
          {
            source: 'chess.com',
            username: 'Tester',
            games: [newerFeed],
            checkedAt: Date.now(),
          },
        ],
      },
    });

    expect(merged.map((m) => m.key)).toEqual(['cc-1', 'bot-1']);
    expect(merged[0]?.outcomeLabel).toBe('Win');
    expect(merged[0]?.isFast).toBe(true);
    expect(merged[1]?.outcomeLabel).toBe('Loss');

    expect(filterUnifiedGames(merged, 'leo', 'all').map((m) => m.key)).toEqual([
      'bot-1',
    ]);
    expect(
      filterUnifiedGames(merged, '', 'chess.com').map((m) => m.key),
    ).toEqual(['cc-1']);
  });
});
