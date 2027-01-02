import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import { importLichessGames, type ImportedGame } from '@/shared/data';
import { putRecentFeed, type RecentGames } from '@/shared/data/recentGames';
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
  syncResult: { checkedAt: number; count: number } | null;
  syncError: string | null;
  refreshing: boolean;
  refreshError: string | null;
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
    signal: AbortSignal,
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
  let syncPromise: Promise<ImportedGame[]> | null = null;
  let refreshPromise: Promise<boolean> | null = null;
  let syncAfterRefresh = false;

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
    syncResult: null,
    syncError: null,
    refreshing: false,
    refreshError: null,
    error: null,
  });

  const listeners = new Set<() => void>();

  function buildState(
    raw: Omit<
      LichessAccountState,
      'hasFollowScope' | 'ratings' | 'stats' | 'activeGame'
    > & {
      followScopeDenied: boolean;
    },
  ): LichessAccountState {
    const { followScopeDenied, ...account } = raw;
    return {
      ...account,
      hasFollowScope:
        !followScopeDenied &&
        hasLichessScope(account.tokenScope, 'follow:read'),
      ratings: account.profile?.perfs ?? null,
      stats: account.profile?.count ?? null,
      activeGame: pickResumeGame(account.nowPlaying),
    };
  }

  function emit(patch: Partial<Parameters<typeof buildState>[0]>) {
    if (disposed) return;
    followScopeDenied = patch.followScopeDenied ?? followScopeDenied;
    state = buildState({ ...state, ...patch, followScopeDenied });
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
    refreshPromise = null;
    syncAfterRefresh = false;
    syncAbort?.abort();
    syncAbort = null;
    syncPromise = null;
  }

  async function persistSyncedFeed(
    username: string,
    games: ImportedGame[],
    signal: AbortSignal,
  ): Promise<void> {
    signal.throwIfAborted();
    if (callbacks.onSyncFeed) {
      await callbacks.onSyncFeed(username, games, signal);
      return;
    }
    if (callbacks.recent) {
      await callbacks.recent.remember('lichess', username, games, signal);
      return;
    }
    await putRecentFeed(
      {
        source: 'lichess',
        username,
        games: games.slice(0, 5),
        checkedAt: Date.now(),
      },
      signal,
    );
  }

  function syncRecentGames(): Promise<ImportedGame[]> {
    const username = state.profile?.username;
    if (disposed || state.status !== 'signed_in' || !username) {
      return Promise.resolve([]);
    }
    if (syncPromise) return syncPromise;

    const controller = new AbortController();
    syncAbort = controller;
    const { signal } = controller;
    const promise = Promise.resolve().then(async () => {
      try {
        signal.throwIfAborted();
        const games = await importGames(username, { limit: 5, signal });
        signal.throwIfAborted();
        if (games.length > 0) {
          await persistSyncedFeed(username, games, signal);
        }
        signal.throwIfAborted();
        emit({ syncResult: { checkedAt: Date.now(), count: games.length } });
        return games;
      } catch (error) {
        if (!signal.aborted) {
          emit({
            syncError:
              error instanceof Error
                ? error.message
                : 'Could not sync recent Lichess games.',
          });
        }
        return [];
      } finally {
        if (syncAbort === controller) {
          syncAbort = null;
          syncPromise = null;
          emit({ syncing: false });
        }
      }
    });
    syncPromise = promise;
    emit({ syncing: true, syncError: null });
    return promise;
  }

  function refresh(syncGames = true): Promise<boolean> {
    const { token, tokenScope, following: currentFollowing } = state;
    if (disposed || !token) return Promise.resolve(false);
    syncAfterRefresh ||= syncGames;
    if (refreshPromise) return refreshPromise;

    const controller = new AbortController();
    refreshAbort = controller;
    const { signal } = controller;
    const promise = Promise.resolve().then(async () => {
      try {
        signal.throwIfAborted();
        const canFollow =
          !followScopeDenied && hasLichessScope(tokenScope, 'follow:read');
        let nextFollowDenied = followScopeDenied;
        const [profile, nowPlaying, following] = await Promise.all([
          fetchLichessAccount(token, { signal, fetchFn }),
          fetchLichessPlaying(token, { signal, fetchFn }),
          canFollow
            ? fetchLichessFollowing(token, {
                signal,
                fetchFn,
                onForbidden: () => {
                  nextFollowDenied = true;
                },
              }).catch(() => currentFollowing)
            : Promise.resolve(currentFollowing),
        ]);
        signal.throwIfAborted();
        emit({
          status: 'signed_in',
          profile,
          nowPlaying,
          following,
          followScopeDenied: nextFollowDenied,
          error: null,
        });
        if (!signal.aborted && syncAfterRefresh && state.autoSync) {
          void syncRecentGames();
        }
        return true;
      } catch (error) {
        if (signal.aborted) return false;
        if (error instanceof LichessAuthError && error.status === 401) {
          expireSession(error.message);
          return false;
        }
        // A failed request can leave a sibling profile request in flight.
        controller.abort();
        emit({
          refreshError:
            error instanceof Error
              ? error.message
              : 'Could not refresh Lichess account.',
        });
        return false;
      } finally {
        if (refreshAbort === controller) {
          refreshAbort = null;
          refreshPromise = null;
          syncAfterRefresh = false;
          emit({ refreshing: false });
        }
      }
    });
    refreshPromise = promise;
    emit({ refreshing: true, refreshError: null });
    return promise;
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

  function resetSession(error: string | null) {
    abortPending(true);
    emit({
      status: 'signed_out',
      token: null,
      tokenScope: null,
      followScopeDenied: false,
      profile: null,
      nowPlaying: [],
      following: [],
      syncing: false,
      syncResult: null,
      syncError: null,
      refreshing: false,
      refreshError: null,
      error,
    });
  }

  function expireSession(
    message = 'Lichess session expired. Please sign in again.',
  ) {
    clearStoredLichessSession();
    resetSession(message);
  }

  async function logout(): Promise<void> {
    const signOut = signOutLichess({ accessToken: state.token, fetchFn });
    resetSession(null);
    await signOut;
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
    if (state.syncing || state.refreshing) {
      emit({ syncing: false, refreshing: false });
    }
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
    refresh: () => refresh(),
    refreshRatings: () => refresh(false),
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
    refreshRatings: controller.refreshRatings,
    setAutoSync: controller.setAutoSync,
    toggleAutoSync: controller.toggleAutoSync,
    syncRecentGames: controller.syncRecentGames,
  };
}
