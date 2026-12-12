// Keep the queue occupied through the last streamed byte, including cloud lookups.
const queues = new Map<string, Promise<void>>();
const blockedUntil = new Map<string, number>();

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
    const key = 'openchess-retry-' + origin;
    let until = blockedUntil.get(origin) ?? 0;
    try {
      until = Math.max(until, Number(localStorage.getItem(key)) || 0);
    } catch {
      /* Memory only. */
    }
    if (until > Date.now()) {
      throw new Error(
        'Too many requests. Try again in ' +
          Math.ceil((until - Date.now()) / 1000) +
          ' seconds.',
      );
    }
    const response = await fetch(input, init).catch((error: unknown) => {
      if (init?.signal?.aborted || !(error instanceof TypeError)) throw error;
      const service =
        origin === 'https://lichess.org' ? 'Lichess' : 'Chess.com';
      throw new Error(
        `Could not reach ${service}. Check your connection or paste an exported PGN.`,
      );
    });
    if (response.status === 429) {
      const value = response.headers.get('Retry-After') ?? '';
      const deadline = /^\d+$/.test(value)
        ? Date.now() + Number(value) * 1000
        : Date.parse(value);
      until = Math.max(Date.now() + 60_000, deadline || 0);
      blockedUntil.set(origin, until);
      try {
        localStorage.setItem(key, String(until));
      } catch {
        /* Memory only. */
      }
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
