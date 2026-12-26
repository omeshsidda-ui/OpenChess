import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { MOBILE_TABS } from '@/app/navConfig';
import { prefetchMobileScreen } from '@/app/mobilePrefetch';
import {
  isRootTabRoute,
  routeIdentityKey,
  type LibraryPage,
  type MobileRoute,
  type MobileTransition,
  type RootTab,
} from '@/app/useMobileFlow';
import { getScrollBehavior } from '@/shared/board/boardPreferences';
import { prefersReducedMotion, triggerHaptic } from '@/shared/lib/nativeMotion';
import './mobile-nav.css';

type LeavingSnapshot = {
  id: number;
  kind: 'push' | 'pop';
  key: string;
  isRoot: boolean;
  node: ReactNode;
  scrollTop: number;
};

type RouteRenderMeta = {
  tabEnterToken: number;
  isActive: boolean;
};

type Props = {
  route: MobileRoute;
  transition: MobileTransition;
  theme: 'dark' | 'light';
  onClearTransition: (id: number) => void;
  onSelectTab: (tab: RootTab) => void;
  renderRoute: (route: MobileRoute, meta?: RouteRenderMeta) => ReactNode;
};

function isFixedPaneRoute(route: MobileRoute): boolean {
  if (route.screen === 'puzzles') return true;
  if (
    route.screen === 'guided' ||
    route.screen === 'play-live' ||
    route.screen === 'play-online-live' ||
    route.screen === 'pass-and-play-live'
  ) {
    return true;
  }
  return route.overlay === 'line';
}

function getActiveRootTab(route: MobileRoute): RootTab {
  if (route.screen === 'puzzles') return 'puzzles';
  if (
    route.screen === 'review' ||
    route.screen === 'openings' ||
    route.screen === 'summary' ||
    route.screen === 'guided'
  ) {
    return 'review';
  }
  if (route.screen === 'history') return 'history';
  if (
    route.screen === 'more' ||
    route.screen === 'stats' ||
    route.screen === 'accounts' ||
    route.screen === 'board' ||
    route.screen === 'review-coach' ||
    route.screen === 'about'
  ) {
    return 'more';
  }
  return 'games';
}

const PUSH_MS = 290;
const POP_MS = 250;

export function MobileNavShell({
  route,
  transition,
  theme,
  onClearTransition,
  onSelectTab,
  renderRoute,
}: Props) {
  const isCurrentRoot = isRootTabRoute(route);
  const currentKey = routeIdentityKey(route);
  const activeTab = getActiveRootTab(route);

  // Track which root tabs have been visited so we keep them alive (preserving scroll & search state).
  const [visitedTabs, setVisitedTabs] = useState<Set<RootTab>>(() =>
    isCurrentRoot ? new Set([activeTab]) : new Set(['games']),
  );
  const scrollMemoryRef = useRef<Map<string, number>>(new Map());
  const focusMemoryRef = useRef<Map<string, HTMLElement>>(new Map());
  const cachedTabNodesRef = useRef<Map<RootTab, ReactNode>>(new Map());
  const lastThemeRef = useRef(theme);
  const paneRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const prevRouteRef = useRef<MobileRoute>(route);
  const lastPuzzleHubViewRef = useRef<'path' | 'browse' | 'themes' | 'history'>(
    'path',
  );
  const prevNodeRef = useRef<ReactNode>(null);
  const currentNodeRef = useRef<ReactNode>(null);
  const transitionKindRef = useRef(transition.kind);
  const isFixedRouteRef = useRef(isFixedPaneRoute(route));
  const [leaving, setLeaving] = useState<LeavingSnapshot | null>(null);
  const [activeAnim, setActiveAnim] = useState<{
    id: number;
    kind: 'push' | 'pop';
  } | null>(null);
  const [tabEnter, setTabEnter] = useState<{
    key: string | null;
    token: number;
  }>({ key: null, token: 0 });
  const settleTimerRef = useRef<number | undefined>(undefined);
  const tabEnterTimerRef = useRef<number | undefined>(undefined);
  const tabEnterTokenRef = useRef(0);

  // Sync visited tabs when landing on a root tab.
  useEffect(() => {
    if (!isCurrentRoot) return;
    setVisitedTabs((prev) => {
      if (prev.has(activeTab)) return prev;
      const next = new Set(prev);
      next.add(activeTab);
      return next;
    });
  }, [isCurrentRoot, activeTab]);

  const setPaneRef = useCallback(
    (key: string) => (el: HTMLDivElement | null) => {
      if (el) paneRefs.current.set(key, el);
      else paneRefs.current.delete(key);
    },
    [],
  );

  // Clear stale cached tab nodes synchronously during render when theme switches.
  if (lastThemeRef.current !== theme) {
    lastThemeRef.current = theme;
    cachedTabNodesRef.current.clear();
  }

  const currentNode = renderRoute(route, {
    tabEnterToken: tabEnter.token,
    isActive: true,
  });
  currentNodeRef.current = currentNode;
  transitionKindRef.current = transition.kind;
  isFixedRouteRef.current = isFixedPaneRoute(route);
  if (isCurrentRoot) {
    cachedTabNodesRef.current.set(activeTab, currentNode);
  }
  if (
    route.screen === 'puzzles' &&
    route.puzzle?.view &&
    route.puzzle.view !== 'solve'
  ) {
    lastPuzzleHubViewRef.current = route.puzzle.view;
  }

  const finishAnim = useCallback(
    (id: number) => {
      window.clearTimeout(settleTimerRef.current);
      setLeaving((curr) => (curr?.id === id ? null : curr));
      setActiveAnim((curr) => (curr?.id === id ? null : curr));
      onClearTransition(id);
    },
    [onClearTransition],
  );

  // Capture outgoing scroll/focus and kick off GPU transition when route or transition changes.
  useLayoutEffect(() => {
    const prevRoute = prevRouteRef.current;
    const prevNode = prevNodeRef.current;
    const prevKey = routeIdentityKey(prevRoute);
    const prevEl = paneRefs.current.get(prevKey);
    if (prevEl && prevKey !== currentKey) {
      // Do not overwrite saved scroll with 0 when hidden={true} collapsed layout before commit.
      if (!prevEl.hidden) {
        scrollMemoryRef.current.set(prevKey, prevEl.scrollTop);
      }
      const activeEl = document.activeElement;
      if (activeEl instanceof HTMLElement && prevEl.contains(activeEl)) {
        focusMemoryRef.current.set(prevKey, activeEl);
      }
    }

    if (
      prevKey !== currentKey &&
      (transition.kind === 'push' || transition.kind === 'pop')
    ) {
      const reduced = prefersReducedMotion();
      if (reduced) {
        setLeaving(null);
        setActiveAnim(null);
        onClearTransition(transition.id);
      } else {
        const fromKey = routeIdentityKey(transition.from);
        const fromRoot = isRootTabRoute(transition.from);
        const fromEl = paneRefs.current.get(fromKey);
        const fromScroll =
          (fromEl && !fromEl.hidden ? fromEl.scrollTop : undefined) ??
          scrollMemoryRef.current.get(fromKey) ??
          0;
        setLeaving(
          fromRoot || !prevNode
            ? {
                id: transition.id,
                kind: transition.kind,
                key: fromKey,
                isRoot: fromRoot,
                node: null,
                scrollTop: fromScroll,
              }
            : {
                id: transition.id,
                kind: transition.kind,
                key: fromKey,
                isRoot: false,
                node: prevNode,
                scrollTop: fromScroll,
              },
        );
        setActiveAnim({ id: transition.id, kind: transition.kind });
        window.clearTimeout(settleTimerRef.current);
        const duration = transition.kind === 'push' ? PUSH_MS : POP_MS;
        settleTimerRef.current = window.setTimeout(() => {
          finishAnim(transition.id);
        }, duration + 80);
      }
    } else if (transition.kind === 'tab') {
      setLeaving(null);
      setActiveAnim(null);
      if (prevKey !== currentKey) {
        tabEnterTokenRef.current += 1;
        const nextToken = tabEnterTokenRef.current;
        window.clearTimeout(tabEnterTimerRef.current);
        // Let Puzzle Path's soft downward arrival glide be the sole motion on Puzzles tab.
        if (prefersReducedMotion() || activeTab === 'puzzles') {
          setTabEnter({ key: null, token: nextToken });
        } else {
          setTabEnter({ key: currentKey, token: nextToken });
          tabEnterTimerRef.current = window.setTimeout(() => {
            setTabEnter((curr) =>
              curr.token === nextToken ? { ...curr, key: null } : curr,
            );
          }, 180);
        }
      }
      onClearTransition(transition.id);
    }

    if (prevKey !== currentKey) {
      const nextPane = paneRefs.current.get(currentKey);
      if (transition.kind === 'pop') {
        const savedFocus = focusMemoryRef.current.get(currentKey);
        if (savedFocus?.isConnected && nextPane?.contains(savedFocus)) {
          savedFocus.focus({ preventScroll: true });
        }
      } else if (transition.kind === 'push') {
        const activeEl = document.activeElement;
        if (activeEl instanceof HTMLElement && prevEl?.contains(activeEl)) {
          const wasKeyboardFocus = activeEl.matches(':focus-visible');
          activeEl.blur();
          if (wasKeyboardFocus && nextPane) {
            const firstTarget = nextPane.querySelector<HTMLElement>(
              'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex="0"]',
            );
            firstTarget?.focus({ preventScroll: true });
          }
        }
      }
    }

    prevRouteRef.current = route;
    prevNodeRef.current = currentNodeRef.current;
  }, [
    currentKey,
    transition.id,
    transition.kind,
    transition.from,
    activeTab,
    route,
    finishAnim,
    onClearTransition,
  ]);

  // Restore scroll position & scrolled header indicator when switching or returning to a pane.
  useLayoutEffect(() => {
    const el = paneRefs.current.get(currentKey);
    if (!el) return;
    const isFreshPush =
      transitionKindRef.current === 'push' && !route.historyGameId;
    const saved = isFreshPush
      ? 0
      : (scrollMemoryRef.current.get(currentKey) ?? 0);
    if (!isFixedRouteRef.current) {
      el.scrollTop = saved;
    }
    el.dataset.scrolled = el.scrollTop > 4 ? 'true' : 'false';
  }, [currentKey, route.historyGameId]);

  // Restore leaving snapshot scroll offset if rendering an off-root pushed outgoing pane.
  useLayoutEffect(() => {
    if (!leaving || leaving.isRoot) return;
    const el = paneRefs.current.get(`leaving:${leaving.id}`);
    if (el) el.scrollTop = leaving.scrollTop;
  }, [leaving]);

  useEffect(() => {
    return () => {
      window.clearTimeout(settleTimerRef.current);
      window.clearTimeout(tabEnterTimerRef.current);
    };
  }, []);

  const handleScroll = useCallback((key: string, el: HTMLDivElement) => {
    const top = el.scrollTop;
    scrollMemoryRef.current.set(key, top);
    const scrolled = top > 4 ? 'true' : 'false';
    if (el.dataset.scrolled !== scrolled) {
      el.dataset.scrolled = scrolled;
    }
  }, []);

  const isPushing = activeAnim?.kind === 'push';
  const isPopping = activeAnim?.kind === 'pop';

  const tabBarEnteringPop =
    isPopping && isCurrentRoot && leaving && !leaving.isRoot;
  const tabBarLeavingPush = isPushing && !isCurrentRoot && leaving?.isRoot;
  const showTabBar = isCurrentRoot || Boolean(tabBarLeavingPush);

  const tabBarClass = [
    'library-footer',
    'oc-mobile-tabbar',
    tabBarEnteringPop ? 'is-entering-pop' : '',
    tabBarLeavingPush ? 'is-leaving-push' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const handleTabClick = (target: LibraryPage) => {
    triggerHaptic('light');
    if (isCurrentRoot && activeTab === target) {
      if (
        target === 'puzzles' &&
        route.puzzle &&
        route.puzzle.view !== 'path'
      ) {
        onSelectTab('puzzles');
        return;
      }
      const el = paneRefs.current.get(currentKey);
      el?.scrollTo({ top: 0, behavior: getScrollBehavior() });
      return;
    }
    onSelectTab(target as RootTab);
  };

  const renderTabPane = (tab: RootTab) => {
    const paneKey = `tab:${tab}`;
    const isActive = isCurrentRoot && activeTab === tab;
    const isLeavingTab = leaving?.isRoot && leaving.key === paneKey;
    const visible = isActive || isLeavingTab;
    const isTabEntering = isActive && tabEnter.key === paneKey;
    const paneClass = [
      'oc-nav-pane',
      tab === 'puzzles' ? 'is-fixed-pane' : '',
      isActive && isPopping && leaving && !leaving.isRoot
        ? 'is-entering-pop'
        : '',
      isTabEntering ? 'is-tab-entering' : '',
      isLeavingTab && isPushing ? 'is-leaving-push' : '',
      isLeavingTab ? 'is-leaving' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const tabRoute: MobileRoute = isActive
      ? route
      : tab === 'puzzles'
        ? { screen: 'puzzles', puzzle: { view: lastPuzzleHubViewRef.current } }
        : { screen: tab };

    let inactiveNode = cachedTabNodesRef.current.get(tab);
    if (!isActive && !inactiveNode) {
      inactiveNode = renderRoute(tabRoute, {
        tabEnterToken: tabEnter.token,
        isActive: false,
      });
      cachedTabNodesRef.current.set(tab, inactiveNode);
    }
    return (
      <div
        key={paneKey}
        ref={setPaneRef(paneKey)}
        className={paneClass}
        data-pane-key={paneKey}
        data-active={isActive ? 'true' : undefined}
        hidden={!visible}
        aria-hidden={!isActive || undefined}
        inert={!isActive || undefined}
        onAnimationEnd={(e) => {
          if (e.target !== e.currentTarget || !activeAnim) return;
          if (isActive && isPopping && leaving && !leaving.isRoot) {
            finishAnim(activeAnim.id);
          }
        }}
        onScroll={(e) => {
          if (tab !== 'puzzles') handleScroll(paneKey, e.currentTarget);
        }}
      >
        {isActive ? currentNode : inactiveNode}
      </div>
    );
  };

  const pushedPaneClass = [
    'oc-nav-pane',
    'is-pushed',
    isFixedPaneRoute(route) ? 'is-fixed-pane' : '',
    isPushing ? 'is-entering-push' : '',
    isPopping ? 'is-entering-pop' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="oc-mobile-shell" data-theme={theme}>
      <div className="oc-nav-stage">
        {Array.from(visitedTabs).map((tab) => renderTabPane(tab))}

        {leaving && !leaving.isRoot && (
          <div
            key={`leaving:${leaving.id}`}
            ref={setPaneRef(`leaving:${leaving.id}`)}
            className={[
              'oc-nav-pane',
              'is-pushed',
              'is-leaving',
              leaving.kind === 'push' ? 'is-leaving-push' : 'is-leaving-pop',
              leaving.key.startsWith('puzzles:') ||
              leaving.key === 'screen:guided' ||
              leaving.key === 'screen:play-live' ||
              leaving.key === 'screen:play-online-live' ||
              leaving.key === 'screen:pass-and-play-live'
                ? 'is-fixed-pane'
                : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-hidden="true"
            inert
          >
            {leaving.node}
          </div>
        )}

        {activeAnim && (
          <div
            key={`scrim:${activeAnim.id}`}
            className={`oc-nav-scrim ${activeAnim.kind === 'push' ? 'is-push' : 'is-pop'}`}
            aria-hidden="true"
          />
        )}

        {!isCurrentRoot && (
          <div
            key={currentKey}
            ref={setPaneRef(currentKey)}
            className={pushedPaneClass}
            data-pane-key={currentKey}
            data-active="true"
            onAnimationEnd={(e) => {
              if (e.target !== e.currentTarget || !activeAnim) return;
              if (isPushing || isPopping) {
                finishAnim(activeAnim.id);
              }
            }}
            onScroll={(e) => {
              if (!isFixedPaneRoute(route))
                handleScroll(currentKey, e.currentTarget);
            }}
          >
            {currentNode}
          </div>
        )}
      </div>

      <footer
        className={tabBarClass}
        data-active-tab={activeTab}
        data-theme={theme}
        hidden={!showTabBar}
        aria-hidden={!showTabBar || undefined}
      >
        <nav aria-label="Main">
          {MOBILE_TABS.map(([target, label, Icon]) => (
            <button
              key={target}
              type="button"
              aria-current={activeTab === target ? 'page' : undefined}
              onPointerDown={() => void prefetchMobileScreen(target)}
              onFocus={() => void prefetchMobileScreen(target)}
              onClick={() => handleTabClick(target)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
      </footer>
    </div>
  );
}
