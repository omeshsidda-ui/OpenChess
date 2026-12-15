import { useEffect, useRef, useState } from 'react';
import type { ComingSoonFeatureId } from './navConfig';
import type { PuzzleMode, PuzzleView } from '@/features/puzzles/usePuzzles';

export type DesktopScreen =
  | 'home'
  | 'play'
  | 'play-bots'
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
  previous?: DesktopScreen;
};

const home: DesktopRoute = { screen: 'home' };

export function useDesktopFlow(mobile: boolean) {
  const [route, setRoute] = useState(home);
  const initialized = useRef(false);

  useEffect(() => {
    if (mobile) return;
    if (!initialized.current) {
      history.replaceState({ ...history.state, openChessDesktop: home }, '');
      initialized.current = true;
    }
    const restore = () => setRoute(history.state?.openChessDesktop ?? home);
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [mobile]);

  function visit(
    screen: DesktopScreen,
    replaceOrOptions:
      | boolean
      | {
          replace?: boolean;
          comingSoon?: ComingSoonFeatureId;
          puzzleMode?: PuzzleMode;
          puzzleView?: PuzzleView;
        } = false,
  ) {
    const options =
      typeof replaceOrOptions === 'boolean'
        ? { replace: replaceOrOptions }
        : replaceOrOptions;
    const replace = options.replace ?? false;
    const comingSoon = options.comingSoon;
    const puzzleMode = options.puzzleMode;
    const puzzleView = options.puzzleView;
    const current: DesktopRoute = history.state?.openChessDesktop ?? home;
    if (
      screen === current.screen &&
      comingSoon === current.comingSoon &&
      puzzleMode === current.puzzleMode &&
      puzzleView === current.puzzleView
    ) {
      setRoute(current);
      return;
    }
    const next: DesktopRoute = {
      screen,
      comingSoon,
      puzzleMode,
      puzzleView,
      previous: replace ? current.previous : current.screen,
    };
    const state = { ...history.state, openChessDesktop: next };
    if (replace) history.replaceState(state, '');
    else history.pushState(state, '');
    setRoute(next);
  }

  function back(fallback: DesktopScreen) {
    if (route.previous === fallback) history.back();
    else visit(fallback, true);
  }

  return {
    screen: route.screen,
    comingSoon: route.comingSoon,
    puzzleMode: route.puzzleMode,
    puzzleView: route.puzzleView,
    visit,
    back,
  };
}
