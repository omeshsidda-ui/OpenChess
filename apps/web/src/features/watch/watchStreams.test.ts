import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearOriginRateLimit,
  getOriginBlockedUntil,
} from '@/shared/data/provider-fetch';
import { LICHESS_API_ORIGIN } from './watchApi';
import {
  abortActiveWatchStream,
  getActiveWatchStreamCountForTests,
  streamBroadcastRoundPgn,
  streamTvChannel,
  type TvStreamEvent,
} from './watchStreams';

function createControlledStream() {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(ctrl) {
      controller = ctrl;
    },
  });
  return {
    body,
    push(text: string) {
      controller.enqueue(encoder.encode(text));
    },
    end() {
      controller.close();
    },
  };
}

describe('watchStreams single-stream safety & NDJSON/PGN parsing', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    abortActiveWatchStream();
    clearOriginRateLimit(LICHESS_API_ORIGIN);
  });

  afterEach(() => {
    abortActiveWatchStream();
    globalThis.fetch = originalFetch;
    clearOriginRateLimit(LICHESS_API_ORIGIN);
  });

  it('aborts any existing Watch stream immediately when opening a new stream', async () => {
    const signals: AbortSignal[] = [];
    const fetchMock = vi.fn(
      async (_input: string | URL | Request, init?: RequestInit) => {
        if (init?.signal) signals.push(init.signal);
        const stream = createControlledStream();
        return new Response(stream.body, { status: 200 });
      },
    );
    globalThis.fetch = fetchMock as typeof fetch;

    const h1 = streamTvChannel('best', { onEvent: () => {} });
    await vi.waitFor(() => expect(signals).toHaveLength(1));
    expect(signals[0].aborted).toBe(false);
    expect(getActiveWatchStreamCountForTests()).toBe(1);

    const h2 = streamTvChannel('blitz', { onEvent: () => {} });
    await vi.waitFor(() => expect(signals).toHaveLength(2));
    expect(signals[0].aborted).toBe(true);
    expect(signals[1].aborted).toBe(false);
    expect(getActiveWatchStreamCountForTests()).toBe(1);

    h1.close();
    h2.close();
    expect(getActiveWatchStreamCountForTests()).toBe(0);
  });

  it('parses chunk-split NDJSON featured + fen events from TV feed', async () => {
    const controlled = createControlledStream();
    globalThis.fetch = vi.fn(
      async () => new Response(controlled.body, { status: 200 }),
    ) as typeof fetch;

    const events: TvStreamEvent[] = [];
    const handle = streamTvChannel('blitz', {
      onEvent: (ev) => events.push(ev),
    });

    await vi.waitFor(() => expect(globalThis.fetch).toHaveBeenCalledTimes(1));
    controlled.push(
      '{"t":"featured","d":{"id":"abc123","players":[],"fen":"start',
    );
    controlled.push(
      'pos"}}\n\n{"t":"fen","d":{"fen":"fen2","lm":"e2e4","wc":120,"bc":119}}\n',
    );
    controlled.end();

    await vi.waitFor(() => expect(events).toHaveLength(2));
    expect(events[0].t).toBe('featured');
    expect(events[1].t).toBe('fen');
    handle.close();
  });

  it('records shared 429 cooldown without retrying on HTTP 429', async () => {
    const statuses: string[] = [];
    globalThis.fetch = vi.fn(
      async () =>
        new Response('', { status: 429, headers: { 'Retry-After': '90' } }),
    ) as typeof fetch;

    const handle = streamBroadcastRoundPgn('round1', {
      onStatus: (s) => statuses.push(s),
      onEvent: () => {},
    });

    await vi.waitFor(() => expect(statuses).toContain('error'));
    expect(getOriginBlockedUntil(LICHESS_API_ORIGIN)).toBeGreaterThan(
      Date.now(),
    );
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    handle.close();
  });
});
