import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ROOT_TABS,
  type LibraryPage,
  type MobileFlowHandle,
  type MobileOverlay,
  type MobileRoute,
  type MobileScreen,
  type MobileTransition,
  type RootTab,
  type TransitionKind,
  type VisitOptions,
} from '@/shared/lib/navigationTypes';

export {
  ROOT_TABS,
  type LibraryPage,
  type MobileFlowHandle,
  type MobileOverlay,
  type MobileRoute,
  type MobileScreen,
  type MobileTransition,
  type RootTab,
  type TransitionKind,
  type VisitOptions,
};

export function isRootTabRoute(route: MobileRoute): boolean {
  if (
    route.screen !== 'games' &&
    route.screen !== 'puzzles' &&
    route.screen !== 'train' &&
    route.screen !== 'watch' &&
    route.screen !== 'more'
  ) {
    return false;
  }
  if (route.screen === 'puzzles' && route.puzzle?.view === 'solve') {
    return false;
  }
  if (
    route.screen === 'watch' &&
    route.watch &&
    route.watch.section !== 'hub'
  ) {
    return false;
  }
  return true;
}

export function routeIdentityKey(route: MobileRoute): string {
  if (route.screen === 'puzzles') {
    return route.puzzle?.view === 'solve' ? 'puzzles:solve' : 'tab:puzzles';
  }
  if (route.screen === 'watch') {
    const w = route.watch;
    if (!w || w.section === 'hub') return 'tab:watch';
    if (w.section === 'event') return `watch:event:${w.tourId ?? 'default'}`;
    if (w.section === 'board') {
      return `watch:board:${w.source ?? 'tv'}:${w.gameId ?? w.roundId ?? w.channel ?? 'live'}`;
    }
    return `watch:${w.section}`;
  }
  if (route.screen === 'history' && route.historyGameId) {
    return `history:${route.historyGameId}`;
  }
  if (isRootTabRoute(route)) {
    return `tab:${route.screen}`;
  }
  if (route.screen === 'coming-soon') {
    return `coming-soon:${route.comingSoon ?? 'endgames'}`;
  }
  return `screen:${route.screen}`;
}

export function isSameLogicalScreen(a: MobileRoute, b: MobileRoute): boolean {
  return routeIdentityKey(a) === routeIdentityKey(b);
}

const EDGE_SWIPE_BLOCKED_SCREENS = new Set<MobileScreen>([
  'play-live',
  'pass-and-play-live',
  'play-online-live',
  'guided',
  'openings',
  'board',
]);

/**
 * Returns true only on pushed non-board routes so left-edge swipe-back never
 * conflicts with chessboard piece drags, board touch targets, or open overlays.
 */
export function canEdgeSwipeBack(route: MobileRoute): boolean {
  if (isRootTabRoute(route)) return false;
  if (route.overlay) return false;
  if (EDGE_SWIPE_BLOCKED_SCREENS.has(route.screen)) return false;
  if (route.screen === 'puzzles' && route.puzzle?.view === 'solve') {
    return false;
  }
  if (route.screen === 'watch' && route.watch?.section === 'board') {
    return false;
  }
  return true;
}

/** Natural parent fallback when edge-swipe back cannot rely on browser history alone. */
export function getEdgeSwipeFallback(route: MobileRoute): MobileScreen {
  if (route.screen === 'watch') return 'watch';
  if (
    route.screen === 'accounts' ||
    route.screen === 'review-coach' ||
    route.screen === 'about' ||
    route.screen === 'stats'
  ) {
    return 'more';
  }
  if (
    route.screen === 'play-bots' ||
    route.screen === 'pass-and-play' ||
    route.screen === 'play-online'
  ) {
    return 'play';
  }
  return 'games';
}

/** Returns true when a left-edge swipe passes the distance or velocity pop threshold. */
export function shouldCommitEdgeSwipe(
  dx: number,
  velocityX: number,
  paneWidth: number,
): boolean {
  if (dx <= 0) return false;
  const width = paneWidth > 0 ? paneWidth : 390;
  const distanceThreshold = Math.max(88, width * 0.32);
  return dx >= distanceThreshold || (velocityX >= 0.45 && dx >= 48);
}

export function classifyTransition(
  prev: MobileRoute,
  next: MobileRoute,
  prevIndex: number,
  nextIndex: number,
  override?: TransitionKind,
): TransitionKind {
  if (override) return override;
  if (isSameLogicalScreen(prev, next)) return 'none';
  if (isRootTabRoute(prev) && isRootTabRoute(next)) return 'tab';
  if (nextIndex < prevIndex) return 'pop';
  if (nextIndex > prevIndex) return 'push';
  if (isRootTabRoute(next) && !isRootTabRoute(prev)) return 'pop';
  return 'push';
}

function normalizeRoute(raw: MobileRoute | undefined): MobileRoute {
  if (!raw) return { screen: 'games' };
  const legacyScreen = raw.screen as string;
  if (legacyScreen === 'settings') return { ...raw, screen: 'more' };
  if (legacyScreen === 'usernames') return { ...raw, screen: 'accounts' };
  return raw;
}

const library: MobileRoute = { screen: 'games' };
const narrow =
  typeof window !== 'undefined'
    ? window.matchMedia('(max-width: 680px)')
    : null;
function subscribe(listener: () => void) {
  narrow?.addEventListener('change', listener);
  return () => narrow?.removeEventListener('change', listener);
}

function safeHistoryReplace(state: unknown) {
  try {
    history.replaceState(state, '');
  } catch {
    /* Ignore WebKit history rate-limit or SecurityError. */
  }
}

function safeHistoryPush(state: unknown) {
  try {
    history.pushState(state, '');
  } catch {
    /* Ignore WebKit history rate-limit or SecurityError. */
  }
}

export function useMobileFlow(): MobileFlowHandle {
  const mobile = useSyncExternalStore(
    subscribe,
    () => narrow?.matches ?? false,
  );
  const [route, setRoute] = useState<MobileRoute>(library);
  const [transition, setTransition] = useState<MobileTransition>({
    id: 0,
    kind: 'none',
    from: library,
    to: library,
  });

  const routeRef = useRef<MobileRoute>(library);
  const navIndexRef = useRef(0);
  const transitionIdRef = useRef(0);
  const skipNextRef = useRef(false);
  const initializedRef = useRef(false);
  const pendingBackRef = useRef(false);
  const backTimerRef = useRef<number | null>(null);

  const clearPendingBack = useCallback(() => {
    pendingBackRef.current = false;
    if (backTimerRef.current !== null) {
      window.clearTimeout(backTimerRef.current);
      backTimerRef.current = null;
    }
  }, []);

  const commitRoute = useCallback(
    (next: MobileRoute, nextIndex: number, override?: TransitionKind) => {
      const prev = routeRef.current;
      const prevIndex = navIndexRef.current;
      const kind = skipNextRef.current
        ? 'none'
        : classifyTransition(prev, next, prevIndex, nextIndex, override);
      skipNextRef.current = false;
      routeRef.current = next;
      navIndexRef.current = nextIndex;
      setRoute(next);
      if (kind !== 'none') {
        transitionIdRef.current += 1;
        setTransition({
          id: transitionIdRef.current,
          kind,
          from: prev,
          to: next,
        });
      }
    },
    [],
  );

  useEffect(() => {
    if (!narrow) return;
    const onMediaChange = (event: MediaQueryListEvent) => {
      if (!event.matches) return;
      if (initializedRef.current && history.state?.openChessScreen) {
        const restored = normalizeRoute(history.state.openChessScreen);
        const restoredIndex =
          typeof history.state?.openChessNavIndex === 'number'
            ? history.state.openChessNavIndex
            : navIndexRef.current;
        routeRef.current = restored;
        navIndexRef.current = restoredIndex;
        setRoute(restored);
        setTransition({ id: 0, kind: 'none', from: restored, to: restored });
      }
    };
    narrow.addEventListener('change', onMediaChange);
    return () => narrow.removeEventListener('change', onMediaChange);
  }, []);

  useEffect(() => {
    if (!mobile) return;
    if (!initializedRef.current) {
      safeHistoryReplace({
        ...history.state,
        openChessScreen: library,
        openChessNavIndex: 0,
      });
      routeRef.current = library;
      navIndexRef.current = 0;
      initializedRef.current = true;
    }
    const restore = () => {
      clearPendingBack();
      const next = normalizeRoute(history.state?.openChessScreen);
      const nextIndex =
        typeof history.state?.openChessNavIndex === 'number'
          ? history.state.openChessNavIndex
          : Math.max(0, navIndexRef.current - 1);
      commitRoute(next, nextIndex);
    };
    window.addEventListener('popstate', restore);
    return () => {
      window.removeEventListener('popstate', restore);
      clearPendingBack();
    };
  }, [mobile, commitRoute, clearPendingBack]);

  const visit = useCallback(
    (next: MobileRoute, replaceOrOptions: boolean | VisitOptions = false) => {
      const options: VisitOptions =
        typeof replaceOrOptions === 'boolean'
          ? { replace: replaceOrOptions }
          : replaceOrOptions;
      const replace = Boolean(options.replace);
      const normalized = normalizeRoute(next);
      const current = normalizeRoute(routeRef.current);
      if (
        !pendingBackRef.current &&
        !replace &&
        Object.keys(normalized).length === 1 &&
        Object.keys(current).length === 1 &&
        normalized.screen === current.screen
      ) {
        return;
      }
      clearPendingBack();
      const prevIndex =
        typeof history.state?.openChessNavIndex === 'number'
          ? history.state.openChessNavIndex
          : navIndexRef.current;
      const nextIndex = replace ? prevIndex : prevIndex + 1;
      const state = {
        ...history.state,
        openChessScreen: normalized,
        openChessNavIndex: nextIndex,
      };
      if (replace) safeHistoryReplace(state);
      else safeHistoryPush(state);
      if (options.skipAnimation) skipNextRef.current = true;
      commitRoute(normalized, nextIndex, options.transition);
    },
    [commitRoute, clearPendingBack],
  );

  const back = useCallback(
    (fallback: MobileScreen, options?: { skipAnimation?: boolean }) => {
      if (
        (history.state?.openChessScreen &&
          routeRef.current.screen !== 'games') ||
        routeRef.current.overlay
      ) {
        if (pendingBackRef.current) return;
        pendingBackRef.current = true;
        if (options?.skipAnimation) skipNextRef.current = true;
        if (backTimerRef.current !== null) {
          window.clearTimeout(backTimerRef.current);
        }
        backTimerRef.current = window.setTimeout(() => {
          if (!pendingBackRef.current) return;
          pendingBackRef.current = false;
          backTimerRef.current = null;
          skipNextRef.current = false;
          visit(
            { screen: fallback },
            {
              replace: true,
              transition: 'pop',
              skipAnimation: options?.skipAnimation,
            },
          );
        }, 400);
        history.back();
      } else {
        visit(
          { screen: fallback },
          {
            replace: true,
            transition: 'pop',
            skipAnimation: options?.skipAnimation,
          },
        );
      }
    },
    [visit],
  );

  const clearTransition = useCallback((id: number) => {
    setTransition((current) =>
      current.id === id && current.kind !== 'none'
        ? { ...current, kind: 'none' }
        : current,
    );
  }, []);

  return { mobile, route, transition, visit, back, clearTransition };
}
