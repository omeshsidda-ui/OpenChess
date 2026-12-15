// Keep the queue occupied through the last streamed byte, including cloud lookups.
const queues = new Map<string, Promise<void>>();
const blockedUntil = new Map<string, number>();

export function rateLimitStorageKey(origin: string): string {
  return 'openchess-retry-' + origin;
}

export function getOriginBlockedUntil(origin: string): number {
  let until = blockedUntil.get(origin) ?? 0;
  try {
    until = Math.max(
      until,
      Number(localStorage.getItem(rateLimitStorageKey(origin))) || 0,
    );
  } catch {
    /* Memory only. */
  }
  return until;
}

export class OriginRateLimitError extends Error {
  readonly status = 429;
  readonly retryAfterMs: number;

  constructor(retryAfterMs: number) {
    super(
      'Too many requests. Try again in ' +
        Math.ceil(retryAfterMs / 1000) +
        ' seconds.',
    );
    this.name = 'OriginRateLimitError';
    this.retryAfterMs = retryAfterMs;
  }
}

export function assertOriginReady(origin: string): void {
  const until = getOriginBlockedUntil(origin);
  if (until > Date.now()) {
    throw new OriginRateLimitError(until - Date.now());
  }
}

export function recordOriginRateLimit(
  origin: string,
  retryAfterHeader?: string | null,
): number {
  const value = retryAfterHeader ?? '';
  const deadline = /^\d+$/.test(value)
    ? Date.now() + Number(value) * 1000
    : Date.parse(value);
  const until = Math.max(Date.now() + 60_000, deadline || 0);
  blockedUntil.set(origin, until);
  try {
    localStorage.setItem(rateLimitStorageKey(origin), String(until));
  } catch {
    /* Memory only. */
  }
  return until;
}

export function clearOriginRateLimit(origin: string): void {
  blockedUntil.delete(origin);
  try {
    localStorage.removeItem(rateLimitStorageKey(origin));
  } catch {
    /* Memory only. */
  }
}

export async function providerFetch(input: string | URL, init?: RequestInit) {
  const { origin } = new URL(input);
  const previous = queues.get(origin);
  let release!: () => void;
  queues.set(
    origin,
    new Promise<void>((resolve) => {
      release = resolve;
    }),
  );
  await previous;
  let streaming = false;
  try {
    init?.signal?.throwIfAborted();
    assertOriginReady(origin);
    const response = await fetch(input, init).catch((error: unknown) => {
      if (init?.signal?.aborted || !(error instanceof TypeError)) throw error;
      const service =
        origin === 'https://lichess.org' ? 'Lichess' : 'Chess.com';
      throw new Error(
        `Could not reach ${service}. Check your connection or paste an exported PGN.`,
      );
    });
    if (response.status === 429) {
      recordOriginRateLimit(origin, response.headers.get('Retry-After'));
    }
    if (!response.ok || !response.body) {
      await response.body?.cancel().catch(() => {});
      return response;
    }
    const stream = new TransformStream<Uint8Array, Uint8Array>();
    const result = new Response(stream.readable, response);
    void response.body
      .pipeTo(stream.writable, { signal: init?.signal ?? undefined })
      .then(release, release);
    streaming = true;
    return result;
  } finally {
    if (!streaming) release();
  }
}
