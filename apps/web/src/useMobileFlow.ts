import { useEffect, useState, useSyncExternalStore } from 'react';

type Screen = 'games' | 'summary' | 'guided';
type Overlay = 'import' | 'more' | 'moves' | 'retry' | 'line';
interface Route {
  screen: Screen;
  overlay?: Overlay;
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
