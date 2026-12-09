import { describe, expect, it } from 'vitest';
import { decodeShare, encodeShare } from './share';

describe('portable game links', () => {
  it('round trips PGN and the selected ply', async () => {
    const pgn = '[Event "Test"]\n\n1. e4 e5 2. Nf3 *';
    expect(await decodeShare(await encodeShare(pgn, 3))).toEqual({
      pgn,
      ply: 3,
    });
  });
  it('rejects malformed and oversized fragments', async () => {
    await expect(decodeShare('#g=bad!')).rejects.toThrow();
    await expect(encodeShare('x'.repeat(100_001))).rejects.toThrow();
  });
});

import { afterEach, vi } from 'vitest';
import { importChessComGames, importLichessGames } from './imports';
import { Chess } from 'chess.js';
import { isOpeningMove } from './openings';

afterEach(() => vi.unstubAllGlobals());
describe('game imports', () => {
  it('reads split Lichess NDJSON chunks and White POV evaluation comments', async () => {
    const pgn =
      '[Event "Test"]\n[White "A"]\n[Black "B"]\n[Result "*"]\n\n1. e4 { [%eval 0.32] } e5 { [%eval #-3] } *';
    const line = JSON.stringify({ id: 'abc', pgn }) + '\n';
    const bytes = new TextEncoder().encode(line);
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            new ReadableStream({
              start(c) {
                c.enqueue(bytes.slice(0, 11));
                c.enqueue(bytes.slice(11));
                c.close();
              },
            }),
          ),
      ),
    );
    const onGame = vi.fn();
    const games = await importLichessGames('user', { onGame });
    expect(games).toHaveLength(1);
    expect(games[0].evaluations).toEqual({ 1: { cp: 32 }, 2: { mate: -3 } });
    expect(onGame).toHaveBeenCalledTimes(1);
  });
  it('falls back to the newest nonempty Chess.com month', async () => {
    const pgn = '[White "A"]\n[Black "B"]\n[Result "*"]\n\n1. e4 *';
    const mock = vi.fn(async (url: string | URL) => {
      const value = String(url);
      if (value.endsWith('/archives'))
        return Response.json({
          archives: ['https://api.chess.com/a', 'https://api.chess.com/b'],
        });
      if (value.endsWith('/b')) return Response.json({ games: [] });
      return Response.json({
        games: [{ pgn, url: 'https://www.chess.com/game/1' }],
      });
    });
    vi.stubGlobal('fetch', mock);
    expect(await importChessComGames('user')).toHaveLength(1);
    expect(mock).toHaveBeenCalledTimes(3);
  });
  it('recognizes an opening move after a transposition', () => {
    const board = new Chess();
    for (const move of ['d4', 'd5', 'Nf3', 'Nf6']) board.move(move);
    expect(isOpeningMove(board.fen(), 'c2c4')).toBe(true);
  });
});
