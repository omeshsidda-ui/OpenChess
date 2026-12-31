import {
  OriginRateLimitError,
  assertOriginReady,
  recordOriginRateLimit,
} from '@/shared/data/provider-fetch';

export const LICHESS_ORIGIN = 'https://lichess.org';
const LICHESS_DEFAULT_CLIENT_ID = 'openchess';
const LICHESS_OAUTH_SCOPE = 'board:play follow:read';

export function hasLichessScope(
  scope: string | null | undefined,
  needed: string,
): boolean {
  if (!scope) return false;
  return scope.split(/\s+/).includes(needed);
}

const AUTH_STORAGE_KEY = 'openchess-lichess-auth';
const PROFILE_STORAGE_KEY = 'openchess-lichess-profile';
const PKCE_STORAGE_KEY = 'openchess-lichess-pkce';
const PKCE_TTL_MS = 15 * 60 * 1000;

export interface LichessAuthToken {
  accessToken: string;
  tokenType: string;
  scope: string;
  expiresAt: number | null;
  createdAt: number;
}

export interface LichessPerf {
  rating: number;
  games: number;
  prog: number;
  prov?: boolean;
  rd?: number;
}

export interface LichessPerfs {
  rapid?: LichessPerf;
  blitz?: LichessPerf;
  classical?: LichessPerf;
  bullet?: LichessPerf;
  correspondence?: LichessPerf;
  puzzle?: LichessPerf;
}

export interface LichessFollowedUser {
  id: string;
  username: string;
  title?: string;
  online?: boolean;
  playing?: boolean;
  seenAt?: number;
}

export interface LichessAccountCount {
  all: number;
  win: number;
  loss: number;
  draw: number;
  playing?: number;
  rated?: number;
}

export interface LichessAccountProfile {
  id: string;
  username: string;
  title?: string;
  url?: string;
  createdAt?: number;
  country?: string;
  firstName?: string;
  lastName?: string;
  perfs: LichessPerfs;
  count: LichessAccountCount;
  fetchedAt: number;
}

export interface LichessNowPlayingGame {
  fullId: string;
  gameId: string;
  fen: string;
  color: 'white' | 'black';
  lastMove?: string;
  source?: string;
  status: { id: number; name: string };
  variant: { key: string; name: string };
  speed: string;
  perf: string;
  rated: boolean;
  hasMoved: boolean;
  opponent: {
    id?: string;
    username: string;
    rating?: number;
    ai?: number;
  };
  isMyTurn: boolean;
  secondsLeft?: number;
}

export interface LichessStoredSession {
  token: LichessAuthToken;
  profile: LichessAccountProfile | null;
}

interface PendingPkceTransaction {
  state: string;
  codeVerifier: string;
  redirectUri: string;
  clientId: string;
  scope: string;
  createdAt: number;
}

export class LichessAuthError extends Error {
  readonly status?: number;
  readonly code?: string;

  constructor(message: string, options?: { status?: number; code?: string }) {
    super(message);
    this.name = 'LichessAuthError';
    this.status = options?.status;
    this.code = options?.code;
  }
}

export interface LocationLike {
  origin?: string;
  pathname?: string;
  search?: string;
  hash?: string;
  href?: string;
  assign?: (url: string) => void;
}

export interface HistoryLike {
  replaceState: (
    data: unknown,
    unused: string,
    url?: string | URL | null,
  ) => void;
}

function getStorage(kind: 'local' | 'session'): Storage | null {
  try {
    const store =
      kind === 'local' ? globalThis.localStorage : globalThis.sessionStorage;
    return store ?? null;
  } catch {
    return null;
  }
}

function readJson<T>(store: Storage | null, key: string): T | null {
  if (!store) return null;
  try {
    const raw = store.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(store: Storage | null, key: string, value: unknown): void {
  if (!store) return;
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {
    /* Ignore storage quota or private-browsing errors. */
  }
}

function removeKey(store: Storage | null, key: string): void {
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    /* Ignore storage removal errors. */
  }
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function generateRandomBase64Url(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

/** Generate a fresh RFC 7636 PKCE verifier and SHA-256 S256 challenge using Web Crypto. */
export async function createPkcePair(): Promise<{
  codeVerifier: string;
  codeChallenge: string;
}> {
  const codeVerifier = generateRandomBase64Url(48);
  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(codeVerifier),
  );
  const codeChallenge = base64UrlEncode(new Uint8Array(digest));
  return { codeVerifier, codeChallenge };
}

/**
 * Compute redirect_uri dynamically from current origin + pathname (stripping query & hash)
 * so OAuth works seamlessly on localhost, Vercel previews, and /OpenChess/ subpaths.
 */
export function computeRedirectUri(locationLike?: LocationLike): string {
  const loc =
    locationLike ??
    (typeof window !== 'undefined' ? window.location : undefined);
  if (!loc) {
    throw new LichessAuthError(
      'Cannot determine redirect_uri outside a browser location.',
    );
  }
  if (loc.href) {
    const parsed = new URL(loc.href);
    return `${parsed.origin}${parsed.pathname}`;
  }
  const origin = loc.origin ?? '';
  const pathname = loc.pathname ?? '/';
  if (!origin || origin === 'null') {
    throw new LichessAuthError('Cannot determine redirect_uri origin.');
  }
  const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${origin}${normalizedPath}`;
}

function savePendingPkce(pending: PendingPkceTransaction): void {
  const session = getStorage('session');
  const local = getStorage('local');
  writeJson(session, PKCE_STORAGE_KEY, pending);
  // Keep a fallback in localStorage in case mobile browsers or tests do not share sessionStorage.
  writeJson(local, PKCE_STORAGE_KEY, pending);
}

function isValidPendingPkce(value: unknown): value is PendingPkceTransaction {
  if (!value || typeof value !== 'object') return false;
  const p = value as Partial<PendingPkceTransaction>;
  return (
    typeof p.state === 'string' &&
    p.state.length > 0 &&
    typeof p.codeVerifier === 'string' &&
    p.codeVerifier.length > 0 &&
    typeof p.redirectUri === 'string' &&
    p.redirectUri.length > 0 &&
    typeof p.clientId === 'string' &&
    p.clientId.length > 0 &&
    typeof p.scope === 'string' &&
    typeof p.createdAt === 'number' &&
    Number.isFinite(p.createdAt)
  );
}

function consumePendingPkce(
  expectedState?: string | null,
  onlyClearIfStateMatches = false,
): PendingPkceTransaction | null {
  const session = getStorage('session');
  const local = getStorage('local');
  const raw =
    readJson<unknown>(session, PKCE_STORAGE_KEY) ??
    readJson<unknown>(local, PKCE_STORAGE_KEY);
  const valid = isValidPendingPkce(raw) ? raw : null;
  if (onlyClearIfStateMatches && valid && valid.state !== expectedState) {
    return null;
  }
  removeKey(session, PKCE_STORAGE_KEY);
  removeKey(local, PKCE_STORAGE_KEY);
  if (!valid) return null;
  if (Date.now() - valid.createdAt > PKCE_TTL_MS) {
    return null;
  }
  return valid;
}

function clearPendingPkce(): void {
  removeKey(getStorage('session'), PKCE_STORAGE_KEY);
  removeKey(getStorage('local'), PKCE_STORAGE_KEY);
}

function buildAuthorizationUrl(params: {
  clientId?: string;
  redirectUri: string;
  codeChallenge: string;
  state: string;
  scope?: string;
}): string {
  const query = new URLSearchParams({
    response_type: 'code',
    client_id: params.clientId ?? LICHESS_DEFAULT_CLIENT_ID,
    redirect_uri: params.redirectUri,
    scope: params.scope ?? LICHESS_OAUTH_SCOPE,
    code_challenge_method: 'S256',
    code_challenge: params.codeChallenge,
    state: params.state,
  });
  return `${LICHESS_ORIGIN}/oauth?${query.toString()}`;
}

export interface BeginLichessLoginOptions {
  clientId?: string;
  scope?: string;
  location?: LocationLike;
  redirect?: boolean;
  navigate?: (url: string) => void;
}

/** Start OAuth 2.0 PKCE flow and navigate to Lichess authorization screen. */
export async function beginLichessLogin(
  options: BeginLichessLoginOptions = {},
): Promise<{ url: string; state: string; redirectUri: string }> {
  const clientId = options.clientId ?? LICHESS_DEFAULT_CLIENT_ID;
  const scope = options.scope ?? LICHESS_OAUTH_SCOPE;
  const redirectUri = computeRedirectUri(options.location);
  const { codeVerifier, codeChallenge } = await createPkcePair();
  const state = generateRandomBase64Url(24);

  savePendingPkce({
    state,
    codeVerifier,
    redirectUri,
    clientId,
    scope,
    createdAt: Date.now(),
  });

  const url = buildAuthorizationUrl({
    clientId,
    redirectUri,
    codeChallenge,
    state,
    scope,
  });

  if (options.redirect !== false) {
    if (options.navigate) {
      options.navigate(url);
    } else if (options.location?.assign) {
      options.location.assign(url);
    } else if (typeof window !== 'undefined' && window.location?.assign) {
      window.location.assign(url);
    }
  }

  return { url, state, redirectUri };
}

export function parseOAuthCallbackParams(search?: string): {
  code: string | null;
  state: string | null;
  error: string | null;
  errorDescription: string | null;
} {
  const raw =
    search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const params = new URLSearchParams(raw.startsWith('?') ? raw.slice(1) : raw);
  return {
    code: params.get('code'),
    state: params.get('state'),
    error: params.get('error'),
    errorDescription: params.get('error_description'),
  };
}

function stripOAuthCallbackParamsFromUrl(
  locationLike?: LocationLike,
  historyLike?: HistoryLike,
): void {
  const loc =
    locationLike ??
    (typeof window !== 'undefined' ? window.location : undefined);
  const hist =
    historyLike ?? (typeof window !== 'undefined' ? window.history : undefined);
  if (!loc || !hist?.replaceState) return;
  try {
    const rawSearch = loc.search ?? '';
    const params = new URLSearchParams(
      rawSearch.startsWith('?') ? rawSearch.slice(1) : rawSearch,
    );
    let changed = false;
    for (const key of ['code', 'state', 'error', 'error_description']) {
      if (params.has(key)) {
        params.delete(key);
        changed = true;
      }
    }
    if (!changed) return;
    const base = computeRedirectUri(loc);
    const remaining = params.toString();
    const hash = loc.hash ?? '';
    const cleanUrl = `${base}${remaining ? `?${remaining}` : ''}${hash}`;
    const existingState =
      typeof window !== 'undefined' ? (window.history?.state ?? null) : null;
    hist.replaceState(existingState, '', cleanUrl);
  } catch {
    /* Ignore history errors in restricted frames. */
  }
}

function normalizePerf(raw: unknown): LichessPerf | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const record = raw as Record<string, unknown>;
  if (typeof record.rating !== 'number') return undefined;
  return {
    rating: record.rating,
    games: typeof record.games === 'number' ? record.games : 0,
    prog: typeof record.prog === 'number' ? record.prog : 0,
    ...(typeof record.prov === 'boolean' ? { prov: record.prov } : {}),
    ...(typeof record.rd === 'number' ? { rd: record.rd } : {}),
  };
}

function sanitizeCountryCode(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(trimmed) ? trimmed : undefined;
}

function sanitizeProfileText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, 80);
}

function normalizeAccountProfile(
  raw: unknown,
  fetchedAt = Date.now(),
): LichessAccountProfile {
  if (!raw || typeof raw !== 'object') {
    throw new LichessAuthError('Invalid Lichess account response.');
  }
  const data = raw as Record<string, unknown>;
  if (typeof data.username !== 'string' || !data.username) {
    throw new LichessAuthError('Lichess account response missing username.');
  }
  const rawProfile =
    data.profile && typeof data.profile === 'object'
      ? (data.profile as Record<string, unknown>)
      : null;
  const createdAt =
    typeof data.createdAt === 'number' &&
    Number.isFinite(data.createdAt) &&
    data.createdAt > 0
      ? data.createdAt
      : undefined;
  const country =
    sanitizeCountryCode(rawProfile?.flag) ??
    sanitizeCountryCode(rawProfile?.country) ??
    sanitizeCountryCode(data.country);
  const firstName =
    sanitizeProfileText(rawProfile?.firstName) ??
    sanitizeProfileText(data.firstName);
  const lastName =
    sanitizeProfileText(rawProfile?.lastName) ??
    sanitizeProfileText(data.lastName);
  const rawPerfs =
    data.perfs && typeof data.perfs === 'object'
      ? (data.perfs as Record<string, unknown>)
      : {};
  const perfs: LichessPerfs = {};
  for (const key of [
    'rapid',
    'blitz',
    'classical',
    'bullet',
    'correspondence',
    'puzzle',
  ] as const) {
    const perf = normalizePerf(rawPerfs[key]);
    if (perf) perfs[key] = perf;
  }
  const rawCount =
    data.count && typeof data.count === 'object'
      ? (data.count as Record<string, unknown>)
      : {};
  const count: LichessAccountCount = {
    all: typeof rawCount.all === 'number' ? rawCount.all : 0,
    win: typeof rawCount.win === 'number' ? rawCount.win : 0,
    loss: typeof rawCount.loss === 'number' ? rawCount.loss : 0,
    draw: typeof rawCount.draw === 'number' ? rawCount.draw : 0,
    ...(typeof rawCount.playing === 'number'
      ? { playing: rawCount.playing }
      : {}),
    ...(typeof rawCount.rated === 'number' ? { rated: rawCount.rated } : {}),
  };
  return {
    id:
      typeof data.id === 'string' && data.id
        ? data.id
        : data.username.toLowerCase(),
    username: data.username,
    ...(typeof data.title === 'string' && data.title
      ? { title: data.title }
      : {}),
    ...(typeof data.url === 'string' && data.url ? { url: data.url } : {}),
    ...(createdAt !== undefined ? { createdAt } : {}),
    ...(country ? { country } : {}),
    ...(firstName ? { firstName } : {}),
    ...(lastName ? { lastName } : {}),
    perfs,
    count,
    fetchedAt,
  };
}

async function fetchWithRateLimit(
  input: string,
  init: RequestInit,
  fetchFn: typeof fetch = globalThis.fetch,
): Promise<Response> {
  init.signal?.throwIfAborted();
  try {
    assertOriginReady(LICHESS_ORIGIN);
  } catch (error) {
    if (error instanceof OriginRateLimitError) {
      throw new LichessAuthError(
        'Lichess rate limit reached. Try again in a minute.',
        { status: 429, code: 'rate_limited' },
      );
    }
    throw error;
  }
  const response = await fetchFn(input, init).catch((error: unknown) => {
    if (init.signal?.aborted || !(error instanceof TypeError)) throw error;
    throw new LichessAuthError(
      'Could not reach Lichess. Check your connection.',
    );
  });
  if (response.status === 429) {
    recordOriginRateLimit(LICHESS_ORIGIN, response.headers.get('Retry-After'));
    throw new LichessAuthError(
      'Lichess rate limit reached. Try again in a minute.',
      { status: 429, code: 'rate_limited' },
    );
  }
  return response;
}

export async function fetchLichessAccount(
  accessToken: string,
  options: { signal?: AbortSignal; fetchFn?: typeof fetch } = {},
): Promise<LichessAccountProfile> {
  const response = await fetchWithRateLimit(
    `${LICHESS_ORIGIN}/api/account`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      signal: options.signal,
    },
    options.fetchFn,
  );
  if (response.status === 401) {
    throw new LichessAuthError(
      'Lichess session expired. Please sign in again.',
      {
        status: 401,
        code: 'unauthorized',
      },
    );
  }
  if (!response.ok) {
    throw new LichessAuthError(
      `Could not fetch Lichess account (${response.status}).`,
      { status: response.status },
    );
  }
  const profile = normalizeAccountProfile(await response.json());
  options.signal?.throwIfAborted();
  persistLichessProfile(profile);
  return profile;
}

export async function fetchLichessPlaying(
  accessToken: string,
  options: { nb?: number; signal?: AbortSignal; fetchFn?: typeof fetch } = {},
): Promise<LichessNowPlayingGame[]> {
  const query = options.nb
    ? `?nb=${encodeURIComponent(String(options.nb))}`
    : '';
  const response = await fetchWithRateLimit(
    `${LICHESS_ORIGIN}/api/account/playing${query}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      signal: options.signal,
    },
    options.fetchFn,
  );
  if (response.status === 401) {
    throw new LichessAuthError(
      'Lichess session expired. Please sign in again.',
      {
        status: 401,
        code: 'unauthorized',
      },
    );
  }
  if (!response.ok) {
    throw new LichessAuthError(
      `Could not fetch active Lichess games (${response.status}).`,
      { status: response.status },
    );
  }
  const data = (await response.json()) as {
    nowPlaying?: LichessNowPlayingGame[];
  };
  return Array.isArray(data?.nowPlaying) ? data.nowPlaying : [];
}

function normalizeFollowedUser(raw: unknown): LichessFollowedUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const username =
    typeof data.username === 'string' && data.username
      ? data.username
      : typeof data.name === 'string' && data.name
        ? data.name
        : null;
  if (!username) return null;
  const id =
    typeof data.id === 'string' && data.id ? data.id : username.toLowerCase();
  return {
    id,
    username,
    ...(typeof data.title === 'string' && data.title
      ? { title: data.title }
      : {}),
    ...(typeof data.online === 'boolean' ? { online: data.online } : {}),
    ...(typeof data.playing === 'boolean' || typeof data.playing === 'string'
      ? { playing: Boolean(data.playing) }
      : {}),
    ...(typeof data.seenAt === 'number' && Number.isFinite(data.seenAt)
      ? { seenAt: data.seenAt }
      : {}),
  };
}

/**
 * Fetch followed users via `GET /api/rel/following` (NDJSON, requires `follow:read`).
 * Streams and cancels once `limit` entries are read; non-fatal on 403/404 so tokens
 * without `follow:read` continue working cleanly.
 */
export async function fetchLichessFollowing(
  accessToken: string,
  options: {
    limit?: number;
    signal?: AbortSignal;
    fetchFn?: typeof fetch;
    onForbidden?: () => void;
  } = {},
): Promise<LichessFollowedUser[]> {
  const limit = Math.max(1, Math.min(50, options.limit ?? 20));
  const response = await fetchWithRateLimit(
    `${LICHESS_ORIGIN}/api/rel/following`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/x-ndjson',
      },
      signal: options.signal,
    },
    options.fetchFn,
  );
  if (response.status === 403) {
    options.onForbidden?.();
    await response.body?.cancel().catch(() => {});
    return [];
  }
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    return [];
  }

  const users: LichessFollowedUser[] = [];
  const seen = new Set<string>();
  const consumeLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed || users.length >= limit) return;
    try {
      const parsed = normalizeFollowedUser(JSON.parse(trimmed));
      if (parsed && !seen.has(parsed.id)) {
        seen.add(parsed.id);
        users.push(parsed);
      }
    } catch {
      /* Ignore malformed NDJSON lines. */
    }
  };

  if (!response.body) {
    const text = await response.text();
    for (const line of text.split('\n')) {
      consumeLine(line);
      if (users.length >= limit) break;
    }
    return users;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  let streamDone = false;
  try {
    while (users.length < limit) {
      if (options.signal?.aborted) break;
      const { value, done } = await reader.read();
      if (done) {
        streamDone = true;
        break;
      }
      pending += decoder.decode(value, { stream: true });
      const lines = pending.split('\n');
      pending = lines.pop() ?? '';
      for (const line of lines) {
        consumeLine(line);
        if (users.length >= limit) break;
      }
    }
    if (users.length < limit && !options.signal?.aborted) {
      pending += decoder.decode();
      if (pending) consumeLine(pending);
    }
  } finally {
    if (!streamDone) {
      await reader.cancel().catch(() => {});
    }
    reader.releaseLock();
  }
  return users;
}

/**
 * Fetch public online/playing status for up to 50 usernames via `GET /api/users/status`.
 */
export async function fetchLichessUsersStatus(
  ids: readonly string[],
  options: { signal?: AbortSignal; fetchFn?: typeof fetch } = {},
): Promise<LichessFollowedUser[]> {
  const cleaned = [
    ...new Set(
      ids
        .map((id) => id.trim().toLowerCase())
        .filter((id) => /^[a-z0-9_-]{1,50}$/.test(id)),
    ),
  ].slice(0, 50);
  if (!cleaned.length) return [];
  const response = await fetchWithRateLimit(
    `${LICHESS_ORIGIN}/api/users/status?ids=${encodeURIComponent(cleaned.join(','))}`,
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: options.signal,
    },
    options.fetchFn,
  );
  if (!response.ok) return [];
  const raw = (await response.json()) as unknown;
  if (!Array.isArray(raw)) return [];
  const result: LichessFollowedUser[] = [];
  for (const item of raw) {
    const parsed = normalizeFollowedUser(item);
    if (parsed) result.push(parsed);
  }
  return result;
}

export function persistLichessToken(token: LichessAuthToken): void {
  writeJson(getStorage('local'), AUTH_STORAGE_KEY, token);
}

export function persistLichessProfile(profile: LichessAccountProfile): void {
  writeJson(getStorage('local'), PROFILE_STORAGE_KEY, profile);
}

export function clearStoredLichessSession(): void {
  const local = getStorage('local');
  removeKey(local, AUTH_STORAGE_KEY);
  removeKey(local, PROFILE_STORAGE_KEY);
  clearPendingPkce();
}

export function getStoredLichessSession(): LichessStoredSession | null {
  const local = getStorage('local');
  const token = readJson<LichessAuthToken>(local, AUTH_STORAGE_KEY);
  if (!token || typeof token.accessToken !== 'string' || !token.accessToken) {
    return null;
  }
  if (
    token.expiresAt !== null &&
    (typeof token.expiresAt !== 'number' ||
      !Number.isFinite(token.expiresAt) ||
      token.expiresAt <= Date.now())
  ) {
    clearStoredLichessSession();
    return null;
  }
  const rawProfile = readJson<unknown>(local, PROFILE_STORAGE_KEY);
  let profile: LichessAccountProfile | null = null;
  if (rawProfile !== null && rawProfile !== undefined) {
    try {
      const storedFetchedAt =
        typeof rawProfile === 'object' &&
        'fetchedAt' in rawProfile &&
        typeof (rawProfile as { fetchedAt?: unknown }).fetchedAt === 'number' &&
        Number.isFinite((rawProfile as { fetchedAt: number }).fetchedAt)
          ? (rawProfile as { fetchedAt: number }).fetchedAt
          : Date.now();
      profile = normalizeAccountProfile(rawProfile, storedFetchedAt);
    } catch {
      profile = null;
    }
  }
  return { token, profile };
}

export interface HandleOAuthCallbackOptions {
  search?: string;
  location?: LocationLike;
  history?: HistoryLike;
  signal?: AbortSignal;
  fetchFn?: typeof fetch;
}

/**
 * Inspect callback query params (`?code=&state=` or `?error=`).
 * Returns `{ token, profile }` when an OAuth login callback completed, or `null` when absent.
 */
export async function handleOAuthCallback(
  options: HandleOAuthCallbackOptions = {},
): Promise<LichessStoredSession | null> {
  const { code, state, error, errorDescription } = parseOAuthCallbackParams(
    options.search ?? options.location?.search,
  );
  if (!code && !error) return null;

  stripOAuthCallbackParamsFromUrl(options.location, options.history);

  if (error) {
    consumePendingPkce(state, true);
    throw new LichessAuthError(
      errorDescription || `Lichess sign-in failed (${error}).`,
      { code: error },
    );
  }

  const pending = consumePendingPkce();
  if (!pending || !state || pending.state !== state || !code) {
    throw new LichessAuthError(
      'Lichess sign-in state expired or did not match. Please try again.',
      { code: 'invalid_state' },
    );
  }

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    code_verifier: pending.codeVerifier,
    redirect_uri: pending.redirectUri,
    client_id: pending.clientId,
  });

  const tokenResponse = await fetchWithRateLimit(
    `${LICHESS_ORIGIN}/api/token`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: body.toString(),
      signal: options.signal,
    },
    options.fetchFn,
  );

  if (!tokenResponse.ok) {
    throw new LichessAuthError(
      `Lichess token exchange failed (${tokenResponse.status}).`,
      { status: tokenResponse.status, code: 'token_exchange_failed' },
    );
  }

  const tokenJson = (await tokenResponse.json()) as {
    access_token?: string;
    token_type?: string;
    expires_in?: number;
  };
  if (!tokenJson.access_token) {
    throw new LichessAuthError('Lichess token response missing access_token.');
  }

  const now = Date.now();
  const token: LichessAuthToken = {
    accessToken: tokenJson.access_token,
    tokenType: tokenJson.token_type || 'Bearer',
    scope: pending.scope,
    expiresAt:
      typeof tokenJson.expires_in === 'number' &&
      Number.isFinite(tokenJson.expires_in)
        ? now + tokenJson.expires_in * 1000
        : null,
    createdAt: now,
  };

  const profile = await fetchLichessAccount(token.accessToken, {
    signal: options.signal,
    fetchFn: options.fetchFn,
  });
  options.signal?.throwIfAborted();
  persistLichessToken(token);

  return { token, profile };
}

/** Revoke the Lichess OAuth token (`DELETE /api/token`) and clear all local session data. */
export async function signOutLichess(
  options: { accessToken?: string | null; fetchFn?: typeof fetch } = {},
): Promise<void> {
  const stored = getStoredLichessSession();
  const token = options.accessToken ?? stored?.token.accessToken ?? null;
  clearStoredLichessSession();
  if (!token) return;
  try {
    const fetchFn = options.fetchFn ?? globalThis.fetch;
    await fetchFn(`${LICHESS_ORIGIN}/api/token`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    /* Local session is already cleared even when offline or revoke fails. */
  }
}
