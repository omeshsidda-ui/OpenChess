import type { StatsPerf } from '@/features/play-online/lichessStats';
import type { PuzzleThemeFilter } from '@/features/puzzles/puzzles';
import type { PuzzleMode, PuzzleView } from '@/features/puzzles/usePuzzles';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { ComingSoonFeatureId } from './navConfig';

export type LibraryPage =
  | 'games'
  | 'puzzles'
  | 'review'
  | 'history'
  | 'more'
  | 'play'
  | 'play-bots'
  | 'pass-and-play'
  | 'stats'
  | 'play-online'
  | 'openings'
  | 'settings'
  | 'board'
  | 'usernames'
  | 'about'
  | 'coming-soon';

type Screen =
  | LibraryPage
  | 'play-live'
  | 'play-online-live'
  | 'pass-and-play-live'
  | 'summary'
  | 'guided';
type Overlay =
  | 'options'
  | 'skills'
  | 'import'
  | 'more'
  | 'moves'
  | 'retry'
  | 'line';

interface Route {
  screen: Screen;
  overlay?: Overlay;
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

const library: Route = { screen: 'games' };
const narrow = window.matchMedia('(max-width: 680px)');
function subscribe(listener: () => void) {
  narrow.addEventListener('change', listener);
  return () => narrow.removeEventListener('change', listener);
}

export function useMobileFlow() {
  const mobile = useSyncExternalStore(subscribe, () => narrow.matches);
  const [route, setRoute] = useState<Route>(library);

  useEffect(() => {
    if (!mobile) return;
    history.replaceState({ ...history.state, openChessScreen: library }, '');
    setRoute(library);
    const restore = () => setRoute(history.state?.openChessScreen ?? library);
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [mobile]);

  function visit(next: Route, replace = false) {
    const current: Route | undefined = history.state?.openChessScreen;
    if (!replace && current && Object.keys(next).length === 1 &&
        Object.keys(current).length === 1 && next.screen === current.screen) return;
    const state = { ...history.state, openChessScreen: next };
    if (replace) history.replaceState(state, '');
    else history.pushState(state, '');
    setRoute(next);
  }

  function back(fallback: Screen) {
    if (
      (history.state?.openChessScreen && route.screen !== 'games') ||
      route.overlay
    )
      history.back();
    else visit({ screen: fallback }, true);
  }

  return { mobile, route, visit, back };
}
