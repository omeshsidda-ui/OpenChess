interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

export const WATCH_CACHE_TTL_MS = {
  broadcastTop: 90_000,
  broadcastDetail: 90_000,
  broadcastRound: 30_000,
  broadcastSearch: 60_000,
  tvChannels: 60_000,
  tvGames: 60_000,
  streamers: 120_000,
} as const;

export function getCachedWatchValue<T>(
  key: string,
  now = Date.now(),
): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= now) {
    cache.delete(key);
    return undefined;
  }
  return entry.value as T;
}

export function setCachedWatchValue<T>(
  key: string,
  value: T,
  ttlMs: number,
  now = Date.now(),
): void {
  cache.set(key, { value, expiresAt: now + ttlMs });
}

/**
 * Return cached value within TTL, or coalesce concurrent calls to `fetcher`
 * under the same cache key so bursty renders never hammer provider APIs.
 */
export async function getOrFetchWatch<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
  options?: { force?: boolean },
): Promise<T> {
  if (!options?.force) {
    const cached = getCachedWatchValue<T>(key);
    if (cached !== undefined) return cached;
  }

  const existing = inflight.get(key) as Promise<T> | undefined;
  if (existing) return existing;

  const promise = fetcher()
    .then((value) => {
      setCachedWatchValue(key, value, ttlMs);
      return value;
    })
    .finally(() => {
      if (inflight.get(key) === promise) {
        inflight.delete(key);
      }
    });

  inflight.set(key, promise);
  return promise;
}

export function invalidateWatchCache(prefix?: string): void {
  if (!prefix) {
    cache.clear();
    inflight.clear();
    return;
  }
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
  for (const key of inflight.keys()) {
    if (key.startsWith(prefix)) inflight.delete(key);
  }
}
