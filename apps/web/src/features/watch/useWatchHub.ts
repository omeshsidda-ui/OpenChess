import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchBroadcastDetail,
  fetchBroadcastRound,
  fetchTvChannelGames,
  fetchWatchHubSnapshot,
  searchBroadcasts,
} from './watchApi';
import type {
  WatchBroadcastDetail,
  WatchBroadcastRoundDetail,
  WatchBroadcastSummary,
  WatchHubSnapshot,
  WatchPlayingNowItem,
  WatchTvChannelKey,
} from './watchTypes';

const EMPTY_HUB: WatchHubSnapshot = {
  broadcasts: { live: [], upcoming: [], past: [], schedule: [] },
  playingNow: [],
  streamers: [],
  errors: {},
  fetchedAt: 0,
};

export interface WatchHubControl {
  data: WatchHubSnapshot;
  loading: boolean;
  refreshing: boolean;
  refresh: () => void;
}

/**
 * Lazily hydrate the Watch Hub only when `active` is true (never on Home boot).
 * Serves from 60–120s TTL cache on return visits; manual refresh forces fresh fetch.
 */
export function useWatchHub(active: boolean): WatchHubControl {
  const [state, setState] = useState<{
    data: WatchHubSnapshot;
    loaded: boolean;
    loading: boolean;
    refreshing: boolean;
  }>({
    data: EMPTY_HUB,
    loaded: false,
    loading: false,
    refreshing: false,
  });

  const controllerRef = useRef<AbortController | null>(null);

  const load = useCallback((force: boolean) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setState((prev) => ({
      ...prev,
      loading: !prev.loaded && !force,
      refreshing: force || prev.loaded,
    }));

    void fetchWatchHubSnapshot({ force, signal: controller.signal })
      .then((snapshot) => {
        if (controller.signal.aborted) return;
        setState({
          data: snapshot,
          loaded: true,
          loading: false,
          refreshing: false,
        });
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setState((prev) => ({
          ...prev,
          loading: false,
          refreshing: false,
        }));
      });
  }, []);

  useEffect(() => {
    if (!active) {
      controllerRef.current?.abort();
      controllerRef.current = null;
      return;
    }
    const timer = window.setTimeout(() => {
      load(false);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, [active, load]);

  const refresh = useCallback(() => {
    load(true);
  }, [load]);

  return {
    data: state.data,
    loading: state.loading,
    refreshing: state.refreshing,
    refresh,
  };
}

/** Load tournament detail (all rounds + sections) + active round boards on demand. */
export function useWatchEventDetail(
  tourId: string | undefined,
  requestedRoundId: string | undefined,
  active: boolean,
) {
  const [detail, setDetail] = useState<WatchBroadcastDetail | null>(null);
  const [roundDetail, setRoundDetail] =
    useState<WatchBroadcastRoundDetail | null>(null);
  const [selectedRoundId, setSelectedRoundId] = useState<string | undefined>(
    requestedRoundId,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveRoundId =
    selectedRoundId ?? requestedRoundId ?? detail?.defaultRoundId;

  useEffect(() => {
    if (!active || !tourId) return;
    const controller = new AbortController();
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      void fetchBroadcastDetail(tourId, { signal: controller.signal })
        .then((res) => {
          if (cancelled || controller.signal.aborted) return;
          setDetail(res);
          const pick =
            requestedRoundId ??
            res?.rounds.find((r) => r.ongoing)?.id ??
            res?.defaultRoundId ??
            res?.rounds[0]?.id;
          setSelectedRoundId(pick);
          if (!pick) setLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled || controller.signal.aborted) return;
          setError(
            err instanceof Error ? err.message : 'Could not load tournament.',
          );
          setLoading(false);
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [active, tourId, requestedRoundId]);

  useEffect(() => {
    if (!active || !effectiveRoundId) return;
    const controller = new AbortController();
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      void fetchBroadcastRound(effectiveRoundId, { signal: controller.signal })
        .then((res) => {
          if (cancelled || controller.signal.aborted) return;
          setRoundDetail(res);
          setLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled || controller.signal.aborted) return;
          setError(
            err instanceof Error ? err.message : 'Could not load round boards.',
          );
          setLoading(false);
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [active, effectiveRoundId]);

  return {
    detail,
    roundDetail,
    selectedRoundId: effectiveRoundId,
    selectRound: setSelectedRoundId,
    loading,
    error,
  };
}

/** Debounced broadcast search against Lichess `/api/broadcast/search`. */
export function useBroadcastSearch(query: string, active: boolean) {
  const [results, setResults] = useState<WatchBroadcastSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!active || trimmed.length < 2) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSearching(true);
      setError(null);
      void searchBroadcasts(trimmed, controller.signal)
        .then((items) => {
          if (controller.signal.aborted) return;
          setResults(items);
          setSearching(false);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          setError(err instanceof Error ? err.message : 'Search failed.');
          setSearching(false);
        });
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, active]);

  const activeQuery = query.trim().length >= 2;
  return {
    results: activeQuery ? results : [],
    searching: activeQuery ? searching : false,
    error: activeQuery ? error : null,
  };
}

/** Fetch top 10 live games for the selected Lichess TV channel on demand. */
export function useTvChannelGames(channel: WatchTvChannelKey, active: boolean) {
  const [state, setState] = useState<{
    channel: WatchTvChannelKey;
    games: WatchPlayingNowItem[];
    loading: boolean;
    error: string | null;
  }>({
    channel,
    games: [],
    loading: false,
    error: null,
  });

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setState((prev) => ({
        channel,
        games: prev.channel === channel ? prev.games : [],
        loading: true,
        error: null,
      }));
      void fetchTvChannelGames(channel, { signal: controller.signal })
        .then((games) => {
          if (controller.signal.aborted) return;
          setState({ channel, games, loading: false, error: null });
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          setState({
            channel,
            games: [],
            loading: false,
            error:
              err instanceof Error ? err.message : 'Could not load TV games.',
          });
        });
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [channel, active]);

  return state;
}
