import { expect, it, vi, afterEach } from 'vitest';
import { providerFetch } from './provider-fetch';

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
