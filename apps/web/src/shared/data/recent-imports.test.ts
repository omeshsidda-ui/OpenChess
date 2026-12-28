import { beforeEach, describe, expect, it, vi } from 'vitest';

const { providerFetchMock } = vi.hoisted(() => ({
  providerFetchMock: vi.fn<typeof fetch>(),
}));

vi.mock('./provider-fetch', () => ({
  providerFetch: providerFetchMock,
}));

import { importChessComGames, importLichessGames } from './imports';

function makePgn({
  site,
  white = 'Alice',
  black = 'Bob',
  result = '1-0',
  date = '2026.12.01',
  timeControl,
  variant,
  moves = '1. e4 e5 2. Nf3 Nc6',
}: {
  site?: string;
  white?: string;
  black?: string;
  result?: string;
  date?: string;
  timeControl?: string;
  variant?: string;
  moves?: string;
}): string {
  const tags = [
    '[Event "Rated game"]',
    site ? `[Site "${site}"]` : '',
    `[UTCDate "${date}"]`,
    `[White "${white}"]`,
    `[Black "${black}"]`,
    `[Result "${result}"]`,
    timeControl ? `[TimeControl "${timeControl}"]` : '',
    variant ? `[Variant "${variant}"]` : '',
  ]
    .filter(Boolean)
    .join('\n');
  return `${tags}\n\n${moves} ${result}`.trim();
}

function ndjsonResponse(
  lines: unknown[],
  options: { onCancel?: () => void } = {},
): Response {
  const encoder = new TextEncoder();
  let index = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (index >= lines.length) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(`${JSON.stringify(lines[index++])}\n`));
    },
    cancel() {
      options.onCancel?.();
    },
  });
  return new Response(stream);
}

beforeEach(() => {
  providerFetchMock.mockReset();
});

describe('recent home imports (Lichess)', () => {
  it('fetches up to limit finished standard playable games, latest first, keeping evals and timeControl', async () => {
    const cancelSpy = vi.fn();
    const lines = [
      // 1. Variant (filtered)
      {
        id: 'var1',
        variant: 'chess960',
        status: 'mate',
        lastMoveAt: Date.UTC(2026, 11, 10, 12, 0),
        pgn: makePgn({
          site: 'https://lichess.org/var1',
          variant: 'Chess960',
          timeControl: '180+0',
        }),
      },
      // 2. Ongoing / unfinished (filtered)
      {
        id: 'ong1',
        variant: 'standard',
        status: 'started',
        lastMoveAt: Date.UTC(2026, 11, 10, 11, 0),
        pgn: makePgn({
          site: 'https://lichess.org/ong1',
          result: '*',
          timeControl: '180+0',
        }),
      },
      // 3. Aborted 1-move game (filtered)
      {
        id: 'abr1',
        variant: 'standard',
        status: 'aborted',
        lastMoveAt: Date.UTC(2026, 11, 10, 10, 0),
        pgn: makePgn({
          site: 'https://lichess.org/abr1',
          result: '*',
          moves: '1. e4',
        }),
      },
      // 4. Unplayable 0-move finished PGN (filtered)
      {
        id: 'nomv',
        variant: 'standard',
        status: 'resign',
        lastMoveAt: Date.UTC(2026, 11, 10, 9, 30),
        pgn: makePgn({
          site: 'https://lichess.org/nomv',
          result: '1-0',
          moves: '',
        }),
      },
      // 5. Valid #1 with eval comments + analysis PV
      {
        id: 'g1',
        variant: 'standard',
        status: 'mate',
        lastMoveAt: Date.UTC(2026, 11, 10, 9, 0),
        clock: { initial: 180, increment: 2 },
        analysis: [
          { eval: 25, best: 'e2e4' },
          { mate: -2, variation: 'Nc6' },
        ],
        pgn: makePgn({
          site: 'https://lichess.org/g1',
          result: '1-0',
          moves: '1. e4 { [%eval 0.25] } e5 { [%eval #-2] }',
        }),
      },
      // 6. Valid #2 (fromPosition is standard chess rules)
      {
        id: 'g2',
        variant: 'fromPosition',
        status: 'resign',
        lastMoveAt: Date.UTC(2026, 11, 10, 8, 0),
        pgn:
          '[Variant "From Position"]\n[SetUp "1"]\n[FEN "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2"]\n' +
          '[Site "https://lichess.org/g2"]\n[White "Alice"]\n[Black "Bob"]\n[Result "0-1"]\n[TimeControl "300+3"]\n\n2. Nf3 Nc6 0-1',
      },
      // 7. Valid #3
      {
        id: 'g3',
        variant: 'standard',
        status: 'draw',
        lastMoveAt: Date.UTC(2026, 11, 10, 7, 0),
        pgn: makePgn({
          site: 'https://lichess.org/g3',
          result: '1/2-1/2',
          timeControl: '600+0',
        }),
      },
      // 8. Valid #4 (slightly newer lastMoveAt than #3 to test sort)
      {
        id: 'g4',
        variant: 'standard',
        status: 'timeout',
        lastMoveAt: Date.UTC(2026, 11, 10, 7, 30),
        pgn: makePgn({
          site: 'https://lichess.org/g4',
          result: '1-0',
          timeControl: '60+0',
        }),
      },
      // 9. Valid #5
      {
        id: 'g5',
        variant: 'standard',
        status: 'resign',
        lastMoveAt: Date.UTC(2026, 11, 10, 6, 0),
        pgn: makePgn({
          site: 'https://lichess.org/g5',
          result: '0-1',
          timeControl: '-',
        }),
      },
      // 10. Valid #6 (must not be returned; stream should stop at 5)
      {
        id: 'g6',
        variant: 'standard',
        status: 'mate',
        lastMoveAt: Date.UTC(2026, 11, 10, 5, 0),
        pgn: makePgn({
          site: 'https://lichess.org/g6',
          result: '1-0',
          timeControl: '180+0',
        }),
      },
    ];

    providerFetchMock.mockResolvedValueOnce(
      ndjsonResponse(lines, { onCancel: cancelSpy }),
    );

    const onGame = vi.fn();
    const games = await importLichessGames('Alice', { limit: 5, onGame });

    expect(providerFetchMock).toHaveBeenCalledTimes(1);
    const requestUrl = new URL(String(providerFetchMock.mock.calls[0][0]));
    expect(requestUrl.searchParams.get('ongoing')).toBe('false');
    expect(requestUrl.searchParams.get('evals')).toBe('true');
    expect(Number(requestUrl.searchParams.get('max'))).toBeGreaterThanOrEqual(
      5,
    );

    expect(games.map((g) => g.id)).toEqual([
      'lichess:https://lichess.org/g1',
      'lichess:https://lichess.org/g2',
      'lichess:https://lichess.org/g4',
      'lichess:https://lichess.org/g3',
      'lichess:https://lichess.org/g5',
    ]);
    expect(games[0].playedAt).toBe('2026-12-10T09:00:00.000Z');
    expect(games[0].timeControl).toBe('180+2');
    expect(games[0].evaluations).toEqual({
      0: { pv: ['e2e4'] },
      1: { cp: 25, pv: ['b8c6'] },
      2: { mate: -2 },
    });
    expect(games[1].timeControl).toBe('300+3');
    expect(games[4].timeControl).toBeUndefined();
    expect(onGame).toHaveBeenCalledTimes(5);
    expect(cancelSpy).toHaveBeenCalledTimes(1);
  });

  it('preserves manual behavior when limit is omitted', async () => {
    const pgn = makePgn({
      site: 'https://lichess.org/manual1',
      result: '*',
      moves: '1. e4 { [%eval 0.32] } e5 { [%eval #-3] }',
    });
    providerFetchMock.mockResolvedValueOnce(
      ndjsonResponse([{ id: 'manual1', pgn }]),
    );

    const games = await importLichessGames('Alice');
    const requestUrl = new URL(String(providerFetchMock.mock.calls[0][0]));
    expect(requestUrl.searchParams.get('max')).toBe('24');
    expect(requestUrl.searchParams.has('ongoing')).toBe(false);
    expect(games).toHaveLength(1);
    expect(games[0].result).toBe('*');
    expect(games[0].evaluations).toEqual({ 1: { cp: 32 }, 2: { mate: -3 } });
  });
});

describe('recent home imports (Chess.com)', () => {
  it('consumes archives newest-first across months, filters variants/unfinished, deduplicates, and sorts', async () => {
    const archives = [
      'https://api.chess.com/pub/player/alice/games/2026/09',
      'https://api.chess.com/pub/player/alice/games/2026/10',
      'https://api.chess.com/pub/player/alice/games/2026/11',
      'https://api.chess.com/pub/player/alice/games/2026/12',
    ];

    const monthPayloads: Record<string, unknown> = {
      '2026/12': {
        games: [
          // Unfinished result '*' (filtered)
          {
            url: 'https://www.chess.com/game/live/unf1',
            end_time: 1796900000,
            rules: 'chess',
            time_control: '180',
            pgn: makePgn({
              site: 'Chess.com',
              result: '*',
              moves: '1. e4 e5',
            }),
          },
          // Variant chess960 (filtered)
          {
            url: 'https://www.chess.com/game/live/var960',
            end_time: 1796900500,
            rules: 'chess960',
            time_control: '180+2',
            pgn: makePgn({
              site: 'Chess.com',
              result: '1-0',
              variant: 'Chess960',
            }),
          },
          // Valid Dec #1 (older within Dec)
          {
            url: 'https://www.chess.com/game/live/dec1',
            end_time: 1796800000,
            rules: 'chess',
            time_control: '600',
            pgn: makePgn({ result: '1-0' }),
          },
          // Valid Dec #2 (newer within Dec, boundary game also present in Nov)
          {
            url: 'https://www.chess.com/game/live/dec2',
            end_time: 1796950000,
            rules: 'chess',
            time_control: '180+2',
            pgn: makePgn({ result: '0-1' }),
          },
        ],
      },
      // Nov has only a duplicate of dec2 and a bughouse game -> forces walk to Oct
      '2026/11': {
        games: [
          {
            url: 'https://www.chess.com/game/live/dec2',
            end_time: 1796950000,
            rules: 'chess',
            time_control: '180+2',
            pgn: makePgn({ result: '0-1' }),
          },
          {
            url: 'https://www.chess.com/game/live/bug1',
            end_time: 1794000000,
            rules: 'bughouse',
            time_control: '180',
            pgn: makePgn({ result: '1-0' }),
          },
        ],
      },
      // Oct fills remaining 3 slots (plus 1 extra older game and 1 0-move unplayable game)
      '2026/10': {
        games: [
          {
            url: 'https://www.chess.com/game/live/oct0',
            end_time: 1791000000,
            rules: 'chess',
            time_control: '300',
            pgn: makePgn({ result: '1-0' }),
          },
          {
            url: 'https://www.chess.com/game/live/oct1',
            end_time: 1791500000,
            rules: 'chess',
            time_control: '300',
            pgn: makePgn({ result: '1/2-1/2' }),
          },
          {
            url: 'https://www.chess.com/game/live/oct2',
            end_time: 1792000000,
            rules: 'chess',
            time_control: '180+0',
            pgn: makePgn({ result: '1-0' }),
          },
          {
            url: 'https://www.chess.com/game/live/oct-empty',
            end_time: 1792100000,
            rules: 'chess',
            time_control: '180+0',
            pgn: makePgn({ result: '1-0', moves: '' }),
          },
          {
            url: 'https://www.chess.com/game/live/oct3',
            end_time: 1792500000,
            rules: 'chess',
            time_control: '60+1',
            pgn: makePgn({ result: '0-1' }),
          },
        ],
      },
      '2026/09': {
        games: [
          {
            url: 'https://www.chess.com/game/live/sep1',
            end_time: 1789000000,
            rules: 'chess',
            pgn: makePgn({ result: '1-0' }),
          },
        ],
      },
    };

    const requestedUrls: string[] = [];
    providerFetchMock.mockImplementation(async (input) => {
      const url = String(input);
      requestedUrls.push(url);
      if (url.endsWith('/archives')) {
        return Response.json({ archives });
      }
      const key = url.slice(-7);
      return Response.json(monthPayloads[key]);
    });

    const onGame = vi.fn();
    const games = await importChessComGames('Alice', { limit: 5, onGame });

    // Stops once 5 unique valid games are collected across Dec -> Nov -> Oct (never fetches Sep)
    expect(requestedUrls).toEqual([
      'https://api.chess.com/pub/player/Alice/games/archives',
      'https://api.chess.com/pub/player/alice/games/2026/12',
      'https://api.chess.com/pub/player/alice/games/2026/11',
      'https://api.chess.com/pub/player/alice/games/2026/10',
    ]);
    expect(games.map((g) => g.url)).toEqual([
      'https://www.chess.com/game/live/dec2',
      'https://www.chess.com/game/live/dec1',
      'https://www.chess.com/game/live/oct3',
      'https://www.chess.com/game/live/oct2',
      'https://www.chess.com/game/live/oct1',
    ]);
    expect(games[0].playedAt).toBe(new Date(1796950000 * 1000).toISOString());
    expect(games[0].timeControl).toBe('180+2');
    expect(games[1].timeControl).toBe('600');
    expect(onGame).toHaveBeenCalledTimes(5);
  });

  it('bounds archive requests when many recent months have no playable standard games', async () => {
    const archives = Array.from({ length: 18 }, (_, i) => {
      const year = 2025 + Math.floor(i / 12);
      const month = String((i % 12) + 1).padStart(2, '0');
      return `https://api.chess.com/pub/player/alice/games/${year}/${month}`;
    });

    providerFetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/archives')) return Response.json({ archives });
      return Response.json({ games: [] });
    });

    const games = await importChessComGames('Alice', { limit: 5 });
    expect(games).toEqual([]);
    // 1 archives call + 12 bounded monthly archive calls (not all 18)
    expect(providerFetchMock).toHaveBeenCalledTimes(13);
  });

  it('preserves manual behavior when limit is omitted', async () => {
    const pgn = makePgn({ result: '*', moves: '1. e4' });
    providerFetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/archives')) {
        return Response.json({
          archives: ['https://api.chess.com/a', 'https://api.chess.com/b'],
        });
      }
      if (url.endsWith('/b')) return Response.json({ games: [] });
      return Response.json({
        games: [{ pgn, url: 'https://www.chess.com/game/1' }],
      });
    });

    const games = await importChessComGames('Alice');
    expect(games).toHaveLength(1);
    expect(games[0].result).toBe('*');
    expect(providerFetchMock).toHaveBeenCalledTimes(3);
  });
});

describe('abort handling', () => {
  it('aborts immediately without calling providerFetch when signal is already aborted', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      importLichessGames('Alice', { limit: 5, signal: controller.signal }),
    ).rejects.toThrow();
    await expect(
      importChessComGames('Alice', { limit: 5, signal: controller.signal }),
    ).rejects.toThrow();
    expect(providerFetchMock).not.toHaveBeenCalled();
  });

  it('aborts mid-walk across Chess.com archives without emitting games', async () => {
    const controller = new AbortController();
    const onGame = vi.fn();

    providerFetchMock.mockImplementation(async (input, init) => {
      if (init?.signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      const url = String(input);
      if (url.endsWith('/archives')) {
        return Response.json({
          archives: [
            'https://api.chess.com/pub/player/alice/games/2026/11',
            'https://api.chess.com/pub/player/alice/games/2026/12',
          ],
        });
      }
      controller.abort();
      return Response.json({
        games: [
          {
            url: 'https://www.chess.com/game/live/dec1',
            end_time: 1796800000,
            rules: 'chess',
            pgn: makePgn({ result: '1-0' }),
          },
        ],
      });
    });

    await expect(
      importChessComGames('Alice', {
        limit: 5,
        signal: controller.signal,
        onGame,
      }),
    ).rejects.toThrow(/Aborted|aborted/);
    expect(onGame).not.toHaveBeenCalled();
  });

  it('requests accuracy=true and maps Lichess player accuracy percentages onto ImportedGame', async () => {
    providerFetchMock.mockResolvedValueOnce(
      ndjsonResponse([
        {
          id: 'acc1',
          status: 'mate',
          lastMoveAt: Date.UTC(2026, 11, 20),
          players: {
            white: { accuracy: 92.4 },
            black: { accuracy: 78.1 },
          },
          pgn: makePgn({
            site: 'https://lichess.org/acc1',
            white: 'Alice',
            black: 'Bob',
            result: '1-0',
          }),
        },
      ]),
    );

    const games = await importLichessGames('Alice', { limit: 1 });
    expect(String(providerFetchMock.mock.calls[0]?.[0])).toContain(
      'accuracy=true',
    );
    expect(games).toHaveLength(1);
    expect(games[0].accuracy).toEqual({ white: 92.4, black: 78.1 });
  });
});
