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

function normalizeRoute(raw: Route | undefined): Route {
  if (!raw) return { screen: 'games' };
  const legacyScreen = raw.screen as string;
  if (legacyScreen === 'play') return { ...raw, screen: 'games' };
  if (legacyScreen === 'settings') return { ...raw, screen: 'more' };
  if (legacyScreen === 'usernames') return { ...raw, screen: 'accounts' };
  return raw;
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
    const restore = () =>
      setRoute(normalizeRoute(history.state?.openChessScreen));
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [mobile]);

  function visit(next: Route, replace = false) {
    const normalized = normalizeRoute(next);
    const current = normalizeRoute(history.state?.openChessScreen);
    if (
      !replace &&
      Object.keys(normalized).length === 1 &&
      Object.keys(current).length === 1 &&
      normalized.screen === current.screen
    )
      return;
    const state = { ...history.state, openChessScreen: normalized };
    if (replace) history.replaceState(state, '');
    else history.pushState(state, '');
    setRoute(normalized);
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
