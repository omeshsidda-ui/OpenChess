import { providerFetch } from '@/shared/data/provider-fetch';

export const STATS_PERFS = {
  rapid: 'Rapid',
  bullet: 'Bullet',
  blitz: 'Blitz',
  correspondence: 'Daily',
  classical: 'Classical',
  puzzle: 'Puzzles',
} as const;
export type StatsPerf = keyof typeof STATS_PERFS;
export type RatingPoint = { date: number; rating: number };
export type RatingHistory = Partial<Record<StatsPerf, RatingPoint[]>>;
export type PerfStats = {
  rating?: number;
  peak?: number;
  games?: number;
  win?: number;
  draw?: number;
  loss?: number;
};

type StatsResult<T> = { data: T | null; unavailable: boolean };
type CachedRequest<T> = {
  revision: string;
  pending?: Promise<StatsResult<T>>;
  data: T | null;
  expires: number;
};

const CACHE_TTL = 5 * 60_000;
const historyCache = new Map<string, CachedRequest<RatingHistory>>();
const perfCache = new Map<string, CachedRequest<PerfStats>>();

async function readStats<T>(
  username: string,
  endpoint: string,
  revision: string,
  cache: Map<string, CachedRequest<T>>,
  parse: (raw: unknown) => T,
): Promise<StatsResult<T>> {
  const user = username.toLowerCase();
  const key = user + '/' + endpoint;
  const existing = cache.get(key);
  if (existing?.revision === revision) {
    if (existing.pending) return existing.pending;
    if (existing.expires > Date.now()) {
      return { data: existing.data, unavailable: false };
    }
  }

  const record: CachedRequest<T> = {
    revision,
    data: existing?.data ?? null,
    expires: 0,
  };
  cache.set(key, record);
  if (cache.size > 64) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }

  record.pending = (async () => {
    try {
      const response = await providerFetch(
        'https://lichess.org/api/user/' +
          encodeURIComponent(user) +
          '/' +
          endpoint,
        { signal: AbortSignal.timeout(20_000) },
      );
      // Lichess can omit public performance stats for a category.
      if (response.status === 404 && endpoint.startsWith('perf/')) {
        record.data = null;
      } else {
        if (!response.ok) throw new Error('Lichess stats are unavailable.');
        record.data = parse(await response.json());
      }
      record.expires = Date.now() + CACHE_TTL;
      return { data: record.data, unavailable: false };
    } catch {
      return { data: record.data, unavailable: true };
    } finally {
      record.pending = undefined;
    }
  })();
  return record.pending;
}

function parseHistory(raw: unknown): RatingHistory {
  if (!Array.isArray(raw)) throw new Error('Invalid rating history.');
  const history: RatingHistory = {};
  for (const { name, points } of raw.filter(Boolean)) {
    const perf = (
      name === 'Puzzle' || name === 'Puzzles'
        ? 'puzzle'
        : String(name).toLowerCase()
    ) as StatsPerf;
    if (!Object.hasOwn(STATS_PERFS, perf) || !Array.isArray(points)) continue;
    history[perf] = points
      .flatMap((point: unknown) => {
        if (
          !Array.isArray(point) ||
          point.length !== 4 ||
          !point.every(Number.isInteger)
        )
          return [];
        const [year, month, day, rating] = point;
        const date = Date.UTC(year, month, day);
        return Number.isFinite(date) &&
          month >= 0 &&
          month < 12 &&
          day >= 1 &&
          day <= 31 &&
          rating > 0
          ? [{ date, rating }]
          : [];
      })
      .sort((a: RatingPoint, b: RatingPoint) => a.date - b.date);
  }
  return history;
}

function finite(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function parsePerf(raw: unknown): PerfStats {
  const payload = raw as {
    perf?: { glicko?: { rating?: unknown }; nb?: unknown };
    stat?: {
      highest?: { int?: unknown };
      count?: { all?: unknown; win?: unknown; draw?: unknown; loss?: unknown };
    };
  } | null;
  if (!payload?.perf && !payload?.stat)
    throw new Error('Invalid performance stats.');
  const rating = finite(payload.perf?.glicko?.rating);
  const count = payload.stat?.count;
  return {
    rating: rating === undefined ? undefined : Math.round(rating),
    peak: finite(payload.stat?.highest?.int),
    games: finite(count?.all) ?? finite(payload.perf?.nb),
    win: finite(count?.win),
    draw: finite(count?.draw),
    loss: finite(count?.loss),
  };
}

export function fetchRatingHistory(username: string, revision = '') {
  return readStats(
    username,
    'rating-history',
    revision,
    historyCache,
    parseHistory,
  );
}

export function fetchPerfStats(
  username: string,
  perf: StatsPerf,
  revision = '',
) {
  return readStats(username, 'perf/' + perf, revision, perfCache, parsePerf);
}
