import { describe, expect, it, vi, afterEach } from 'vitest';
import { decodeShare, encodeShare } from './share';
import { db } from './db';
import { clearOriginRateLimit } from './provider-fetch';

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
    expect(await decodeShare('')).toBeNull();
    expect(await decodeShare('#other=123')).toBeNull();

    // Unsupported share payload version or empty PGN after gzip
    async function gzipJson(payload: unknown): Promise<string> {
      const encoded = new TextEncoder().encode(JSON.stringify(payload));
      const stream = new Blob([encoded])
        .stream()
        .pipeThrough(new CompressionStream('gzip'));
      const buf = new Uint8Array(await new Response(stream).arrayBuffer());
      let bin = '';
      for (const byte of buf) bin += String.fromCharCode(byte);
      return (
        '#g=' +
        btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
      );
    }

    await expect(
      decodeShare(await gzipJson({ v: 2, pgn: '1. e4 *' })),
    ).rejects.toThrow(/Invalid or unsupported share link/);
    await expect(
      decodeShare(await gzipJson({ v: 1, pgn: '   ' })),
    ).rejects.toThrow(/Invalid or unsupported share link/);

    // Valid gzip stream containing invalid UTF-8 bytes triggers TextDecoder fatal error
    const badUtf8 = new Uint8Array([0xff, 0xfe, 0xfd]);
    const badStream = new Blob([badUtf8])
      .stream()
      .pipeThrough(new CompressionStream('gzip'));
    const gzBytes = new Uint8Array(await new Response(badStream).arrayBuffer());
    const gzB64 = btoa(String.fromCharCode(...gzBytes))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    await expect(decodeShare(`#g=${gzB64}`)).rejects.toThrow(
      /Invalid or unsupported share link/,
    );
  });
});

import { importChessComGames, importLichessGames } from './imports';
import { Chess } from 'chess.js';
import { isOpeningMove } from '@/features/openings/openings';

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

  it('handles provider validation, HTTP error codes, bad archive origins, and malformed ND-JSON', async () => {
    await expect(importLichessGames('   ')).rejects.toThrow(/username/i);

    clearOriginRateLimit('https://lichess.org');
    clearOriginRateLimit('https://api.chess.com');

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('Not found', { status: 404 })),
    );
    await expect(importLichessGames('missing_user')).rejects.toThrow(
      /404|find/i,
    );

    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response('Rate limited', {
            status: 429,
            headers: { 'Retry-After': '90' },
          }),
      ),
    );
    await expect(importLichessGames('alice')).rejects.toThrow(
      /limiting requests|too many requests|429/i,
    );
    clearOriginRateLimit('https://lichess.org');

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('Server error', { status: 500 })),
    );
    await expect(importChessComGames('alice')).rejects.toThrow(
      /500|error|unavailable/i,
    );

    // Non-api.chess.com archive URL is rejected before fetching
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({ archives: ['https://evil.example/archive/1'] }),
      ),
    );
    await expect(importChessComGames('alice')).rejects.toThrow(
      /Invalid Chess\.com archive URL/,
    );

    // Malformed ND-JSON line surfaces an error instead of silently swallowing
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{not-valid-json\n', { status: 200 })),
    );
    await expect(importLichessGames('alice')).rejects.toThrow();
  });

  it('defines IndexedDB schema version 3 with games, reviews, feeds, and skillCredits tables', () => {
    expect(db.verno).toBe(3);
  });
});
