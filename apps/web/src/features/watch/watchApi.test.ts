import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearOriginRateLimit } from '@/shared/data/provider-fetch';
import {
  CHESSCOM_API_ORIGIN,
  LICHESS_API_ORIGIN,
  fetchBroadcastTop,
  fetchWatchHubSnapshot,
} from './watchApi';
import { invalidateWatchCache } from './watchCache';

function jsonResponse(body: unknown, status = 200, headers?: HeadersInit) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

describe('watchApi caching & partial-failure resilience', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    invalidateWatchCache();
    clearOriginRateLimit(LICHESS_API_ORIGIN);
    clearOriginRateLimit(CHESSCOM_API_ORIGIN);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    invalidateWatchCache();
    clearOriginRateLimit(LICHESS_API_ORIGIN);
    clearOriginRateLimit(CHESSCOM_API_ORIGIN);
  });

  it('serves broadcast/top from TTL cache and coalesces concurrent fetches', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        active: [
          {
            tour: { id: 't1', name: 'FIDE Open', tier: 5 },
            round: { id: 'r1', name: 'Round 1', ongoing: true },
          },
        ],
        upcoming: [],
        past: { currentPageResults: [] },
      }),
    );
    globalThis.fetch = fetchMock as typeof fetch;

    const [a, b] = await Promise.all([
      fetchBroadcastTop(),
      fetchBroadcastTop(),
    ]);
    expect(a.live).toHaveLength(1);
    expect(b.live).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Subsequent call within TTL hits memory cache
    const c = await fetchBroadcastTop();
    expect(c.live[0].tourId).toBe('t1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps Chess.com streamers working even when Lichess returns 429', async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.startsWith(LICHESS_API_ORIGIN)) {
        return jsonResponse({}, 429, { 'Retry-After': '60' });
      }
      if (url.includes('/pub/streamers')) {
        return jsonResponse({
          streamers: [
            {
              username: 'Bikfoot',
              twitch_url: 'https://twitch.tv/bikfoot',
              is_live: true,
              platforms: [
                {
                  type: 'twitch',
                  stream_url: 'https://twitch.tv/bikfoot',
                  is_live: true,
                  is_main_live_platform: true,
                },
              ],
            },
          ],
        });
      }
      return jsonResponse({}, 404);
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const snapshot = await fetchWatchHubSnapshot();
    expect(snapshot.streamers).toHaveLength(1);
    expect(snapshot.streamers[0].displayName).toBe('Bikfoot');
    expect(snapshot.errors.broadcasts).toBeDefined();
    expect(snapshot.errors.streamers).toContain(
      'Lichess streamers unavailable',
    );
  });
});
