import { useEffect, useRef, useState } from 'react';

export type DesktopScreen = 'home' | 'play' | 'summary' | 'guided';
type DesktopRoute = { screen: DesktopScreen; previous?: DesktopScreen };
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

  function visit(screen: DesktopScreen, replace = false) {
    const current: DesktopRoute = history.state?.openChessDesktop ?? home;
    if (screen === current.screen) {
      setRoute(current);
      return;
    }
    const next = {
      screen,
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

  return { screen: route.screen, visit, back };
}
