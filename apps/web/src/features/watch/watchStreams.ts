import {
  OriginRateLimitError,
  assertOriginReady,
  recordOriginRateLimit,
} from '@/shared/data/provider-fetch';
import { LICHESS_API_ORIGIN } from './watchApi';
import { splitStreamedPgns } from './watchParsers';
import type { WatchTvChannelKey } from './watchTypes';

export interface TvFeaturedPayload {
  id: string;
  orientation?: 'white' | 'black';
  players: {
    color: 'white' | 'black';
    user?: { name?: string; title?: string; id?: string };
    rating?: number;
    seconds?: number;
  }[];
  fen: string;
}

export interface TvFenPayload {
  fen: string;
  lm?: string;
  wc?: number;
  bc?: number;
}

export type TvStreamEvent =
  { t: 'featured'; d: TvFeaturedPayload } | { t: 'fen'; d: TvFenPayload };

export interface LiveGameInitPayload {
  id: string;
  speed?: string;
  status?: { name?: string } | string;
  initialFen?: string;
  fen?: string;
  turns?: number;
  lastMove?: string;
  players?: {
    white?: {
      user?: { name?: string; title?: string; id?: string };
      rating?: number;
      aiLevel?: number;
    };
    black?: {
      user?: { name?: string; title?: string; id?: string };
      rating?: number;
      aiLevel?: number;
    };
  };
  clock?: { initial?: number; increment?: number };
  wc?: number;
  bc?: number;
  opening?: { eco?: string; name?: string };
}

export interface LiveGameMovePayload {
  fen: string;
  lm?: string;
  wc?: number;
  bc?: number;
  status?: { name?: string } | string;
  winner?: 'white' | 'black';
}

export interface WatchStreamHandle {
  close: () => void;
}

export interface StreamLifecycleCallbacks<TEvent> {
  onStatus?: (
    status: 'connecting' | 'live' | 'reconnecting' | 'error' | 'finished',
    message?: string,
  ) => void;
  onEvent: (event: TEvent) => void;
}

const RECONNECT_DELAYS_MS = [3_000, 6_000, 12_000] as const;

let activeController: AbortController | null = null;
let activeGeneration = 0;

/** Immediately abort any open Watch stream across the entire app. */
export function abortActiveWatchStream(): void {
  activeGeneration += 1;
  if (activeController) {
    activeController.abort();
    activeController = null;
  }
}

export function getActiveWatchStreamCountForTests(): number {
  return activeController && !activeController.signal.aborted ? 1 : 0;
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException
    ? error.name === 'AbortError'
    : error instanceof Error && error.name === 'AbortError';
}

/**
 * Open a single managed Lichess stream:
 * - Aborts any prior Watch stream first (strict 1-stream cap)
 * - Shares Lichess 429 cooldown via `assertOriginReady` / `recordOriginRateLimit`
 *   without occupying `providerFetch`'s serial queue (so REST & online moves stay fast)
 * - Bounded exponential backoff reconnect on transient drops (never on 429/4xx/abort)
 */
function openManagedLichessStream<TEvent>({
  url,
  accept,
  parseChunk,
  callbacks,
}: {
  url: string;
  accept: string;
  parseChunk: (
    chunkText: string,
    emit: (event: TEvent) => void,
    flush?: boolean,
  ) => void;
  callbacks: StreamLifecycleCallbacks<TEvent>;
}): WatchStreamHandle {
  abortActiveWatchStream();
  const generation = activeGeneration;
  const controller = new AbortController();
  activeController = controller;

  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let closed = false;

  const isCurrent = () =>
    !closed && generation === activeGeneration && !controller.signal.aborted;

  const clearReconnect = () => {
    if (reconnectTimer !== null) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  };

  const close = () => {
    closed = true;
    clearReconnect();
    if (activeController === controller) {
      activeController = null;
    }
    controller.abort();
  };

  const connect = async (attempt: number): Promise<void> => {
    if (!isCurrent()) return;
    callbacks.onStatus?.(attempt === 0 ? 'connecting' : 'reconnecting');

    try {
      assertOriginReady(LICHESS_API_ORIGIN);
    } catch (err) {
      if (!isCurrent()) return;
      callbacks.onStatus?.(
        'error',
        err instanceof Error ? err.message : 'Rate limited by Lichess.',
      );
      return;
    }

    let response: Response;
    try {
      response = await fetch(url, {
        headers: { Accept: accept },
        signal: controller.signal,
      });
    } catch (err) {
      if (!isCurrent() || isAbortError(err)) return;
      if (attempt < RECONNECT_DELAYS_MS.length) {
        callbacks.onStatus?.('reconnecting', 'Reconnecting to live stream…');
        reconnectTimer = setTimeout(() => {
          reconnectTimer = null;
          void connect(attempt + 1);
        }, RECONNECT_DELAYS_MS[attempt]);
      } else {
        callbacks.onStatus?.(
          'error',
          'Could not connect to Lichess live stream.',
        );
      }
      return;
    }

    if (!isCurrent()) {
      await response.body?.cancel().catch(() => {});
      return;
    }

    if (response.status === 429) {
      const until = recordOriginRateLimit(
        LICHESS_API_ORIGIN,
        response.headers.get('Retry-After'),
      );
      await response.body?.cancel().catch(() => {});
      const err = new OriginRateLimitError(Math.max(1000, until - Date.now()));
      callbacks.onStatus?.('error', err.message);
      return;
    }

    if (!response.ok || !response.body) {
      await response.body?.cancel().catch(() => {});
      if (response.status >= 400 && response.status < 500) {
        callbacks.onStatus?.(
          'error',
          `Stream unavailable (${response.status}).`,
        );
        return;
      }
      if (attempt < RECONNECT_DELAYS_MS.length) {
        callbacks.onStatus?.('reconnecting', 'Reconnecting to live stream…');
        reconnectTimer = setTimeout(() => {
          reconnectTimer = null;
          void connect(attempt + 1);
        }, RECONNECT_DELAYS_MS[attempt]);
      } else {
        callbacks.onStatus?.('error', `Stream failed (${response.status}).`);
      }
      return;
    }

    callbacks.onStatus?.('live');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    try {
      while (isCurrent()) {
        const { done, value } = await reader.read();
        if (!isCurrent()) break;
        if (done) {
          const tail = decoder.decode();
          if (tail) {
            parseChunk(
              tail,
              (ev) => {
                if (isCurrent()) callbacks.onEvent(ev);
              },
              true,
            );
          } else {
            parseChunk(
              '',
              (ev) => {
                if (isCurrent()) callbacks.onEvent(ev);
              },
              true,
            );
          }
          break;
        }
        const text = decoder.decode(value, { stream: true });
        if (text) {
          parseChunk(text, (ev) => {
            if (isCurrent()) callbacks.onEvent(ev);
          });
        }
      }
    } catch (err) {
      if (!isCurrent() || isAbortError(err)) return;
      if (attempt < RECONNECT_DELAYS_MS.length) {
        callbacks.onStatus?.('reconnecting', 'Connection lost, retrying…');
        reconnectTimer = setTimeout(() => {
          reconnectTimer = null;
          void connect(attempt + 1);
        }, RECONNECT_DELAYS_MS[attempt]);
      } else {
        callbacks.onStatus?.('error', 'Live stream disconnected.');
      }
      return;
    } finally {
      reader.releaseLock();
    }

    if (isCurrent()) {
      callbacks.onStatus?.('finished');
    }
  };

  void connect(0);
  return { close };
}

function createNdjsonChunkParser<TEvent>(
  onObject: (obj: unknown, emit: (event: TEvent) => void) => void,
) {
  let buffer = '';
  return (chunkText: string, emit: (event: TEvent) => void, flush = false) => {
    buffer += chunkText;
    const lines = buffer.split('\n');
    buffer = flush ? '' : (lines.pop() ?? '');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const parsed: unknown = JSON.parse(trimmed);
        onObject(parsed, emit);
      } catch {
        // Ignore malformed heartbeat/partial lines safely.
      }
    }
  };
}

export function streamTvChannel(
  channel: WatchTvChannelKey,
  callbacks: StreamLifecycleCallbacks<TvStreamEvent>,
): WatchStreamHandle {
  const parser = createNdjsonChunkParser<TvStreamEvent>((obj, emit) => {
    if (!obj || typeof obj !== 'object') return;
    const rec = obj as { t?: string; d?: unknown };
    if (rec.t === 'featured' && rec.d && typeof rec.d === 'object') {
      emit({ t: 'featured', d: rec.d as TvFeaturedPayload });
    } else if (rec.t === 'fen' && rec.d && typeof rec.d === 'object') {
      emit({ t: 'fen', d: rec.d as TvFenPayload });
    }
  });

  return openManagedLichessStream({
    url: `${LICHESS_API_ORIGIN}/api/tv/${encodeURIComponent(channel)}/feed`,
    accept: 'application/x-ndjson',
    parseChunk: parser,
    callbacks,
  });
}

export type LiveGameStreamEvent =
  | { kind: 'init'; data: LiveGameInitPayload }
  | { kind: 'move'; data: LiveGameMovePayload };

export function streamLiveGame(
  gameId: string,
  callbacks: StreamLifecycleCallbacks<LiveGameStreamEvent>,
): WatchStreamHandle {
  let receivedInit = false;
  const parser = createNdjsonChunkParser<LiveGameStreamEvent>((obj, emit) => {
    if (!obj || typeof obj !== 'object') return;
    const rec = obj as Record<string, unknown>;
    if (!receivedInit && typeof rec.id === 'string') {
      receivedInit = true;
      emit({ kind: 'init', data: rec as unknown as LiveGameInitPayload });
    } else if (typeof rec.fen === 'string') {
      emit({ kind: 'move', data: rec as unknown as LiveGameMovePayload });
    }
  });

  return openManagedLichessStream({
    url: `${LICHESS_API_ORIGIN}/api/stream/game/${encodeURIComponent(gameId)}`,
    accept: 'application/x-ndjson',
    parseChunk: parser,
    callbacks,
  });
}

export function streamBroadcastRoundPgn(
  roundId: string,
  callbacks: StreamLifecycleCallbacks<string>,
): WatchStreamHandle {
  let buffer = '';
  const parseChunk = (
    chunkText: string,
    emit: (pgn: string) => void,
    flush = false,
  ) => {
    buffer += chunkText;
    const { complete, remainder } = splitStreamedPgns(buffer);
    buffer = remainder;
    for (const pgn of complete) {
      emit(pgn);
    }
    if (flush && buffer.trim().startsWith('[Event ')) {
      emit(buffer.trim());
      buffer = '';
    }
  };

  return openManagedLichessStream({
    url: `${LICHESS_API_ORIGIN}/api/stream/broadcast/round/${encodeURIComponent(roundId)}.pgn`,
    accept: 'application/x-chess-pgn',
    parseChunk,
    callbacks,
  });
}
