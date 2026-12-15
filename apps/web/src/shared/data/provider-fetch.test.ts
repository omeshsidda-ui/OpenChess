import { expect, it, vi, afterEach } from 'vitest';
import {
  OriginRateLimitError,
  assertOriginReady,
  clearOriginRateLimit,
  getOriginBlockedUntil,
  providerFetch,
  rateLimitStorageKey,
  recordOriginRateLimit,
} from './provider-fetch';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('holds queued requests through streamed data and skips aborted work', async () => {
  const stream = new TransformStream();
  const writer = stream.writable.getWriter();
  const mock = vi
    .fn()
    .mockResolvedValueOnce(new Response(stream.readable))
    .mockResolvedValueOnce(new Response('last'));
  vi.stubGlobal('fetch', mock);
  const url = 'https://lichess.org/api';
  const first = await providerFetch(url);
  const controller = new AbortController();
  const second = providerFetch(url, { signal: controller.signal });
  const last = providerFetch(url);
  controller.abort();
  await Promise.resolve();
  expect(mock).toHaveBeenCalledTimes(1);
  await writer.close();
  await first.text();
  await expect(second).rejects.toThrow();
  expect(await (await last).text()).toBe('last');
  expect(mock).toHaveBeenCalledTimes(2);
});

it('respects Retry-After and the one minute minimum independently per provider', async () => {
  vi.useFakeTimers();
  const mock = vi
    .fn()
    .mockImplementation(
      async () =>
        new Response(null, { status: 429, headers: { 'Retry-After': '90' } }),
    );
  vi.stubGlobal('fetch', mock);
  const url = 'https://api.chess.com/games';
  await providerFetch(url);
  vi.advanceTimersByTime(61000);
  await expect(providerFetch(url)).rejects.toThrow('29 seconds');
  await providerFetch('https://other.example/');
  vi.advanceTimersByTime(30000);
  await providerFetch(url);
  expect(mock).toHaveBeenCalledTimes(3);
});

it('offers a PGN fallback after connection failure and releases the queue', async () => {
  const url = 'https://lichess.org/api/games/user/test';
  const mock = vi
    .fn()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(new Response('ok'));
  vi.stubGlobal('fetch', mock);
  await expect(providerFetch(url)).rejects.toThrow(/Lichess.*PGN/);
  expect(await (await providerFetch(url)).text()).toBe('ok');
});

it('persists rate limits across localStorage, clamps <60s, parses HTTP-dates, and clears cleanly', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(Date.UTC(2026, 6, 1, 12, 0, 0)));

  const backing = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => backing.get(key) ?? null,
    setItem: (key: string, value: string) => backing.set(key, value),
    removeItem: (key: string) => backing.delete(key),
  });

  const origin = 'https://rate-limit.example';
  clearOriginRateLimit(origin);

  // Numeric Retry-After under 60s clamps up to 60 seconds
  const clampedUntil = recordOriginRateLimit(origin, '5');
  expect(clampedUntil).toBe(Date.now() + 60_000);
  expect(backing.get(rateLimitStorageKey(origin))).toBe(String(clampedUntil));
  expect(() => assertOriginReady(origin)).toThrow(OriginRateLimitError);

  try {
    assertOriginReady(origin);
  } catch (err) {
    expect(err).toBeInstanceOf(OriginRateLimitError);
    expect((err as OriginRateLimitError).status).toBe(429);
    expect((err as OriginRateLimitError).retryAfterMs).toBe(60_000);
  }

  // clearOriginRateLimit clears both in-memory map and localStorage
  clearOriginRateLimit(origin);
  expect(backing.has(rateLimitStorageKey(origin))).toBe(false);
  expect(getOriginBlockedUntil(origin)).toBe(0);
  expect(() => assertOriginReady(origin)).not.toThrow();

  // HTTP-date Retry-After > 60s honors exact server date
  const futureDate = new Date(Date.now() + 180_000).toUTCString();
  const dateUntil = recordOriginRateLimit(origin, futureDate);
  expect(dateUntil).toBe(Date.now() + 180_000);
  expect(() => assertOriginReady(origin)).toThrow(/180 seconds/);

  clearOriginRateLimit(origin);
});
