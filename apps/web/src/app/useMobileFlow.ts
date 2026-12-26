import type { StatsPerf } from '@/features/play-online/lichessStats';
import type { PuzzleThemeFilter } from '@/features/puzzles/puzzles';
import type { PuzzleMode, PuzzleView } from '@/features/puzzles/usePuzzles';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ComingSoonFeatureId } from './navConfig';

export type LibraryPage =
  | 'games'
  | 'puzzles'
  | 'review'
  | 'history'
  | 'more'
  | 'play-bots'
  | 'pass-and-play'
  | 'stats'
  | 'play-online'
  | 'openings'
  | 'accounts'
  | 'board'
  | 'review-coach'
  | 'about'
  | 'coming-soon';

export type MobileScreen =
  | LibraryPage
  | 'play-live'
  | 'play-online-live'
  | 'pass-and-play-live'
  | 'summary'
  | 'guided';

export type MobileOverlay =
  'options' | 'skills' | 'import' | 'more' | 'moves' | 'retry' | 'line';

export interface MobileRoute {
  screen: MobileScreen;
  overlay?: MobileOverlay;
  statsPerf?: StatsPerf;
  gameId?: string;
  matchId?: string;
  resumedFromHome?: boolean;
  historyGameId?: string;
  source?: 'paste' | 'lichess' | 'chess.com';
  comingSoon?: ComingSoonFeatureId;
  puzzle?:
    | { view: Exclude<PuzzleView, 'solve'> }
    | { view: 'solve'; mode: PuzzleMode; theme?: PuzzleThemeFilter }
    | { view: 'solve'; replayId: string };
}

export type TransitionKind = 'push' | 'pop' | 'tab' | 'none';

export interface MobileTransition {
  id: number;
  kind: TransitionKind;
  from: MobileRoute;
  to: MobileRoute;
}

export interface VisitOptions {
  replace?: boolean;
  transition?: TransitionKind;
  skipAnimation?: boolean;
}

export const ROOT_TABS = [
  'games',
  'puzzles',
  'review',
  'history',
  'more',
] as const;
export type RootTab = (typeof ROOT_TABS)[number];

export function isRootTabRoute(route: MobileRoute): boolean {
  if (
    route.screen !== 'games' &&
    route.screen !== 'puzzles' &&
    route.screen !== 'review' &&
    route.screen !== 'history' &&
    route.screen !== 'more'
  ) {
    return false;
  }
  if (route.screen === 'puzzles' && route.puzzle?.view === 'solve') {
    return false;
  }
  if (route.screen === 'history' && route.historyGameId) {
    return false;
  }
  return true;
}

export function routeIdentityKey(route: MobileRoute): string {
  if (route.screen === 'puzzles') {
    return route.puzzle?.view === 'solve' ? 'puzzles:solve' : 'tab:puzzles';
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
  if (legacyScreen === 'play') return { ...raw, screen: 'games' };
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

export function useMobileFlow() {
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
    if (!mobile) return;
    if (!initializedRef.current) {
      safeHistoryReplace({
        ...history.state,
        openChessScreen: library,
        openChessNavIndex: 0,
      });
      routeRef.current = library;
      navIndexRef.current = 0;
      setRoute(library);
      setTransition({ id: 0, kind: 'none', from: library, to: library });
      initializedRef.current = true;
    } else if (history.state?.openChessScreen) {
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
          pendingBackRef.current = false;
          backTimerRef.current = null;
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
