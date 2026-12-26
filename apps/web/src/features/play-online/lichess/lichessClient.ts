import {
  OriginRateLimitError,
  assertOriginReady,
  recordOriginRateLimit,
} from '@/shared/data/provider-fetch';
import { LICHESS_ORIGIN } from './lichessAuth';

export type LichessColorPreference = 'random' | 'white' | 'black';

export type LichessGameStatus =
  | 'created'
  | 'started'
  | 'aborted'
  | 'mate'
  | 'resign'
  | 'stalemate'
  | 'timeout'
  | 'draw'
  | 'outoftime'
  | 'cheat'
  | 'noStart'
  | 'unknownFinish'
  | 'variantEnd';

export interface LichessSeekPoolPreset {
  id: '10+0' | '10+5' | '15+10' | '30+0' | '30+20';
  label: string;
  speed: 'rapid' | 'classical';
  timeMinutes: number;
  incrementSeconds: number;
}

export const LICHESS_SEEK_POOLS: readonly LichessSeekPoolPreset[] = [
  {
    id: '10+0',
    label: '10+0 Rapid',
    speed: 'rapid',
    timeMinutes: 10,
    incrementSeconds: 0,
  },
  {
    id: '10+5',
    label: '10+5 Rapid',
    speed: 'rapid',
    timeMinutes: 10,
    incrementSeconds: 5,
  },
  {
    id: '15+10',
    label: '15+10 Rapid',
    speed: 'rapid',
    timeMinutes: 15,
    incrementSeconds: 10,
  },
  {
    id: '30+0',
    label: '30+0 Classical',
    speed: 'classical',
    timeMinutes: 30,
    incrementSeconds: 0,
  },
  {
    id: '30+20',
    label: '30+20 Classical',
    speed: 'classical',
    timeMinutes: 30,
    incrementSeconds: 20,
  },
];

export interface LichessGamePlayer {
  id?: string;
  name?: string;
  title?: string;
  rating?: number;
  provisional?: boolean;
  aiLevel?: number;
}

export interface LichessGameStateEvent {
  type: 'gameState';
  moves: string;
  wtime: number;
  btime: number;
  winc: number;
  binc: number;
  status: LichessGameStatus;
  winner?: 'white' | 'black';
  wdraw?: boolean;
  bdraw?: boolean;
  wtakeback?: boolean;
  btakeback?: boolean;
  expiration?: {
    idleMillis: number;
    millisToMove: number;
  };
}

export interface LichessGameFullEvent {
  type: 'gameFull';
  id: string;
  variant: { key: string; name: string; short?: string };
  speed: string;
  perf?: { name: string };
  rated: boolean;
  createdAt: number;
  white: LichessGamePlayer;
  black: LichessGamePlayer;
  initialFen: string;
  clock?: { initial: number; increment: number };
  state: LichessGameStateEvent;
}

export interface LichessChatLineEvent {
  type: 'chatLine';
  room: 'player' | 'spectator';
  username: string;
  text: string;
}

export interface LichessOpponentGoneEvent {
  type: 'opponentGone';
  gone: boolean;
  claimWinInSeconds?: number;
}

export type LichessGameStreamEvent =
  | LichessGameFullEvent
  | LichessGameStateEvent
  | LichessChatLineEvent
  | LichessOpponentGoneEvent;

export interface LichessChallenge {
  id: string;
  url: string;
  status: 'created' | 'offline' | 'canceled' | 'declined' | 'accepted';
  challenger?: {
    id: string;
    name: string;
    title?: string;
    rating?: number;
    provisional?: boolean;
  };
  destUser?: {
    id: string;
    name: string;
    title?: string;
    rating?: number;
    provisional?: boolean;
  };
  variant: { key: string; name: string; short?: string };
  rated: boolean;
  speed: string;
  timeControl?: {
    type: 'clock' | 'correspondence' | 'unlimited';
    limit?: number;
    increment?: number;
    show?: string;
  };
  color: LichessColorPreference;
  finalColor?: 'white' | 'black';
}

export interface LichessEventGameRef {
  fullId?: string;
  gameId: string;
  id?: string;
  fen?: string;
  color?: 'white' | 'black';
  lastMove?: string;
  source?: string;
  status?: { id: number; name: string };
  variant?: { key: string; name: string };
  speed?: string;
  perf?: string;
  rated?: boolean;
  hasMoved?: boolean;
  opponent?: {
    id?: string;
    username: string;
    rating?: number;
    ai?: number;
  };
  isMyTurn?: boolean;
  secondsLeft?: number;
}

export type LichessAccountEvent =
  | { type: 'gameStart'; game: LichessEventGameRef }
  | { type: 'gameFinish'; game: LichessEventGameRef }
  | { type: 'challenge'; challenge: LichessChallenge }
  | { type: 'challengeCanceled'; challenge: LichessChallenge }
  | { type: 'challengeDeclined'; challenge: LichessChallenge };

export class LichessApiError extends Error {
  readonly status: number;
  readonly retryAfterMs?: number;

  constructor(
    message: string,
    status: number,
    options?: { retryAfterMs?: number },
  ) {
    super(message);
    this.name = 'LichessApiError';
    this.status = status;
    this.retryAfterMs = options?.retryAfterMs;
  }
}

export interface LichessRequestOptions {
  signal?: AbortSignal;
  fetchFn?: typeof fetch;
}

function makeAbortError(): DOMException {
  return new DOMException('The operation was aborted.', 'AbortError');
}

function throwIfAborted(signal?: AbortSignal): void {
  if (!signal?.aborted) return;
  if (typeof signal.throwIfAborted === 'function') {
    signal.throwIfAborted();
  }
  throw makeAbortError();
}

function waitWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(makeAbortError());
  return new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(makeAbortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function readApiErrorMessage(response: Response): Promise<string> {
  try {
    const text = await response.text();
    if (!text) return `Lichess request failed (${response.status}).`;
    const parsed = JSON.parse(text) as { error?: string; global?: string[] };
    if (typeof parsed.error === 'string' && parsed.error) return parsed.error;
    if (Array.isArray(parsed.global) && parsed.global.length) {
      return parsed.global.join(' ');
    }
    return text;
  } catch {
    return `Lichess request failed (${response.status}).`;
  }
}

/**
 * Direct non-queued Lichess API fetch.
 * Intentionally bypasses providerFetch's serial queue lock so long-lived streams never
 * block moves or account requests, while still sharing the 429 cooldown state.
 */
async function lichessFetch(
  pathOrUrl: string,
  options: {
    token?: string;
    method?: string;
    headers?: Record<string, string>;
    body?: BodyInit;
    signal?: AbortSignal;
    fetchFn?: typeof fetch;
  } = {},
): Promise<Response> {
  throwIfAborted(options.signal);
  const url = pathOrUrl.startsWith('http')
    ? pathOrUrl
    : `${LICHESS_ORIGIN}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
  const { origin } = new URL(url);
  try {
    assertOriginReady(origin);
  } catch (error) {
    if (error instanceof OriginRateLimitError) {
      throw new LichessApiError(
        'Too many requests to Lichess. Try again in a minute.',
        429,
        { retryAfterMs: error.retryAfterMs },
      );
    }
    throw error;
  }

  const headers = new Headers(options.headers);
  if (options.token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${options.token}`);
  }

  const fetchFn = options.fetchFn ?? globalThis.fetch;
  const response = await fetchFn(url, {
    method: options.method ?? 'GET',
    headers,
    body: options.body,
    signal: options.signal,
  }).catch((error: unknown) => {
    if (options.signal?.aborted) throw makeAbortError();
    if (error instanceof TypeError) {
      throw new LichessApiError(
        'Could not reach Lichess. Check your connection.',
        0,
      );
    }
    throw error;
  });

  if (response.status === 429) {
    const until = recordOriginRateLimit(
      origin,
      response.headers.get('Retry-After'),
    );
    await response.body?.cancel().catch(() => {});
    throw new LichessApiError(
      'Too many requests to Lichess. Try again in a minute.',
      429,
      { retryAfterMs: Math.max(0, until - Date.now()) },
    );
  }

  return response;
}

async function lichessJsonRequest<T>(
  path: string,
  options: {
    token: string;
    method?: 'GET' | 'POST' | 'DELETE';
    headers?: Record<string, string>;
    body?: BodyInit;
    signal?: AbortSignal;
    fetchFn?: typeof fetch;
  },
): Promise<T> {
  const response = await lichessFetch(path, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...options.headers,
    },
  });
  if (!response.ok) {
    const message = await readApiErrorMessage(response);
    throw new LichessApiError(message, response.status);
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : { ok: true }) as T;
}

export interface StreamNdjsonOptions<T> {
  token?: string;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: BodyInit;
  signal?: AbortSignal;
  fetchFn?: typeof fetch;
  onEvent: (event: T) => void;
  onConnect?: () => void;
  onDisconnect?: (error: unknown, retryInMs: number) => void;
  reconnect?: boolean;
  retryRateLimit?: boolean;
  baseBackoffMs?: number;
  maxBackoffMs?: number;
  maxRetries?: number;
  inactivityTimeoutMs?: number;
}

async function readWithTimeout(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  timeoutMs?: number,
): Promise<ReadableStreamReadResult<Uint8Array>> {
  if (!timeoutMs || !Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    return reader.read();
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      reader.read(),
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          void reader.cancel().catch(() => {});
          reject(new LichessApiError('Lichess stream timed out.', 0));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/**
 * Streams ND-JSON events using ReadableStream + TextDecoder line buffering.
 * Ignores empty keep-alive newlines (Lichess emits "\n" every ~7s) and reconnects
 * with exponential backoff on unexpected disconnects when `reconnect: true`.
 */
export async function streamNdjson<T>(
  pathOrUrl: string,
  options: StreamNdjsonOptions<T>,
): Promise<void> {
  const reconnect = options.reconnect ?? false;
  const retryRateLimit = options.retryRateLimit ?? false;
  const baseBackoffMs = options.baseBackoffMs ?? 1000;
  const maxBackoffMs = options.maxBackoffMs ?? 30_000;
  const maxRetries = options.maxRetries ?? (reconnect ? Infinity : 0);

  let attempt = 0;

  while (true) {
    throwIfAborted(options.signal);
    let streamDone = false;
    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

    try {
      const response = await lichessFetch(pathOrUrl, {
        token: options.token,
        method: options.method ?? 'GET',
        headers: {
          Accept: 'application/x-ndjson',
          ...options.headers,
        },
        body: options.body,
        signal: options.signal,
        fetchFn: options.fetchFn,
      });

      if (!response.ok) {
        const message = await readApiErrorMessage(response);
        throw new LichessApiError(message, response.status);
      }

      options.onConnect?.();
      attempt = 0;

      if (!response.body) {
        const text = await response.text();
        for (const rawLine of text.split('\n')) {
          throwIfAborted(options.signal);
          const trimmed = rawLine.trim();
          if (!trimmed) continue;
          options.onEvent(JSON.parse(trimmed) as T);
        }
        streamDone = true;
      } else {
        reader = response.body.getReader();
        const activeReader = reader;
        const onAbort = () => {
          void activeReader.cancel().catch(() => {});
        };
        options.signal?.addEventListener('abort', onAbort, { once: true });
        const decoder = new TextDecoder();
        let buffer = '';

        try {
          while (true) {
            throwIfAborted(options.signal);
            const { value, done } = await readWithTimeout(
              reader,
              options.inactivityTimeoutMs,
            );
            if (done) {
              streamDone = true;
              break;
            }
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';
            for (const rawLine of lines) {
              throwIfAborted(options.signal);
              const trimmed = rawLine.trim();
              if (!trimmed) continue; // Ignore 7s empty keep-alive lines.
              options.onEvent(JSON.parse(trimmed) as T);
            }
          }

          const trailing = (buffer + decoder.decode()).trim();
          if (trailing) {
            throwIfAborted(options.signal);
            options.onEvent(JSON.parse(trailing) as T);
          }
        } finally {
          options.signal?.removeEventListener('abort', onAbort);
        }
      }

      throwIfAborted(options.signal);
      if (!reconnect) {
        return;
      }
      // Server closed a persistent stream unexpectedly; retry with backoff.
      throw new LichessApiError('Lichess stream closed unexpectedly.', 0);
    } catch (error) {
      if (
        options.signal?.aborted ||
        (error instanceof Error && error.name === 'AbortError')
      ) {
        throw makeAbortError();
      }
      // Do not retry 4xx client/auth rejections (only retry 429 when opted in for live streams).
      if (
        error instanceof LichessApiError &&
        error.status >= 400 &&
        error.status < 500 &&
        !(error.status === 429 && retryRateLimit)
      ) {
        throw error;
      }
      if (!reconnect || attempt >= maxRetries) {
        throw error;
      }
      const backoffMs = Math.min(maxBackoffMs, baseBackoffMs * 2 ** attempt);
      const delayMs =
        error instanceof LichessApiError && error.status === 429
          ? Math.max(backoffMs, error.retryAfterMs ?? 60_000)
          : backoffMs;
      attempt += 1;
      options.onDisconnect?.(error, delayMs);
      await waitWithAbort(delayMs, options.signal);
    } finally {
      if (reader) {
        if (!streamDone) {
          try {
            await reader.cancel();
          } catch {
            /* Ignore cancellation errors. */
          }
        }
        try {
          reader.releaseLock();
        } catch {
          /* Ignore release errors. */
        }
      }
    }
  }
}

export interface StreamCallbacks<T> {
  onEvent: (event: T) => void;
  onConnect?: () => void;
  onDisconnect?: (error: unknown, retryInMs: number) => void;
}

export interface StreamRetryOptions extends LichessRequestOptions {
  reconnect?: boolean;
  retryRateLimit?: boolean;
  baseBackoffMs?: number;
  maxBackoffMs?: number;
  maxRetries?: number;
  inactivityTimeoutMs?: number;
}

const DEFAULT_STREAM_INACTIVITY_TIMEOUT_MS = 25_000;

/** Stream incoming account events (`gameStart`, `gameFinish`, `challenge`, etc.). */
export function streamEvents(
  token: string,
  callbacks: StreamCallbacks<LichessAccountEvent>,
  options: StreamRetryOptions = {},
): Promise<void> {
  const reconnect = options.reconnect ?? true;
  return streamNdjson<LichessAccountEvent>('/api/stream/event', {
    token,
    reconnect,
    baseBackoffMs: options.baseBackoffMs,
    maxBackoffMs: options.maxBackoffMs,
    maxRetries: options.maxRetries,
    inactivityTimeoutMs:
      options.inactivityTimeoutMs ??
      (reconnect ? DEFAULT_STREAM_INACTIVITY_TIMEOUT_MS : undefined),
    signal: options.signal,
    fetchFn: options.fetchFn,
    onEvent: callbacks.onEvent,
    onConnect: callbacks.onConnect,
    onDisconnect: callbacks.onDisconnect,
  });
}

export interface CreateSeekParams {
  rated?: boolean;
  time: number; // Initial clock in minutes (Rapid/Classical pools, e.g. 10, 15, 30)
  increment: number; // Increment in seconds
  variant?: 'standard';
  color?: LichessColorPreference;
  ratingRange?: string;
}

/**
 * Open a Board API matchmaking seek (`POST /api/board/seek`).
 * Stays open until matched (stream closes) or `options.signal` is aborted (cancels seek).
 */
export async function createSeek(
  token: string,
  params: CreateSeekParams,
  options: LichessRequestOptions & { onKeepAlive?: () => void } = {},
): Promise<void> {
  const form = new URLSearchParams({
    rated: String(params.rated ?? true),
    time: String(params.time),
    increment: String(params.increment),
    variant: params.variant ?? 'standard',
    color: params.color ?? 'random',
  });
  if (params.ratingRange) {
    form.set('ratingRange', params.ratingRange);
  }
  await streamNdjson<unknown>('/api/board/seek', {
    token,
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
    reconnect: false,
    signal: options.signal,
    fetchFn: options.fetchFn,
    onEvent: () => {
      options.onKeepAlive?.();
    },
  });
}

export interface ChallengeClockParams {
  limitSeconds?: number;
  incrementSeconds?: number;
  days?: number;
  rated?: boolean;
  color?: LichessColorPreference;
  name?: string;
}

export interface OpenChallengeResponse {
  challenge: LichessChallenge;
  urlWhite?: string;
  urlBlack?: string;
}

/** Create an open "Play a Friend" challenge link (`POST /api/challenge/open`). */
export function createOpenChallenge(
  token: string,
  params: ChallengeClockParams = {},
  options: LichessRequestOptions = {},
): Promise<OpenChallengeResponse> {
  const form = new URLSearchParams({
    rated: String(params.rated ?? false),
    variant: 'standard',
  });
  if (typeof params.limitSeconds === 'number') {
    form.set('clock.limit', String(params.limitSeconds));
    form.set('clock.increment', String(params.incrementSeconds ?? 0));
  } else if (typeof params.days === 'number') {
    form.set('days', String(params.days));
  }
  if (params.name) {
    form.set('name', params.name);
  }
  return lichessJsonRequest<OpenChallengeResponse>('/api/challenge/open', {
    token,
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
    signal: options.signal,
    fetchFn: options.fetchFn,
  });
}

/** Challenge a specific Lichess user (`POST /api/challenge/{username}`). */
export function createUserChallenge(
  token: string,
  username: string,
  params: ChallengeClockParams = {},
  options: LichessRequestOptions = {},
): Promise<{ challenge: LichessChallenge }> {
  const cleanUser = username.trim();
  if (!cleanUser) {
    return Promise.reject(
      new LichessApiError('Enter a Lichess username.', 400),
    );
  }
  const form = new URLSearchParams({
    rated: String(params.rated ?? false),
    variant: 'standard',
    color: params.color ?? 'random',
  });
  if (typeof params.limitSeconds === 'number') {
    form.set('clock.limit', String(params.limitSeconds));
    form.set('clock.increment', String(params.incrementSeconds ?? 0));
  } else if (typeof params.days === 'number') {
    form.set('days', String(params.days));
  }
  return lichessJsonRequest<{ challenge: LichessChallenge }>(
    `/api/challenge/${encodeURIComponent(cleanUser)}`,
    {
      token,
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: options.signal,
      fetchFn: options.fetchFn,
    },
  );
}

export function acceptChallenge(
  token: string,
  challengeId: string,
  options: LichessRequestOptions = {},
): Promise<{ ok: boolean }> {
  return lichessJsonRequest<{ ok: boolean }>(
    `/api/challenge/${encodeURIComponent(challengeId)}/accept`,
    {
      token,
      method: 'POST',
      signal: options.signal,
      fetchFn: options.fetchFn,
    },
  );
}

export type DeclineChallengeReason =
  | 'generic'
  | 'later'
  | 'tooFast'
  | 'tooSlow'
  | 'timeControl'
  | 'rated'
  | 'casual'
  | 'standard'
  | 'variant'
  | 'noBot'
  | 'onlyBot';

export function declineChallenge(
  token: string,
  challengeId: string,
  reason: DeclineChallengeReason = 'generic',
  options: LichessRequestOptions = {},
): Promise<{ ok: boolean }> {
  const form = new URLSearchParams({ reason });
  return lichessJsonRequest<{ ok: boolean }>(
    `/api/challenge/${encodeURIComponent(challengeId)}/decline`,
    {
      token,
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: options.signal,
      fetchFn: options.fetchFn,
    },
  );
}

export function cancelChallenge(
  token: string,
  challengeId: string,
  options: LichessRequestOptions = {},
): Promise<{ ok: boolean }> {
  return lichessJsonRequest<{ ok: boolean }>(
    `/api/challenge/${encodeURIComponent(challengeId)}/cancel`,
    {
      token,
      method: 'POST',
      signal: options.signal,
      fetchFn: options.fetchFn,
    },
  );
}

/** Stream live state (`gameFull` & `gameState` events) for a specific Board API game. */
export function streamGame(
  token: string,
  gameId: string,
  callbacks: StreamCallbacks<LichessGameStreamEvent>,
  options: StreamRetryOptions = {},
): Promise<void> {
  const reconnect = options.reconnect ?? true;
  return streamNdjson<LichessGameStreamEvent>(
    `/api/board/game/stream/${encodeURIComponent(gameId)}`,
    {
      token,
      reconnect,
      retryRateLimit: options.retryRateLimit ?? reconnect,
      baseBackoffMs: options.baseBackoffMs,
      maxBackoffMs: options.maxBackoffMs,
      maxRetries: options.maxRetries,
      inactivityTimeoutMs:
        options.inactivityTimeoutMs ??
        (reconnect ? DEFAULT_STREAM_INACTIVITY_TIMEOUT_MS : undefined),
      signal: options.signal,
      fetchFn: options.fetchFn,
      onEvent: callbacks.onEvent,
      onConnect: callbacks.onConnect,
      onDisconnect: callbacks.onDisconnect,
    },
  );
}

export function makeBoardMove(
  token: string,
  gameId: string,
  uci: string,
  options: LichessRequestOptions & { offeringDraw?: boolean } = {},
): Promise<{ ok: boolean }> {
  const query = options.offeringDraw ? '?offeringDraw=true' : '';
  return lichessJsonRequest<{ ok: boolean }>(
    `/api/board/game/${encodeURIComponent(gameId)}/move/${encodeURIComponent(uci)}${query}`,
    {
      token,
      method: 'POST',
      signal: options.signal,
      fetchFn: options.fetchFn,
    },
  );
}

export function resignBoardGame(
  token: string,
  gameId: string,
  options: LichessRequestOptions = {},
): Promise<{ ok: boolean }> {
  return lichessJsonRequest<{ ok: boolean }>(
    `/api/board/game/${encodeURIComponent(gameId)}/resign`,
    {
      token,
      method: 'POST',
      signal: options.signal,
      fetchFn: options.fetchFn,
    },
  );
}

export function abortBoardGame(
  token: string,
  gameId: string,
  options: LichessRequestOptions = {},
): Promise<{ ok: boolean }> {
  return lichessJsonRequest<{ ok: boolean }>(
    `/api/board/game/${encodeURIComponent(gameId)}/abort`,
    {
      token,
      method: 'POST',
      signal: options.signal,
      fetchFn: options.fetchFn,
    },
  );
}

export function respondDrawOffer(
  token: string,
  gameId: string,
  accept: boolean,
  options: LichessRequestOptions = {},
): Promise<{ ok: boolean }> {
  return lichessJsonRequest<{ ok: boolean }>(
    `/api/board/game/${encodeURIComponent(gameId)}/draw/${accept ? 'yes' : 'no'}`,
    {
      token,
      method: 'POST',
      signal: options.signal,
      fetchFn: options.fetchFn,
    },
  );
}

export function claimBoardVictory(
  token: string,
  gameId: string,
  options: LichessRequestOptions = {},
): Promise<{ ok: boolean }> {
  return lichessJsonRequest<{ ok: boolean }>(
    `/api/board/game/${encodeURIComponent(gameId)}/claim-victory`,
    {
      token,
      method: 'POST',
      signal: options.signal,
      fetchFn: options.fetchFn,
    },
  );
}
