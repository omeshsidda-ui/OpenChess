import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearOriginRateLimit,
  getOriginBlockedUntil,
} from '@/shared/data/provider-fetch';
import { fetchPerfStats, fetchRatingHistory } from './lichessStats';

afterEach(() => {
  clearOriginRateLimit('https://lichess.org');
  vi.unstubAllGlobals();
});

describe('public Lichess stats', () => {
  it('parses zero-based months and shares an in-flight and cached history request', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(
      Response.json([
        {
          name: 'Rapid',
          points: [
            [2026, 1, 2, 1520],
            [2026, 0, 4, 1510],
            [2026, 0],
          ],
        },
        { name: 'Puzzles', points: [[2026, 0, 5, 1873]] },
        { name: 'Bullet', points: [] },
      ]),
    );
    vi.stubGlobal('fetch', fetch);
    const [first, second] = await Promise.all([
      fetchRatingHistory('Mixed Case'),
      fetchRatingHistory('mixed case'),
    ]);
    expect(first).toEqual({
      data: {
        rapid: [
          { date: Date.UTC(2026, 0, 4), rating: 1510 },
          { date: Date.UTC(2026, 1, 2), rating: 1520 },
        ],
        bullet: [],
        puzzle: [{ date: Date.UTC(2026, 0, 5), rating: 1873 }],
      },
      unavailable: false,
    });
    expect(second).toEqual(first);
    expect(await fetchRatingHistory('Mixed Case')).toEqual(first);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      'https://lichess.org/api/user/mixed%20case/rating-history',
      { signal: expect.any(AbortSignal) },
    );
  });

  it('reads game record, peak date, best win, streak, percentile, and avg opponent from the perf response', async () => {
    const response = (rating: number) =>
      Response.json({
        perf: { glicko: { rating }, nb: 10 },
        rank: 42,
        percentile: 77.24,
        stat: {
          highest: { int: 1653, at: '2026-11-20T19:10:52.073Z' },
          bestWins: {
            results: [
              {
                opRating: 1865,
                opId: { name: 'StrongOpp', id: 'strongopp' },
                at: '2026-11-18T12:00:00.000Z',
                gameId: 'abc123',
              },
            ],
          },
          resultStreak: {
            win: {
              cur: { v: 2 },
              max: { v: 6 },
            },
          },
          count: {
            all: 12,
            win: 8,
            draw: 0,
            loss: 4,
            opAvg: 1540.6,
            seconds: 7200,
          },
        },
      });
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(response(1577.8))
      .mockResolvedValueOnce(response(1591));
    vi.stubGlobal('fetch', fetch);
    const first = await fetchPerfStats('PerfUser', 'blitz', '10');
    expect(first.data).toEqual({
      rating: 1578,
      games: 12,
      peak: 1653,
      peakAt: '2026-11-20T19:10:52.073Z',
      win: 8,
      draw: 0,
      loss: 4,
      rank: 42,
      percentile: 77.2,
      bestWin: {
        opponent: 'StrongOpp',
        opponentRating: 1865,
        at: '2026-11-18T12:00:00.000Z',
        gameId: 'abc123',
      },
      bestWinStreak: 6,
      currentWinStreak: 2,
      avgOpponent: 1541,
      secondsPlayed: 7200,
    });
    expect(await fetchPerfStats('perfuser', 'blitz', '10')).toEqual(first);
    expect((await fetchPerfStats('perfuser', 'blitz', '11')).data?.rating).toBe(
      1591,
    );
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0][0]).toBe(
      'https://lichess.org/api/user/perfuser/perf/blitz',
    );
  });

  it('keeps previous stats through a 429 and honors the cooldown across endpoints', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json([{ name: 'Rapid', points: [[2026, 1, 2, 1520]] }]),
      )
      .mockResolvedValueOnce(
        new Response(null, { status: 429, headers: { 'Retry-After': '120' } }),
      );
    vi.stubGlobal('fetch', fetch);
    const first = await fetchRatingHistory('Cooled');
    expect(await fetchRatingHistory('Cooled', 'next')).toEqual({
      ...first,
      unavailable: true,
    });
    expect(await fetchPerfStats('Other', 'rapid')).toEqual({
      data: null,
      unavailable: true,
    });
    expect(getOriginBlockedUntil('https://lichess.org')).toBeGreaterThan(
      Date.now() + 60_000,
    );
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('handles offline, invalid JSON, and absent performance data', async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValueOnce(new Response('invalid json'))
      .mockResolvedValueOnce(new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetch);
    expect(await fetchRatingHistory('Missing')).toEqual({
      data: null,
      unavailable: true,
    });
    expect(await fetchPerfStats('Missing', 'classical')).toEqual({
      data: null,
      unavailable: true,
    });
    expect(await fetchPerfStats('Missing', 'puzzle')).toEqual({
      data: null,
      unavailable: false,
    });
    expect(await fetchPerfStats('Missing', 'puzzle')).toEqual({
      data: null,
      unavailable: false,
    });
    expect(fetch).toHaveBeenCalledTimes(3);
  });
});
