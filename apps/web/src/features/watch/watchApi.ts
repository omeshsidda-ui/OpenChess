import { providerFetch } from '@/shared/data/provider-fetch';
import { getOrFetchWatch, WATCH_CACHE_TTL_MS } from './watchCache';
import {
  mergeAndDedupeStreamers,
  parseBroadcastDetail,
  parseBroadcastRound,
  parseBroadcastTop,
  parseTvChannelGamesNdjson,
  parseTvChannels,
} from './watchParsers';
import type {
  WatchBroadcastDetail,
  WatchBroadcastRoundDetail,
  WatchBroadcastSummary,
  WatchBroadcastTopSnapshot,
  WatchHubSnapshot,
  WatchPlayingNowItem,
  WatchStreamer,
  WatchTvChannelKey,
} from './watchTypes';

export const LICHESS_API_ORIGIN = 'https://lichess.org';
export const CHESSCOM_API_ORIGIN = 'https://api.chess.com';

async function fetchJsonViaProvider(
  url: string,
  signal?: AbortSignal,
): Promise<unknown> {
  const response = await providerFetch(url, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${new URL(url).hostname}`);
  }
  return response.json();
}

export function fetchBroadcastTop(options?: {
  force?: boolean;
  signal?: AbortSignal;
}): Promise<WatchBroadcastTopSnapshot> {
  return getOrFetchWatch(
    'broadcast:top',
    WATCH_CACHE_TTL_MS.broadcastTop,
    async () => {
      const raw = await fetchJsonViaProvider(
        `${LICHESS_API_ORIGIN}/api/broadcast/top`,
        options?.signal,
      );
      return parseBroadcastTop(raw);
    },
    { force: options?.force },
  );
}

export function fetchBroadcastDetail(
  tourId: string,
  options?: { force?: boolean; signal?: AbortSignal },
): Promise<WatchBroadcastDetail | null> {
  const cleanId = encodeURIComponent(tourId);
  return getOrFetchWatch(
    `broadcast:tour:${tourId}`,
    WATCH_CACHE_TTL_MS.broadcastDetail,
    async () => {
      const raw = await fetchJsonViaProvider(
        `${LICHESS_API_ORIGIN}/api/broadcast/${cleanId}`,
        options?.signal,
      );
      return parseBroadcastDetail(raw);
    },
    { force: options?.force },
  );
}

export function fetchBroadcastRound(
  roundId: string,
  options?: { force?: boolean; signal?: AbortSignal },
): Promise<WatchBroadcastRoundDetail | null> {
  const cleanId = encodeURIComponent(roundId);
  return getOrFetchWatch(
    `broadcast:round:${roundId}`,
    WATCH_CACHE_TTL_MS.broadcastRound,
    async () => {
      const raw = await fetchJsonViaProvider(
        `${LICHESS_API_ORIGIN}/api/broadcast/-/-/${cleanId}`,
        options?.signal,
      );
      return parseBroadcastRound(raw);
    },
    { force: options?.force },
  );
}

export function searchBroadcasts(
  query: string,
  signal?: AbortSignal,
): Promise<WatchBroadcastSummary[]> {
  const trimmed = query.trim();
  if (!trimmed) return Promise.resolve([]);
  return getOrFetchWatch(
    `broadcast:search:${trimmed.toLowerCase()}`,
    WATCH_CACHE_TTL_MS.broadcastSearch,
    async () => {
      const raw = await fetchJsonViaProvider(
        `${LICHESS_API_ORIGIN}/api/broadcast/search?q=${encodeURIComponent(trimmed)}`,
        signal,
      );
      const parsed = parseBroadcastTop({
        active:
          raw && typeof raw === 'object' && 'currentPageResults' in raw
            ? (raw as { currentPageResults?: unknown[] }).currentPageResults
            : [],
      });
      return [...parsed.live, ...parsed.upcoming];
    },
  );
}

export function fetchTvChannels(options?: {
  force?: boolean;
  signal?: AbortSignal;
}): Promise<WatchPlayingNowItem[]> {
  return getOrFetchWatch(
    'tv:channels',
    WATCH_CACHE_TTL_MS.tvChannels,
    async () => {
      const raw = await fetchJsonViaProvider(
        `${LICHESS_API_ORIGIN}/api/tv/channels`,
        options?.signal,
      );
      return parseTvChannels(raw);
    },
    { force: options?.force },
  );
}

export function fetchTvChannelGames(
  channel: WatchTvChannelKey,
  options?: { force?: boolean; signal?: AbortSignal },
): Promise<WatchPlayingNowItem[]> {
  return getOrFetchWatch(
    `tv:games:${channel}`,
    WATCH_CACHE_TTL_MS.tvGames,
    async () => {
      const response = await providerFetch(
        `${LICHESS_API_ORIGIN}/api/tv/${encodeURIComponent(channel)}?nb=10&opening=true`,
        {
          headers: { Accept: 'application/x-ndjson' },
          signal: options?.signal,
        },
      );
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} from lichess.org`);
      }
      const text = await response.text();
      return parseTvChannelGamesNdjson(text, channel);
    },
    { force: options?.force },
  );
}

export async function fetchLiveStreamers(options?: {
  force?: boolean;
  signal?: AbortSignal;
}): Promise<{ streamers: WatchStreamer[]; warning?: string }> {
  const [lichessRes, chessComRes] = await Promise.allSettled([
    getOrFetchWatch(
      'streamers:lichess',
      WATCH_CACHE_TTL_MS.streamers,
      () =>
        fetchJsonViaProvider(
          `${LICHESS_API_ORIGIN}/api/streamer/live`,
          options?.signal,
        ),
      { force: options?.force },
    ),
    getOrFetchWatch(
      'streamers:chesscom',
      WATCH_CACHE_TTL_MS.streamers,
      () =>
        fetchJsonViaProvider(
          `${CHESSCOM_API_ORIGIN}/pub/streamers`,
          options?.signal,
        ),
      { force: options?.force },
    ),
  ]);

  const lichessRaw =
    lichessRes.status === 'fulfilled' ? lichessRes.value : null;
  const chessComRaw =
    chessComRes.status === 'fulfilled' ? chessComRes.value : null;

  if (lichessRes.status === 'rejected' && chessComRes.status === 'rejected') {
    throw lichessRes.reason instanceof Error
      ? lichessRes.reason
      : new Error('Could not load live streamers.');
  }

  let warning: string | undefined;
  if (lichessRes.status === 'rejected') {
    warning = 'Lichess streamers unavailable right now.';
  } else if (chessComRes.status === 'rejected') {
    warning = 'Chess.com streamers unavailable right now.';
  }

  return {
    streamers: mergeAndDedupeStreamers(lichessRaw, chessComRaw),
    warning,
  };
}

export async function fetchGamePgnForReview(
  gameId: string,
  signal?: AbortSignal,
): Promise<string> {
  const cleanId = encodeURIComponent(gameId);
  const response = await providerFetch(
    `${LICHESS_API_ORIGIN}/game/export/${cleanId}?clocks=true&evals=false&opening=true`,
    {
      headers: { Accept: 'application/x-chess-pgn' },
      signal,
    },
  );
  if (!response.ok) {
    throw new Error(`Could not export game (${response.status}).`);
  }
  return response.text();
}

function formatError(reason: unknown): string {
  if (reason instanceof Error) return reason.message;
  return 'Request failed.';
}

/**
 * Hydrate the Watch Hub with partial-failure resilience:
 * - Lichess calls serialize safely through `providerFetch`
 * - Chess.com streamers load in parallel on their own origin queue
 * - A rate-limit or error on one section never breaks the others
 */
export async function fetchWatchHubSnapshot(options?: {
  force?: boolean;
  signal?: AbortSignal;
}): Promise<WatchHubSnapshot> {
  const [broadcastsRes, tvRes, streamersRes] = await Promise.allSettled([
    fetchBroadcastTop(options),
    fetchTvChannels(options),
    fetchLiveStreamers(options),
  ]);

  const errors: WatchHubSnapshot['errors'] = {};
  const broadcasts: WatchBroadcastTopSnapshot =
    broadcastsRes.status === 'fulfilled'
      ? broadcastsRes.value
      : ((errors.broadcasts = formatError(broadcastsRes.reason)),
        { live: [], upcoming: [], past: [], schedule: [] });

  const playingNow: WatchPlayingNowItem[] =
    tvRes.status === 'fulfilled'
      ? tvRes.value
      : ((errors.tv = formatError(tvRes.reason)), []);

  const streamers: WatchStreamer[] =
    streamersRes.status === 'fulfilled'
      ? streamersRes.value.streamers
      : ((errors.streamers = formatError(streamersRes.reason)), []);

  if (
    streamersRes.status === 'fulfilled' &&
    streamersRes.value.warning &&
    !errors.streamers
  ) {
    errors.streamers = streamersRes.value.warning;
  }

  return {
    broadcasts,
    playingNow,
    streamers,
    errors,
    fetchedAt: Date.now(),
  };
}
