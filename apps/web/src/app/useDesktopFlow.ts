import type { StatsPerf } from '@/features/play-online/lichessStats';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComingSoonFeatureId } from './navConfig';
import type { PuzzleMode, PuzzleView } from '@/features/puzzles/usePuzzles';
import type { PuzzleThemeFilter } from '@/features/puzzles/puzzles';

export type DesktopScreen =
  | 'home'
  | 'play-bots'
  | 'pass-and-play'
  | 'stats'
  | 'play-online'
  | 'puzzles'
  | 'history'
  | 'openings'
  | 'coming-soon'
  | 'summary'
  | 'guided';

type DesktopRoute = {
  screen: DesktopScreen;
  comingSoon?: ComingSoonFeatureId;
  puzzleMode?: PuzzleMode;
  puzzleView?: PuzzleView;
  puzzleTheme?: PuzzleThemeFilter;
  puzzleReplayId?: string;
  previous?: DesktopScreen;
  statsPerf?: StatsPerf;
  matchId?: string;
  resumedFromHome?: boolean;
  historyGameId?: string;
};

const home: DesktopRoute = { screen: 'home' };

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

export function useDesktopFlow(mobile: boolean) {
  const [route, setRoute] = useState(home);
  const routeRef = useRef(route);
  const initialized = useRef(false);
  const pendingBackRef = useRef(false);
  const backTimerRef = useRef<number | null>(null);

  useEffect(() => {
    routeRef.current = route;
  }, [route]);

  useEffect(() => {
    if (mobile) return;
    if (!initialized.current) {
      safeHistoryReplace({ ...history.state, openChessDesktop: home });
      initialized.current = true;
    }
    const restore = () => {
      pendingBackRef.current = false;
      if (backTimerRef.current !== null) {
        window.clearTimeout(backTimerRef.current);
        backTimerRef.current = null;
      }
      setRoute(history.state?.openChessDesktop ?? home);
    };
    window.addEventListener('popstate', restore);
    return () => {
      window.removeEventListener('popstate', restore);
      if (backTimerRef.current !== null) {
        window.clearTimeout(backTimerRef.current);
        backTimerRef.current = null;
      }
      pendingBackRef.current = false;
    };
  }, [mobile]);

  const visit = useCallback(
    (
      screen: DesktopScreen,
      replaceOrOptions:
        | boolean
        | {
            replace?: boolean;
            newReview?: boolean;
            comingSoon?: ComingSoonFeatureId;
            puzzleMode?: PuzzleMode;
            puzzleView?: PuzzleView;
            puzzleTheme?: PuzzleThemeFilter;
            puzzleReplayId?: string;
            statsPerf?: StatsPerf;
            matchId?: string;
            resumedFromHome?: boolean;
            historyGameId?: string;
          } = false,
    ) => {
      const options =
        typeof replaceOrOptions === 'boolean'
          ? { replace: replaceOrOptions }
          : replaceOrOptions;
      const replace = options.replace ?? false;
      const comingSoon = options.comingSoon;
      const puzzleMode = options.puzzleMode;
      const puzzleView = options.puzzleView;
      const puzzleTheme = options.puzzleTheme;
      const puzzleReplayId = options.puzzleReplayId;
      const current: DesktopRoute = history.state?.openChessDesktop ?? home;
      if (
        !options.newReview &&
        screen === current.screen &&
        comingSoon === current.comingSoon &&
        puzzleMode === current.puzzleMode &&
        puzzleView === current.puzzleView &&
        puzzleTheme === current.puzzleTheme &&
        puzzleReplayId === current.puzzleReplayId &&
        options.matchId === current.matchId &&
        options.resumedFromHome === current.resumedFromHome &&
        options.historyGameId === current.historyGameId &&
        options.statsPerf === current.statsPerf
      ) {
        routeRef.current = current;
        setRoute(current);
        return;
      }
      const next: DesktopRoute = {
        screen,
        comingSoon,
        puzzleMode,
        puzzleView,
        puzzleTheme,
        puzzleReplayId,
        statsPerf: options.statsPerf,
        matchId: options.matchId,
        resumedFromHome: options.resumedFromHome,
        historyGameId: options.historyGameId,
        previous: replace ? current.previous : current.screen,
      };
      const state = { ...history.state, openChessDesktop: next };
      if (replace) safeHistoryReplace(state);
      else safeHistoryPush(state);
      routeRef.current = next;
      setRoute(next);
    },
    [],
  );

  const back = useCallback(
    (fallback: DesktopScreen) => {
      if (routeRef.current.previous) {
        if (pendingBackRef.current) return;
        pendingBackRef.current = true;
        if (backTimerRef.current !== null) {
          window.clearTimeout(backTimerRef.current);
        }
        backTimerRef.current = window.setTimeout(() => {
          pendingBackRef.current = false;
          backTimerRef.current = null;
        }, 400);
        history.back();
      } else {
        visit(fallback, true);
      }
    },
    [visit],
  );

  return {
    screen: route.screen,
    matchId: route.matchId,
    resumedFromHome: route.resumedFromHome,
    historyGameId: route.historyGameId,
    statsPerf: route.statsPerf,
    comingSoon: route.comingSoon,
    puzzleMode: route.puzzleMode,
    puzzleView: route.puzzleView,
    puzzleTheme: route.puzzleTheme,
    puzzleReplayId: route.puzzleReplayId,
    visit,
    back,
  };
}
