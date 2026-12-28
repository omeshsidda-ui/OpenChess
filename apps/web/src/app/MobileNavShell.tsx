import {
  memo,
  useCallback,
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
  route: MobileRoute;
};

type RouteRenderMeta = {
  tabEnterToken: number;
  isActive: boolean;
};

type NavState = {
  lastKey: string;
  lastTransitionId: number;
  leaving: LeavingSnapshot | null;
  activeAnim: { id: number; kind: 'push' | 'pop' } | null;
  tabEnter: { key: string | null; token: number };
};

type Props = {
  route: MobileRoute;
  transition: MobileTransition;
  theme: 'dark' | 'light';
  onClearTransition: (id: number) => void;
  onSelectTab: (tab: RootTab) => void;
  renderRoute: (route: MobileRoute, meta?: RouteRenderMeta) => ReactNode;
};

type KeepAliveTabPaneProps = {
  route: MobileRoute;
  theme: 'dark' | 'light';
  isActive: boolean;
  tabEnterToken: number;
  renderRoute: (route: MobileRoute, meta?: RouteRenderMeta) => ReactNode;
};

const KeepAliveTabPane = memo(
  function KeepAliveTabPane({
    route,
    isActive,
    tabEnterToken,
    renderRoute,
  }: KeepAliveTabPaneProps) {
    return <>{renderRoute(route, { tabEnterToken, isActive })}</>;
  },
  (prev, next) => !next.isActive && prev.theme === next.theme,
);

type PushedPaneContentProps = {
  route: MobileRoute;
  tabEnterToken: number;
  isLeaving: boolean;
  renderRoute: (route: MobileRoute, meta?: RouteRenderMeta) => ReactNode;
};

const PushedPaneContent = memo(
  function PushedPaneContent({
    route,
    tabEnterToken,
    isLeaving,
    renderRoute,
  }: PushedPaneContentProps) {
    return <>{renderRoute(route, { tabEnterToken, isActive: !isLeaving })}</>;
  },
  (_prev, next) => next.isLeaving,
);

function isFixedPaneRoute(route: MobileRoute): boolean {
  if (route.screen === 'games' || route.screen === 'puzzles') return true;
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
  if (isCurrentRoot && !visitedTabs.has(activeTab)) {
    const next = new Set(visitedTabs);
    next.add(activeTab);
    setVisitedTabs(next);
  }

  const [lastPuzzleHubView, setLastPuzzleHubView] = useState<
    'path' | 'browse' | 'themes' | 'history'
  >(() =>
    route.screen === 'puzzles' &&
    route.puzzle?.view &&
    route.puzzle.view !== 'solve'
      ? route.puzzle.view
      : 'path',
  );
  if (
    route.screen === 'puzzles' &&
    route.puzzle?.view &&
    route.puzzle.view !== 'solve' &&
    lastPuzzleHubView !== route.puzzle.view
  ) {
    setLastPuzzleHubView(route.puzzle.view);
  }

  const [nav, setNav] = useState<NavState>(() => ({
    lastKey: currentKey,
    lastTransitionId: transition.id,
    leaving: null,
    activeAnim: null,
    tabEnter: { key: null, token: 0 },
  }));

  if (nav.lastKey !== currentKey || nav.lastTransitionId !== transition.id) {
    const keyChanged = nav.lastKey !== currentKey;
    if (
      keyChanged &&
      (transition.kind === 'push' || transition.kind === 'pop')
    ) {
      if (prefersReducedMotion()) {
        setNav({
          lastKey: currentKey,
          lastTransitionId: transition.id,
          leaving: null,
          activeAnim: null,
          tabEnter: nav.tabEnter,
        });
      } else {
        const fromKey = routeIdentityKey(transition.from);
        const fromRoot = isRootTabRoute(transition.from);
        setNav({
          lastKey: currentKey,
          lastTransitionId: transition.id,
          leaving: {
            id: transition.id,
            kind: transition.kind,
            key: fromKey,
            isRoot: fromRoot,
            route: transition.from,
          },
          activeAnim: { id: transition.id, kind: transition.kind },
          tabEnter: nav.tabEnter,
        });
      }
    } else if (transition.kind === 'tab') {
      const nextToken = keyChanged
        ? nav.tabEnter.token + 1
        : nav.tabEnter.token;
      const shouldAnimateTab =
        keyChanged && !prefersReducedMotion() && activeTab !== 'puzzles';
      setNav({
        lastKey: currentKey,
        lastTransitionId: transition.id,
        leaving: null,
        activeAnim: null,
        tabEnter: {
          key: shouldAnimateTab ? currentKey : null,
          token: nextToken,
        },
      });
    } else {
      setNav({
        lastKey: currentKey,
        lastTransitionId: transition.id,
        leaving: null,
        activeAnim: null,
        tabEnter: nav.tabEnter,
      });
    }
  }

  const { leaving, activeAnim, tabEnter } = nav;

  const scrollMemoryRef = useRef<Map<string, number>>(new Map());
  const focusMemoryRef = useRef<Map<string, HTMLElement>>(new Map());
  const paneRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const prevKeyRef = useRef(currentKey);
  const lastRestoredScrollRef = useRef<{
    key: string;
    historyGameId: string | undefined;
  } | null>(null);

  const setPaneRef = useCallback(
    (key: string) => (el: HTMLDivElement | null) => {
      if (el) paneRefs.current.set(key, el);
      else paneRefs.current.delete(key);
    },
    [],
  );

  const finishAnim = useCallback(
    (id: number) => {
      setNav((curr) =>
        curr.activeAnim?.id === id || curr.leaving?.id === id
          ? {
              ...curr,
              leaving: curr.leaving?.id === id ? null : curr.leaving,
              activeAnim: curr.activeAnim?.id === id ? null : curr.activeAnim,
            }
          : curr,
      );
      onClearTransition(id);
    },
    [onClearTransition],
  );

  // Capture outgoing scroll/focus and manage keyboard focus when route changes.
  useLayoutEffect(() => {
    const prevKey = prevKeyRef.current;
    if (prevKey === currentKey) return;
    prevKeyRef.current = currentKey;

    const prevEl = paneRefs.current.get(prevKey);
    if (prevEl) {
      // Do not overwrite saved scroll with 0 when hidden={true} collapsed layout before commit.
      if (!prevEl.hidden) {
        scrollMemoryRef.current.set(prevKey, prevEl.scrollTop);
      }
      const activeEl = document.activeElement;
      if (activeEl instanceof HTMLElement && prevEl.contains(activeEl)) {
        focusMemoryRef.current.set(prevKey, activeEl);
      }
    }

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
  }, [currentKey, transition.kind]);

  // Schedule push/pop fallback settle timer, or clear non-animated transitions immediately.
  useLayoutEffect(() => {
    if (activeAnim) {
      const duration = activeAnim.kind === 'push' ? PUSH_MS : POP_MS;
      const timer = window.setTimeout(() => {
        finishAnim(activeAnim.id);
      }, duration + 80);
      return () => window.clearTimeout(timer);
    }
    if (transition.kind !== 'none') {
      onClearTransition(transition.id);
    }
  }, [
    activeAnim,
    transition.id,
    transition.kind,
    finishAnim,
    onClearTransition,
  ]);

  // Clear tab-enter settle animation class after its short duration.
  useLayoutEffect(() => {
    if (!tabEnter.key) return;
    const token = tabEnter.token;
    const timer = window.setTimeout(() => {
      setNav((curr) =>
        curr.tabEnter.token === token
          ? { ...curr, tabEnter: { ...curr.tabEnter, key: null } }
          : curr,
      );
    }, 180);
    return () => window.clearTimeout(timer);
  }, [tabEnter.key, tabEnter.token]);

  // Restore scroll position & scrolled header indicator when switching or returning to a pane.
  useLayoutEffect(() => {
    const last = lastRestoredScrollRef.current;
    if (
      last &&
      last.key === currentKey &&
      last.historyGameId === route.historyGameId
    ) {
      return;
    }
    lastRestoredScrollRef.current = {
      key: currentKey,
      historyGameId: route.historyGameId,
    };
    const el = paneRefs.current.get(currentKey);
    if (!el) return;
    const isFreshPush = transition.kind === 'push' && !route.historyGameId;
    const saved = isFreshPush
      ? 0
      : (scrollMemoryRef.current.get(currentKey) ?? 0);
    if (!isFixedPaneRoute(route)) {
      el.scrollTop = saved;
    }
    el.dataset.scrolled = el.scrollTop > 4 ? 'true' : 'false';
  }, [currentKey, route, transition.kind]);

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
      const scroller =
        el?.querySelector<HTMLElement>('[data-pane-scroll="true"]') ?? el;
      scroller?.scrollTo({ top: 0, behavior: getScrollBehavior() });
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
      tab === 'puzzles' || tab === 'games' ? 'is-fixed-pane' : '',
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
        ? { screen: 'puzzles', puzzle: { view: lastPuzzleHubView } }
        : { screen: tab };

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
          if (tab !== 'puzzles' && tab !== 'games')
            handleScroll(paneKey, e.currentTarget);
        }}
      >
        <KeepAliveTabPane
          route={tabRoute}
          theme={theme}
          isActive={isActive}
          tabEnterToken={tabEnter.token}
          renderRoute={renderRoute}
        />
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

  const pushedPanes: Array<
    | { kind: 'leaving'; key: string; snapshot: LeavingSnapshot }
    | { kind: 'active'; key: string }
  > = [];
  if (leaving && !leaving.isRoot && leaving.key !== currentKey) {
    pushedPanes.push({ kind: 'leaving', key: leaving.key, snapshot: leaving });
  }
  if (!isCurrentRoot) {
    pushedPanes.push({ kind: 'active', key: currentKey });
  }

  return (
    <div className="oc-mobile-shell" data-theme={theme}>
      <div className="oc-nav-stage">
        {Array.from(visitedTabs).map((tab) => renderTabPane(tab))}

        {pushedPanes.map((pane) => {
          if (pane.kind === 'leaving') {
            const snap = pane.snapshot;
            const leavingClass = [
              'oc-nav-pane',
              'is-pushed',
              'is-leaving',
              snap.kind === 'push' ? 'is-leaving-push' : 'is-leaving-pop',
              isFixedPaneRoute(snap.route) ? 'is-fixed-pane' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <div
                key={pane.key}
                ref={setPaneRef(pane.key)}
                className={leavingClass}
                data-pane-key={pane.key}
                aria-hidden="true"
                inert
                onAnimationEnd={(e) => {
                  if (e.target !== e.currentTarget || !activeAnim) return;
                  if (isPopping && isCurrentRoot) {
                    finishAnim(activeAnim.id);
                  }
                }}
              >
                <PushedPaneContent
                  route={snap.route}
                  tabEnterToken={tabEnter.token}
                  isLeaving
                  renderRoute={renderRoute}
                />
              </div>
            );
          }

          return (
            <div
              key={pane.key}
              ref={setPaneRef(pane.key)}
              className={pushedPaneClass}
              data-pane-key={pane.key}
              data-active="true"
              onAnimationEnd={(e) => {
                if (e.target !== e.currentTarget || !activeAnim) return;
                if (isPushing || isPopping) {
                  finishAnim(activeAnim.id);
                }
              }}
              onScroll={(e) => {
                if (!isFixedPaneRoute(route))
                  handleScroll(pane.key, e.currentTarget);
              }}
            >
              <PushedPaneContent
                route={route}
                tabEnterToken={tabEnter.token}
                isLeaving={false}
                renderRoute={renderRoute}
              />
            </div>
          );
        })}

        {activeAnim && (
          <div
            key={`scrim:${activeAnim.id}`}
            className={`oc-nav-scrim ${activeAnim.kind === 'push' ? 'is-push' : 'is-pop'}`}
            aria-hidden="true"
          />
        )}
      </div>

      <footer
        className={tabBarClass}
        data-active-tab={activeTab}
        data-puzzle-view={
          route.screen === 'puzzles'
            ? (route.puzzle?.view ?? 'path')
            : undefined
        }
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
