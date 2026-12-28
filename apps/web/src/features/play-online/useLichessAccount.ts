import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import { db, importLichessGames, type ImportedGame } from '@/shared/data';
import type { RecentGames } from '@/shared/data/recentGames';
import {
  beginLichessLogin,
  clearStoredLichessSession,
  fetchLichessAccount,
  fetchLichessFollowing,
  fetchLichessPlaying,
  getStoredLichessSession,
  handleOAuthCallback,
  hasLichessScope,
  LichessAuthError,
  parseOAuthCallbackParams,
  signOutLichess,
  type BeginLichessLoginOptions,
  type HistoryLike,
  type LichessAccountCount,
  type LichessAccountProfile,
  type LichessFollowedUser,
  type LichessNowPlayingGame,
  type LichessPerfs,
  type LocationLike,
} from './lichess';

const AUTO_SYNC_STORAGE_KEY = 'openchess-lichess-autosync';

export type LichessAccountStatus =
  'signed_out' | 'authenticating' | 'signed_in' | 'error';

export interface LichessAccountState {
  status: LichessAccountStatus;
  token: string | null;
  tokenScope: string | null;
  hasFollowScope: boolean;
  profile: LichessAccountProfile | null;
  ratings: LichessPerfs | null;
  stats: LichessAccountCount | null;
  nowPlaying: readonly LichessNowPlayingGame[];
  activeGame: LichessNowPlayingGame | null;
  following: readonly LichessFollowedUser[];
  autoSync: boolean;
  syncing: boolean;
  lastSyncedAt: number | null;
  error: string | null;
}

export interface UseLichessAccountOptions {
  clientId?: string;
  fetchFn?: typeof fetch;
  location?: LocationLike;
  history?: HistoryLike;
  recent?: Pick<RecentGames, 'remember'>;
  onSyncFeed?: (
    username: string,
    games: ImportedGame[],
  ) => Promise<void> | void;
  importGames?: typeof importLichessGames;
  defaultAutoSync?: boolean;
}

function readAutoSyncPreference(fallback = false): boolean {
  try {
    const raw = globalThis.localStorage?.getItem(AUTO_SYNC_STORAGE_KEY);
    if (raw === 'on' || raw === 'true') return true;
    if (raw === 'off' || raw === 'false') return false;
  } catch {
    /* Ignore storage errors. */
  }
  return fallback;
}

function writeAutoSyncPreference(enabled: boolean): void {
  try {
    globalThis.localStorage?.setItem(
      AUTO_SYNC_STORAGE_KEY,
      enabled ? 'on' : 'off',
    );
  } catch {
    /* Ignore storage errors. */
  }
}

function pickResumeGame(
  nowPlaying: readonly LichessNowPlayingGame[],
): LichessNowPlayingGame | null {
  if (!nowPlaying.length) return null;
  return nowPlaying.find((game) => game.isMyTurn) ?? nowPlaying[0];
}

export function createLichessAccountController(
  options: UseLichessAccountOptions = {},
) {
  const fetchFn = options.fetchFn;
  const importGames = options.importGames ?? importLichessGames;

  let callbacks: Pick<UseLichessAccountOptions, 'recent' | 'onSyncFeed'> = {
    recent: options.recent,
    onSyncFeed: options.onSyncFeed,
  };

  let disposed = false;
  let initPromise: Promise<void> | null = null;
  let initAbort: AbortController | null = null;
  let callbackInFlight = false;
  let refreshAbort: AbortController | null = null;
  let syncAbort: AbortController | null = null;

  let followScopeDenied = false;

  let state: LichessAccountState = buildState({
    status: 'signed_out',
    token: null,
    tokenScope: null,
    followScopeDenied: false,
    profile: null,
    nowPlaying: [],
    following: [],
    autoSync: readAutoSyncPreference(options.defaultAutoSync ?? false),
    syncing: false,
    lastSyncedAt: null,
    error: null,
  });

  const listeners = new Set<() => void>();

  function buildState(raw: {
    status: LichessAccountStatus;
    token: string | null;
    tokenScope: string | null;
    followScopeDenied: boolean;
    profile: LichessAccountProfile | null;
    nowPlaying: readonly LichessNowPlayingGame[];
    following: readonly LichessFollowedUser[];
    autoSync: boolean;
    syncing: boolean;
    lastSyncedAt: number | null;
    error: string | null;
  }): LichessAccountState {
    return {
      status: raw.status,
      token: raw.token,
      tokenScope: raw.tokenScope,
      hasFollowScope:
        !raw.followScopeDenied &&
        hasLichessScope(raw.tokenScope, 'follow:read'),
      profile: raw.profile,
      ratings: raw.profile?.perfs ?? null,
      stats: raw.profile?.count ?? null,
      nowPlaying: raw.nowPlaying,
      activeGame: pickResumeGame(raw.nowPlaying),
      following: raw.following,
      autoSync: raw.autoSync,
      syncing: raw.syncing,
      lastSyncedAt: raw.lastSyncedAt,
      error: raw.error,
    };
  }

  function emit(patch: Partial<Parameters<typeof buildState>[0]>) {
    if (disposed) return;
    if (patch.followScopeDenied !== undefined) {
      followScopeDenied = patch.followScopeDenied;
    }
    state = buildState({
      status: patch.status ?? state.status,
      token: patch.token !== undefined ? patch.token : state.token,
      tokenScope:
        patch.tokenScope !== undefined ? patch.tokenScope : state.tokenScope,
      followScopeDenied,
      profile: patch.profile !== undefined ? patch.profile : state.profile,
      nowPlaying: patch.nowPlaying ?? state.nowPlaying,
      following: patch.following ?? state.following,
      autoSync: patch.autoSync ?? state.autoSync,
      syncing: patch.syncing ?? state.syncing,
      lastSyncedAt:
        patch.lastSyncedAt !== undefined
          ? patch.lastSyncedAt
          : state.lastSyncedAt,
      error: patch.error !== undefined ? patch.error : state.error,
    });
    for (const listener of listeners) listener();
  }

  function abortPending(includeOAuthCallback = true) {
    if (includeOAuthCallback || !callbackInFlight) {
      initAbort?.abort();
      initAbort = null;
      initPromise = null;
      callbackInFlight = false;
      if (!disposed && state.status === 'authenticating') {
        emit({ status: 'signed_out' });
      }
    }
    refreshAbort?.abort();
    refreshAbort = null;
    syncAbort?.abort();
    syncAbort = null;
  }

  async function persistSyncedFeed(
    username: string,
    games: ImportedGame[],
  ): Promise<void> {
    if (callbacks.onSyncFeed) {
      await callbacks.onSyncFeed(username, games);
      return;
    }
    if (callbacks.recent) {
      await callbacks.recent.remember('lichess', username, games);
      return;
    }
    await db.feeds.put({
      source: 'lichess',
      username,
      games: games.slice(0, 5),
      checkedAt: Date.now(),
    });
  }

  async function syncRecentGames(): Promise<ImportedGame[]> {
    const username = state.profile?.username;
    if (disposed || state.status !== 'signed_in' || !username) {
      return [];
    }
    syncAbort?.abort();
    const controller = new AbortController();
    syncAbort = controller;
    emit({ syncing: true });
    try {
      const games = await importGames(username, {
        limit: 5,
        signal: controller.signal,
      });
      if (disposed || controller.signal.aborted) return [];
      if (games.length > 0) {
        await persistSyncedFeed(username, games);
      }
      if (!disposed && !controller.signal.aborted) {
        emit({ syncing: false, lastSyncedAt: Date.now() });
      }
      return games;
    } catch (error) {
      if (!disposed && !controller.signal.aborted) {
        emit({
          syncing: false,
          error:
            error instanceof Error
              ? error.message
              : 'Could not sync recent Lichess games.',
        });
      }
      return [];
    } finally {
      if (syncAbort === controller) syncAbort = null;
    }
  }

  async function refresh(): Promise<boolean> {
    const token = state.token;
    if (disposed || !token) return false;
    refreshAbort?.abort();
    const controller = new AbortController();
    refreshAbort = controller;
    try {
      const canFollow =
        !followScopeDenied && hasLichessScope(state.tokenScope, 'follow:read');
      let nextFollowDenied = followScopeDenied;
      const [profile, nowPlaying, following] = await Promise.all([
        fetchLichessAccount(token, { signal: controller.signal, fetchFn }),
        fetchLichessPlaying(token, { signal: controller.signal, fetchFn }),
        canFollow
          ? fetchLichessFollowing(token, {
              signal: controller.signal,
              fetchFn,
              onForbidden: () => {
                nextFollowDenied = true;
              },
            }).catch(() => state.following)
          : Promise.resolve(state.following),
      ]);
      if (disposed || controller.signal.aborted) return false;
      emit({
        status: 'signed_in',
        profile,
        nowPlaying,
        following,
        followScopeDenied: nextFollowDenied,
        error: null,
      });
      if (state.autoSync) {
        void syncRecentGames();
      }
      return true;
    } catch (error) {
      if (disposed || controller.signal.aborted) return false;
      if (error instanceof LichessAuthError && error.status === 401) {
        clearStoredLichessSession();
        emit({
          status: 'signed_out',
          token: null,
          tokenScope: null,
          profile: null,
          nowPlaying: [],
          following: [],
          syncing: false,
          error: error.message,
        });
        return false;
      }
      emit({
        error:
          error instanceof Error
            ? error.message
            : 'Could not refresh Lichess account.',
      });
      return false;
    } finally {
      if (refreshAbort === controller) refreshAbort = null;
    }
  }

  async function initialize(): Promise<void> {
    if (disposed) return;
    if (initPromise) return initPromise;
    initAbort?.abort();
    const controller = new AbortController();
    initAbort = controller;
    initPromise = (async () => {
      try {
        const callbackParams = parseOAuthCallbackParams(
          options.location?.search,
        );
        if (callbackParams.code || callbackParams.error) {
          callbackInFlight = true;
          emit({ status: 'authenticating', error: null });
          try {
            const session = await handleOAuthCallback({
              location: options.location,
              history: options.history,
              signal: controller.signal,
              fetchFn,
            });
            if (disposed || controller.signal.aborted || !session) return;
            emit({
              status: 'signed_in',
              token: session.token.accessToken,
              tokenScope: session.token.scope,
              followScopeDenied: false,
              profile: session.profile,
              nowPlaying: [],
              following: [],
              error: null,
            });
            try {
              const canFollow = hasLichessScope(
                session.token.scope,
                'follow:read',
              );
              let nextFollowDenied = false;
              const [nowPlaying, following] = await Promise.all([
                fetchLichessPlaying(session.token.accessToken, {
                  signal: controller.signal,
                  fetchFn,
                }),
                canFollow
                  ? fetchLichessFollowing(session.token.accessToken, {
                      signal: controller.signal,
                      fetchFn,
                      onForbidden: () => {
                        nextFollowDenied = true;
                      },
                    }).catch(() => [])
                  : Promise.resolve([]),
              ]);
              if (!disposed && !controller.signal.aborted) {
                emit({
                  nowPlaying,
                  following,
                  followScopeDenied: nextFollowDenied,
                });
              }
            } catch {
              /* Account is already signed in; active game list can refresh later. */
            }
            if (!disposed && !controller.signal.aborted && state.autoSync) {
              void syncRecentGames();
            }
            return;
          } catch (error) {
            if (!disposed && !controller.signal.aborted) {
              emit({
                status: 'error',
                token: null,
                tokenScope: null,
                profile: null,
                nowPlaying: [],
                following: [],
                error:
                  error instanceof Error
                    ? error.message
                    : 'Lichess sign-in failed.',
              });
            }
            return;
          } finally {
            callbackInFlight = false;
          }
        }

        const stored = getStoredLichessSession();
        if (!stored || controller.signal.aborted) return;
        emit({
          status: 'signed_in',
          token: stored.token.accessToken,
          tokenScope: stored.token.scope,
          profile: stored.profile,
          error: null,
        });
        await refresh();
      } finally {
        if (initAbort === controller) initAbort = null;
      }
    })();
    return initPromise;
  }

  async function login(loginOptions: BeginLichessLoginOptions = {}) {
    emit({ error: null });
    return beginLichessLogin({
      clientId: options.clientId,
      location: options.location,
      ...loginOptions,
    });
  }

  function expireSession(
    message = 'Lichess session expired. Please sign in again.',
  ) {
    abortPending(true);
    clearStoredLichessSession();
    emit({
      status: 'signed_out',
      token: null,
      tokenScope: null,
      followScopeDenied: false,
      profile: null,
      nowPlaying: [],
      following: [],
      syncing: false,
      error: message,
    });
  }

  async function logout(): Promise<void> {
    abortPending(true);
    const token = state.token;
    emit({
      status: 'signed_out',
      token: null,
      tokenScope: null,
      followScopeDenied: false,
      profile: null,
      nowPlaying: [],
      following: [],
      syncing: false,
      error: null,
    });
    await signOutLichess({ accessToken: token, fetchFn });
  }

  function setAutoSync(enabled: boolean) {
    writeAutoSyncPreference(enabled);
    emit({ autoSync: enabled });
    if (enabled && state.status === 'signed_in' && state.profile?.username) {
      void syncRecentGames();
    }
  }

  function toggleAutoSync() {
    setAutoSync(!state.autoSync);
  }

  function cleanup() {
    abortPending(false);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    abortPending(true);
    listeners.clear();
  }

  return {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    updateCallbacks(
      next: Pick<UseLichessAccountOptions, 'recent' | 'onSyncFeed'>,
    ) {
      callbacks = next;
    },
    initialize,
    login,
    logout,
    expireSession,
    refresh,
    setAutoSync,
    toggleAutoSync,
    syncRecentGames,
    cleanup,
    dispose,
  };
}

export function useLichessAccount(options: UseLichessAccountOptions = {}) {
  const [controller] = useState(() => createLichessAccountController(options));

  useLayoutEffect(() => {
    controller.updateCallbacks({
      recent: options.recent,
      onSyncFeed: options.onSyncFeed,
    });
  });

  useEffect(() => {
    void controller.initialize();
    return () => {
      controller.cleanup();
    };
  }, [controller]);

  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getState,
    controller.getState,
  );

  return {
    ...state,
    initialize: controller.initialize,
    login: controller.login,
    logout: controller.logout,
    expireSession: controller.expireSession,
    refresh: controller.refresh,
    setAutoSync: controller.setAutoSync,
    toggleAutoSync: controller.toggleAutoSync,
    syncRecentGames: controller.syncRecentGames,
  };
}
