import type { ImportedGame } from '@/shared/data/imports';
import { Chess } from 'chess.js';

export const positionKey = (fen: string) =>
  fen.split(' ').slice(0, 4).join(' ');

export type HistoryQuery = {
  key: string;
  name: string;
  games: Pick<ImportedGame, 'pgn' | 'white' | 'black' | 'result'>[];
};

export function historyQuery(
  active: Pick<ImportedGame, 'id' | 'source' | 'pgn'>,
  saved: ImportedGame[],
  key: string,
  name: string,
): HistoryQuery {
  const normalized = name.trim().toLowerCase();
  const seen = new Set([active.pgn.trim()]);
  const games: HistoryQuery['games'] = [];
  for (const game of saved) {
    if (
      game.source !== active.source ||
      game.id === active.id ||
      !['1-0', '0-1', '1/2-1/2'].includes(game.result)
    )
      continue;
    const white = game.white.trim().toLowerCase() === normalized;
    const black = game.black.trim().toLowerCase() === normalized;
    if (white === black || seen.has(game.pgn.trim())) continue;
    seen.add(game.pgn.trim());
    const { pgn, result } = game;
    games.push({ pgn, result, white: game.white, black: game.black });
  }
  return { key, name: normalized, games };
}

export function openingHistory({ key, name, games }: HistoryQuery) {
  let wins = 0,
    draws = 0,
    losses = 0;
  for (const game of games) {
    try {
      const board = new Chess();
      board.loadPgn(game.pgn);
      if (
        !board
          .history({ verbose: true })
          .some((move) => positionKey(move.after) === key)
      )
        continue;
      const white = game.white.trim().toLowerCase() === name;
      if (game.result === '1/2-1/2') draws++;
      else if ((game.result === '1-0') === white) wins++;
      else losses++;
    } catch {
      // Ignore damaged saves without discarding other results.
    }
  }
  const total = wins + draws + losses;
  return total
    ? `In ${total} other saved ${total === 1 ? 'game' : 'games'} with this position, you scored ${wins}W, ${draws}D, ${losses}L.`
    : 'No other finished games with this position found in your saved history.';
}
