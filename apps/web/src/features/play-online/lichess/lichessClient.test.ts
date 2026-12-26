import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearOriginRateLimit,
  providerFetch,
  rateLimitStorageKey,
  recordOriginRateLimit,
} from '@/shared/data/provider-fetch';
import { LICHESS_ORIGIN } from './lichessAuth';
import {
  LichessApiError,
  acceptChallenge,
  abortBoardGame,
  cancelChallenge,
  claimBoardVictory,
  createOpenChallenge,
  createSeek,
  createUserChallenge,
  declineChallenge,
  makeBoardMove,
  resignBoardGame,
  respondDrawOffer,
  streamEvents,
  streamGame,
  streamNdjson,
} from './lichessClient';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    removeItem: (key) => {
      map.delete(key);
    },
    setItem: (key, value) => {
      map.set(key, String(value));
    },
  };
}

function chunkedResponse(chunks: string[], status = 200): Response {
  const encoder = new TextEncoder();
  let index = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (index >= chunks.length) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(chunks[index++]));
    },
  });
  return new Response(stream, { status });
}

describe('lichessClient', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    clearOriginRateLimit(LICHESS_ORIGIN);
  });

  afterEach(() => {
    clearOriginRateLimit(LICHESS_ORIGIN);
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('buffers split ND-JSON lines and ignores 7s empty keep-alives', async () => {
    const events: unknown[] = [];
    const fetchMock = vi.fn(async () =>
      chunkedResponse([
        '\n',
        '{"type":"gameFull","id":"abcd1234",',
        '"state":{"type":"gameState","moves":"e2e4"}}\n\n   \n',
        '{"type":"gameState","moves":"e2e4 e7e5"}\n',
      ]),
    );

    await streamNdjson('/api/board/game/stream/abcd1234', {
      token: 'lip_test',
      fetchFn: fetchMock as unknown as typeof fetch,
      onEvent: (event) => events.push(event),
    });

    expect(events).toEqual([
      {
        type: 'gameFull',
        id: 'abcd1234',
        state: { type: 'gameState', moves: 'e2e4' },
      },
      {
        type: 'gameState',
        moves: 'e2e4 e7e5',
      },
    ]);
  });

  it('does NOT block moves behind long-lived ND-JSON streams', async () => {
    const encoder = new TextEncoder();
    const longLivedStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            JSON.stringify({
              type: 'gameFull',
              id: 'live1',
              variant: { key: 'standard', name: 'Standard' },
              speed: 'rapid',
              rated: true,
              createdAt: 1700000000000,
              white: { id: 'alice', name: 'Alice' },
              black: { id: 'bob', name: 'Bob' },
              initialFen: 'startpos',
              state: {
                type: 'gameState',
                moves: '',
                wtime: 600000,
                btime: 600000,
                winc: 0,
                binc: 0,
                status: 'started',
              },
            }) + '\n',
          ),
        );
      },
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/board/game/stream/live1')) {
        return new Response(longLivedStream, { status: 200 });
      }
      if (url.includes('/api/board/game/live1/move/e2e4')) {
        return Response.json({ ok: true });
      }
      throw new Error(`Unexpected URL ${url}`);
    });

    const abort = new AbortController();
    const received: string[] = [];
    const streamPromise = streamGame(
      'lip_test',
      'live1',
      {
        onEvent: (ev) => received.push(ev.type),
      },
      {
        signal: abort.signal,
        fetchFn: fetchMock as unknown as typeof fetch,
      },
    );
    const streamRejection = expect(streamPromise).rejects.toThrow();

    // Wait for gameFull while stream remains open indefinitely
    await vi.waitFor(() => expect(received).toEqual(['gameFull']));

    // Concurrent move POST must succeed immediately without waiting for stream close
    const moveRes = await makeBoardMove('lip_test', 'live1', 'e2e4', {
      fetchFn: fetchMock as unknown as typeof fetch,
    });
    expect(moveRes.ok).toBe(true);

    abort.abort();
    await streamRejection;
  });

  it('shares 429 openchess-retry-https://lichess.org 60s cooldown with providerFetch', async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, { status: 429, headers: { 'Retry-After': '45' } }),
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      makeBoardMove('lip_test', 'g1', 'e2e4', {
        fetchFn: fetchMock as unknown as typeof fetch,
      }),
    ).rejects.toBeInstanceOf(LichessApiError);

    expect(
      Number(localStorage.getItem(rateLimitStorageKey(LICHESS_ORIGIN))),
    ).toBeGreaterThanOrEqual(Date.now() + 59_000);

    // providerFetch must observe the exact same 60s minimum cooldown
    await expect(
      providerFetch('https://lichess.org/api/games/user/alice'),
    ).rejects.toThrow(/Try again in \d+ seconds/);

    vi.advanceTimersByTime(60_001);
    fetchMock.mockResolvedValueOnce(Response.json({ ok: true }));
    await expect(
      makeBoardMove('lip_test', 'g1', 'e2e4', {
        fetchFn: fetchMock as unknown as typeof fetch,
      }),
    ).resolves.toEqual({ ok: true });
  });

  it('reconnects ND-JSON streams with exponential backoff on unexpected disconnects', async () => {
    vi.useFakeTimers();
    const disconnectDelays: number[] = [];
    const events: unknown[] = [];

    let callCount = 0;
    const fetchMock = vi.fn(async () => {
      callCount += 1;
      if (callCount <= 2) {
        throw new TypeError('Network dropped');
      }
      return chunkedResponse([
        JSON.stringify({ type: 'gameStart', game: { gameId: 'g42' } }) + '\n',
      ]);
    });

    const controller = new AbortController();
    const promise = streamEvents(
      'lip_test',
      {
        onEvent: (ev) => {
          events.push(ev);
          controller.abort();
        },
        onDisconnect: (_err, retryInMs) => {
          disconnectDelays.push(retryInMs);
        },
      },
      {
        signal: controller.signal,
        fetchFn: fetchMock as unknown as typeof fetch,
        baseBackoffMs: 100,
        maxBackoffMs: 1000,
      },
    );
    const rejection = expect(promise).rejects.toThrow();

    await vi.advanceTimersByTimeAsync(100);
    await vi.advanceTimersByTimeAsync(200);
    await rejection;

    expect(disconnectDelays).toEqual([100, 200]);
    expect(events).toHaveLength(1);
  });

  it('halts reconnect loops immediately when Lichess origin is in 429 cooldown', async () => {
    vi.useFakeTimers();
    recordOriginRateLimit(LICHESS_ORIGIN, '60');
    const fetchMock = vi.fn();
    const onDisconnect = vi.fn();

    await expect(
      streamEvents(
        'lip_test',
        { onEvent: () => {}, onDisconnect },
        {
          fetchFn: fetchMock as unknown as typeof fetch,
          baseBackoffMs: 50,
        },
      ),
    ).rejects.toMatchObject({ status: 429 });

    expect(onDisconnect).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('triggers reconnect when a persistent stream stalls past inactivityTimeoutMs', async () => {
    vi.useFakeTimers();
    const disconnectDelays: number[] = [];
    const events: unknown[] = [];
    let call = 0;

    const fetchMock = vi.fn(async () => {
      call += 1;
      if (call === 1) {
        // Stalled stream that never emits data or closes
        const stalled = new ReadableStream<Uint8Array>({ start() {} });
        return new Response(stalled, { status: 200 });
      }
      return chunkedResponse([
        JSON.stringify({ type: 'gameStart', game: { gameId: 'recovered' } }) +
          '\n',
      ]);
    });

    const abort = new AbortController();
    const promise = streamEvents(
      'lip_test',
      {
        onEvent: (ev) => {
          events.push(ev);
          abort.abort();
        },
        onDisconnect: (_err, retryInMs) => disconnectDelays.push(retryInMs),
      },
      {
        signal: abort.signal,
        fetchFn: fetchMock as unknown as typeof fetch,
        baseBackoffMs: 50,
        inactivityTimeoutMs: 500,
      },
    );
    const rejection = expect(promise).rejects.toThrow();

    await vi.advanceTimersByTimeAsync(500);
    await vi.advanceTimersByTimeAsync(50);
    await rejection;

    expect(disconnectDelays).toEqual([50]);
    expect(events).toHaveLength(1);
  });

  it('supports seek cancellation via AbortSignal and challenge/board endpoints', async () => {
    const calls: Array<{ url: string; method?: string; body?: string }> = [];
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        calls.push({
          url,
          method: init?.method,
          body: typeof init?.body === 'string' ? init.body : undefined,
        });
        if (url.endsWith('/api/board/seek')) {
          return new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new DOMException('Aborted', 'AbortError'));
            });
          });
        }
        if (url.endsWith('/api/challenge/open')) {
          return Response.json({
            challenge: {
              id: 'ch1',
              url: 'https://lichess.org/ch1',
              status: 'created',
              variant: { key: 'standard', name: 'Standard' },
              rated: false,
              speed: 'rapid',
              color: 'random',
            },
            urlWhite: 'https://lichess.org/ch1?color=white',
            urlBlack: 'https://lichess.org/ch1?color=black',
          });
        }
        if (url.endsWith('/api/challenge/bob')) {
          return Response.json({
            challenge: {
              id: 'ch2',
              url: 'https://lichess.org/ch2',
              status: 'created',
              variant: { key: 'standard', name: 'Standard' },
              rated: true,
              speed: 'classical',
              color: 'white',
            },
          });
        }
        return Response.json({ ok: true });
      },
    );

    const seekAbort = new AbortController();
    const seekPromise = createSeek(
      'lip_test',
      { rated: true, time: 10, increment: 0, color: 'white' },
      {
        signal: seekAbort.signal,
        fetchFn: fetchMock as unknown as typeof fetch,
      },
    );
    const seekRejection = expect(seekPromise).rejects.toThrow();
    seekAbort.abort();
    await seekRejection;

    const open = await createOpenChallenge(
      'lip_test',
      { limitSeconds: 600, incrementSeconds: 5, rated: false },
      { fetchFn: fetchMock as unknown as typeof fetch },
    );
    expect(open.challenge.id).toBe('ch1');

    const direct = await createUserChallenge(
      'lip_test',
      'bob',
      { limitSeconds: 1800, incrementSeconds: 20, rated: true, color: 'white' },
      { fetchFn: fetchMock as unknown as typeof fetch },
    );
    expect(direct.challenge.id).toBe('ch2');

    await acceptChallenge('lip_test', 'ch3', {
      fetchFn: fetchMock as unknown as typeof fetch,
    });
    await declineChallenge('lip_test', 'ch4', 'later', {
      fetchFn: fetchMock as unknown as typeof fetch,
    });
    await resignBoardGame('lip_test', 'g1', {
      fetchFn: fetchMock as unknown as typeof fetch,
    });
    await abortBoardGame('lip_test', 'g2', {
      fetchFn: fetchMock as unknown as typeof fetch,
    });
    await respondDrawOffer('lip_test', 'g3', true, {
      fetchFn: fetchMock as unknown as typeof fetch,
    });
    await respondDrawOffer('lip_test', 'g3', false, {
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    expect(calls.map((c) => new URL(c.url).pathname)).toEqual([
      '/api/board/seek',
      '/api/challenge/open',
      '/api/challenge/bob',
      '/api/challenge/ch3/accept',
      '/api/challenge/ch4/decline',
      '/api/board/game/g1/resign',
      '/api/board/game/g2/abort',
      '/api/board/game/g3/draw/yes',
      '/api/board/game/g3/draw/no',
    ]);
  });

  it('rejects empty challenge username, does not retry 401/404 streams, retries 503 EOF, aborts mid-backoff, and calls cancel/claimVictory', async () => {
    await expect(
      createUserChallenge(
        'lip_test',
        '   ',
        {},
        { fetchFn: vi.fn() as unknown as typeof fetch },
      ),
    ).rejects.toMatchObject({ status: 400 });

    const authFailFetch = vi.fn(
      async () => new Response('Unauthorized', { status: 401 }),
    );
    await expect(
      streamGame(
        'lip_bad',
        'g1',
        { onEvent: () => {} },
        {
          fetchFn: authFailFetch as unknown as typeof fetch,
          baseBackoffMs: 1,
        },
      ),
    ).rejects.toMatchObject({ status: 401 });
    expect(authFailFetch).toHaveBeenCalledTimes(1);

    const notFoundFetch = vi.fn(
      async () => new Response('Missing', { status: 404 }),
    );
    await expect(
      streamGame(
        'lip_tok',
        'g404',
        { onEvent: () => {} },
        {
          fetchFn: notFoundFetch as unknown as typeof fetch,
          baseBackoffMs: 1,
        },
      ),
    ).rejects.toMatchObject({ status: 404 });
    expect(notFoundFetch).toHaveBeenCalledTimes(1);

    // 503 retries once then cleanly reads stream and stops when aborted
    const retryCalls = [
      new Response('Busy', { status: 503 }),
      new Response(JSON.stringify({ type: 'ping' }) + '\n', { status: 200 }),
    ];
    const events: unknown[] = [];
    const pingAbort = new AbortController();
    const retryFetch = vi.fn(async () => retryCalls.shift()!);
    await expect(
      streamEvents(
        'lip_tok',
        {
          onEvent: (e) => {
            events.push(e);
            pingAbort.abort();
          },
        },
        {
          fetchFn: retryFetch as unknown as typeof fetch,
          signal: pingAbort.signal,
          baseBackoffMs: 1,
          maxRetries: 2,
        },
      ),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(retryFetch).toHaveBeenCalledTimes(2);
    expect(events).toEqual([{ type: 'ping' }]);

    // Abort rejects cleanly with AbortError without extra retry attempts
    const abortCtrl = new AbortController();
    const backoffFetch = vi.fn(async () => {
      abortCtrl.abort();
      return new Response('', { status: 200 });
    });
    await expect(
      streamEvents(
        'lip_tok',
        { onEvent: () => {} },
        {
          fetchFn: backoffFetch as unknown as typeof fetch,
          signal: abortCtrl.signal,
          baseBackoffMs: 1000,
        },
      ),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(backoffFetch).toHaveBeenCalledTimes(1);

    // cancelChallenge & claimBoardVictory hit expected endpoints
    const endpoints: string[] = [];
    const okFetch = vi.fn(async (input: string | URL) => {
      endpoints.push(new URL(String(input)).pathname);
      return Response.json({ ok: true });
    });
    await cancelChallenge('lip_tok', 'ch99', {
      fetchFn: okFetch as unknown as typeof fetch,
    });
    await claimBoardVictory('lip_tok', 'g99', {
      fetchFn: okFetch as unknown as typeof fetch,
    });
    expect(endpoints).toEqual([
      '/api/challenge/ch99/cancel',
      '/api/board/game/g99/claim-victory',
    ]);
  });

  it('retries HTTP 429 on reconnecting game streams after waiting retryAfterMs instead of aborting live games', async () => {
    vi.useFakeTimers();
    try {
      let attempt = 0;
      const disconnects: number[] = [];
      const events: unknown[] = [];
      const abort = new AbortController();

      const fetchMock = vi.fn(async () => {
        attempt += 1;
        if (attempt === 1) {
          return new Response('Rate limited', {
            status: 429,
            headers: { 'Retry-After': '1' },
          });
        }
        return new Response(
          JSON.stringify({
            type: 'gameState',
            moves: 'e2e4',
            status: 'started',
          }) + '\n',
          { status: 200 },
        );
      });

      const promise = streamGame(
        'lip_tok',
        'g429',
        {
          onEvent: (ev) => {
            events.push(ev);
            abort.abort();
          },
          onDisconnect: (_err, retryInMs) => {
            disconnects.push(retryInMs);
          },
        },
        {
          fetchFn: fetchMock as unknown as typeof fetch,
          signal: abort.signal,
          baseBackoffMs: 10,
          maxBackoffMs: 50,
        },
      );

      const rejection = expect(promise).rejects.toMatchObject({
        name: 'AbortError',
      });
      await vi.waitFor(() => expect(disconnects.length).toBe(1));
      expect(disconnects[0]).toBeGreaterThanOrEqual(1_000);
      clearOriginRateLimit(LICHESS_ORIGIN);
      await vi.advanceTimersByTimeAsync(disconnects[0] + 10);

      await rejection;
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(events).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
