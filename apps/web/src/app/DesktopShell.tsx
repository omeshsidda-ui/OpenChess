import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import type { ImportedGame } from '@/shared/data';
import type { PassAndPlayControl } from '@/features/pass-and-play/usePassAndPlay';
import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ChevronDown, Moon, Sun } from 'lucide-react';
import { AboutOpenChess } from '@/shared/components/AboutOpenChess';
import {
  BoardSettingsSection,
  CoachReviewSettingsSection,
  GameplaySettingsSection,
} from '@/shared/components/AppSettings';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import type { BotGameControl } from '@/features/bots/useBotGame';
import knight from '@/shared/assets/openchess-knight.webp';
import wordmark from '@/shared/assets/openchess-wordmark.webp';
import type { LichessAccountControl } from '@/features/play-online/LichessAccountUI';
import type { OnlineSeekConfig } from '@/features/play-online/MobilePlayOnline';
import type { LichessGameControl } from '@/features/play-online/PlayOnlinePanel';
import type {
  PuzzleMode,
  PuzzleView,
  PuzzlesControl,
} from '@/features/puzzles/usePuzzles';
import {
  DESKTOP_NAV,
  DESKTOP_NAV_GROUPS,
  type ComingSoonFeatureId,
  type DesktopNavGroup,
} from './navConfig';
import {
  DesktopPlaySwitcher,
  type DesktopPlayModeId,
} from './DesktopPlaySwitcher';
import type { DesktopScreen } from './useDesktopFlow';
import type { WatchRouteState } from '@/shared/lib/navigationTypes';
import '@/features/review/review.css';

const ReviewWorkspace = lazy(() =>
  import('@/features/review/ReviewWorkspace').then((m) => ({
    default: m.ReviewWorkspace,
  })),
);
const MobileSheet = lazy(() =>
  import('@/features/review/MobileSheet').then((m) => ({
    default: m.MobileSheet,
  })),
);
const DesktopPlayBots = lazy(() =>
  import('@/features/bots/DesktopPlayBots').then((m) => ({
    default: m.DesktopPlayBots,
  })),
);
const DesktopPassAndPlay = lazy(
  () => import('@/features/pass-and-play/DesktopPassAndPlay'),
);
const DesktopComingSoonView = lazy(() =>
  import('./DesktopHubViews').then((m) => ({
    default: m.DesktopComingSoonView,
  })),
);
const DesktopOpeningsView = lazy(() =>
  import('@/features/openings/DesktopOpeningsView').then((m) => ({
    default: m.DesktopOpeningsView,
  })),
);
const DesktopPuzzlesRouter = lazy(() =>
  import('@/features/puzzles/DesktopPuzzlesRouter').then((m) => ({
    default: m.DesktopPuzzlesRouter,
  })),
);
const DesktopPlayOnlineView = lazy(() =>
  import('@/features/play-online/PlayOnlinePanel').then((m) => ({
    default: m.DesktopPlayOnlineView,
  })),
);
const DesktopWatchRouter = lazy(() =>
  import('@/features/watch/DesktopWatchRouter').then((m) => ({
    default: m.DesktopWatchRouter,
  })),
);

function prefetchDesktopGroup(groupId: DesktopNavGroup['id']) {
  if (groupId === 'play') {
    void import('@/features/bots/DesktopPlayBots').catch(() => {});
    void import('@/features/bots/PlayBotsSetup').catch(() => {});
    void import('@/features/play-online/PlayOnlinePanel').catch(() => {});
    void import('@/features/pass-and-play/DesktopPassAndPlay').catch(() => {});
  } else if (groupId === 'puzzles') {
    void import('@/features/puzzles/DesktopPuzzlesRouter').catch(() => {});
    void import('@/features/puzzles/PuzzlePath').catch(() => {});
  } else if (groupId === 'watch') {
    void import('@/features/watch/DesktopWatchRouter').catch(() => {});
  } else {
    void import('@/features/review/ReviewWorkspace').catch(() => {});
    void import('@/features/review/EvalChart').catch(() => {});
    void import('@/features/openings/DesktopOpeningsView').catch(() => {});
  }
}

function prefetchDesktopItem(itemId: string) {
  if (itemId === 'play-bots') {
    void import('@/features/bots/DesktopPlayBots').catch(() => {});
    void import('@/features/bots/PlayBotsSetup').catch(() => {});
  } else if (itemId === 'play-online') {
    void import('@/features/play-online/PlayOnlinePanel').catch(() => {});
  } else if (itemId === 'puzzles') {
    void import('@/features/puzzles/PuzzlePath').catch(() => {});
  } else if (itemId === 'daily-puzzle') {
    void import('@/features/puzzles/PuzzlesPanel').catch(() => {});
  } else if (itemId === 'puzzles-by-theme') {
    void import('@/features/puzzles/PuzzleBrowse').catch(() => {});
  } else if (itemId === 'openings') {
    void import('@/features/openings/OpeningsExplorer').catch(() => {});
  } else if (itemId === 'review' || itemId === 'explore') {
    void import('@/features/review/ReviewWorkspace').catch(() => {});
  } else if (itemId.startsWith('watch')) {
    void import('@/features/watch/DesktopWatchRouter').catch(() => {});
  }
}

export type DesktopShellProps = {
  theme: 'dark' | 'light';
  onThemeChange: () => void;
  boardSounds?: BoardSoundsControl;
  notice?: string;
  onImport: () => void;
  screen: DesktopScreen;
  comingSoon?: ComingSoonFeatureId;
  watch?: WatchRouteState;
  gameId: string;
  importOpen?: boolean;
  home: (openSettings: () => void) => React.ReactNode;
  historyView: (openSettings: () => void) => React.ReactNode;
  statsView: React.ReactNode;
  botGame: BotGameControl;
  passAndPlay: PassAndPlayControl;
  onPassAndPlay: () => void;
  lichessAccount?: LichessAccountControl;
  lichessGame?: LichessGameControl;
  onlineSeekConfig: OnlineSeekConfig;
  onOnlineSeekConfigChange: (next: OnlineSeekConfig) => void;
  puzzles: PuzzlesControl;
  onHome: () => void;
  onPlayPrimary: () => void;
  onSwitchPlayMode: (mode: DesktopPlayModeId) => void;
  onPlayBots: () => void;
  onPlayOnline?: () => void;
  onPuzzles: (options?: { view?: PuzzleView; mode?: PuzzleMode }) => void;
  onExplorePuzzlePosition: () => void;
  onHistory: () => void;
  onStats: () => void;
  onFinishedHistory: (entry: ImportedGame) => void;
  onOpenings: () => void;
  onExploreMode: () => void;
  onExploreOpeningLine: (pgn: string, ply: number, flipped?: boolean) => void;
  onComingSoon: (id: ComingSoonFeatureId) => void;
  onTrain: () => void;
  onWatch: (watch?: WatchRouteState, replace?: boolean) => void;
  onReviewWatchGame: (pgn: string, entry: ImportedGame) => void;
  onReview: () => void;
  onBack: () => void;
  onStart: () => void;
  onGuidedMove: (id: string) => void;
  onNextKey: () => void;
  hasNextKey: boolean;
  onFlip: () => void;
  settings: (dismiss: () => void) => React.ReactNode;
  showTakeaways: boolean;
};

export function DesktopShell(p: DesktopShellProps) {
  const home = p.screen === 'home';
  const historyScreen = p.screen === 'history';
  const statsScreen = p.screen === 'stats';
  const comingSoonScreen = p.screen === 'coming-soon';
  const passAndPlay = p.screen === 'pass-and-play';
  const playBots = p.screen === 'play-bots';
  const playOnline = p.screen === 'play-online';
  const puzzlesScreen = p.screen === 'puzzles';
  const openingsScreen = p.screen === 'openings';
  const watchScreen = p.screen === 'watch';
  const trainScreen = p.screen === 'train';
  const [showSkills, setShowSkills] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<{
    id: DesktopNavGroup['id'];
    top: number;
    left: number;
  } | null>(null);
  const closeMenuTimer = useRef<number | undefined>(undefined);
  const settings = useRef<HTMLDialogElement>(null);
  const reviewTitle = useRef<HTMLHeadingElement>(null);
  const openingsFlipRef = useRef<(() => void) | null>(null);
  const watchFlipRef = useRef<(() => void) | null>(null);
  const { requestClose: requestCloseSettings } = useDialogMotion(
    settings,
    settingsOpen,
    () => setSettingsOpen(false),
    160,
  );

  const routeKey = `${p.screen}:${p.comingSoon ?? ''}`;
  const [lastRouteKey, setLastRouteKey] = useState(routeKey);
  if (lastRouteKey !== routeKey) {
    setLastRouteKey(routeKey);
    if (showSkills) setShowSkills(false);
    if (openMenu) setOpenMenu(null);
    if (settingsOpen) setSettingsOpen(false);
  }

  useEffect(() => {
    return () => {
      if (closeMenuTimer.current !== undefined) {
        window.clearTimeout(closeMenuTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openMenu]);

  const openSettings = () => setSettingsOpen(true);
  const dismissSettings = () => requestCloseSettings();

  const isGroupActive = (groupId: DesktopNavGroup['id']) => {
    if (groupId === 'play') {
      return (
        playBots || playOnline || historyScreen || statsScreen || passAndPlay
      );
    }
    if (groupId === 'puzzles') {
      return puzzlesScreen;
    }
    if (groupId === 'watch') {
      return watchScreen;
    }
    return (
      p.screen === 'summary' ||
      p.screen === 'guided' ||
      openingsScreen ||
      trainScreen ||
      (comingSoonScreen && p.comingSoon === 'endgames')
    );
  };

  const openGroupFlyout = (groupId: DesktopNavGroup['id'], el: HTMLElement) => {
    if (closeMenuTimer.current !== undefined) {
      window.clearTimeout(closeMenuTimer.current);
      closeMenuTimer.current = undefined;
    }
    const rect = el.getBoundingClientRect();
    const sidebar = el.closest('.desktop-sidebar')?.getBoundingClientRect();
    setOpenMenu({
      id: groupId,
      top: Math.max(12, Math.min(rect.top, window.innerHeight - 260)),
      left: (sidebar?.right ?? rect.right) - 2,
    });
  };

  const scheduleCloseFlyout = () => {
    if (closeMenuTimer.current !== undefined) {
      window.clearTimeout(closeMenuTimer.current);
    }
    closeMenuTimer.current = window.setTimeout(() => {
      setOpenMenu(null);
    }, 120);
  };

  const handleGroupPrimary = (groupId: DesktopNavGroup['id']) => {
    setOpenMenu(null);
    if (groupId === 'play') p.onPlayPrimary();
    else if (groupId === 'puzzles') p.onPuzzles({ view: 'path' });
    else if (groupId === 'watch') p.onWatch({ section: 'hub' });
    else p.onReview();
  };

  const handleSubmenuItem = (itemId: string) => {
    setOpenMenu(null);
    if (itemId === 'play-bots') p.onPlayBots();
    else if (itemId === 'play-online') p.onPlayOnline?.();
    else if (itemId === 'pass-and-play') p.onPassAndPlay();
    else if (itemId === 'history') p.onHistory();
    else if (itemId === 'stats') p.onStats();
    else if (itemId === 'puzzles') p.onPuzzles({ view: 'path' });
    else if (itemId === 'daily-puzzle')
      p.onPuzzles({ view: 'solve', mode: 'daily' });
    else if (itemId === 'puzzles-by-theme') p.onPuzzles({ view: 'themes' });
    else if (itemId === 'review') p.onReview();
    else if (itemId === 'explore') p.onExploreMode();
    else if (itemId === 'openings') p.onOpenings();
    else if (itemId === 'import') p.onImport();
    else if (itemId === 'train') p.onTrain();
    else if (itemId === 'endgames') p.onComingSoon('endgames');
    else if (itemId === 'watch') p.onWatch({ section: 'hub' });
    else if (itemId === 'watch-events') p.onWatch({ section: 'events' });
    else if (itemId === 'watch-tv')
      p.onWatch({ section: 'tv', source: 'tv', channel: 'best' });
    else if (itemId === 'watch-streamers') p.onWatch({ section: 'streamers' });
  };

  const activeFlyoutGroup = openMenu
    ? DESKTOP_NAV_GROUPS.find((g) => g.id === openMenu.id)
    : undefined;

  const activeComingSoonId: ComingSoonFeatureId = p.comingSoon ?? 'endgames';

  return (
    <div className={`review-app desktop-shell ${p.theme}`} inert={p.importOpen}>
      <aside className="desktop-sidebar" aria-label="Sidebar">
        <button
          type="button"
          className="desktop-brand"
          aria-label="OpenChess home"
          aria-current={home ? 'page' : undefined}
          onClick={p.onHome}
        >
          <img
            className="desktop-wordmark"
            src={wordmark}
            width={128}
            height={38}
            alt=""
          />
          <img
            className="desktop-knight"
            src={knight}
            width={30}
            height={30}
            alt=""
          />
        </button>
        <nav aria-label="Main">
          {DESKTOP_NAV_GROUPS.map((group) => {
            const Icon = group.Icon;
            const current = isGroupActive(group.id);
            const expanded = openMenu?.id === group.id;
            return (
              <div
                key={group.id}
                className="desktop-nav-group"
                onMouseEnter={(e) => {
                  prefetchDesktopGroup(group.id);
                  openGroupFlyout(group.id, e.currentTarget);
                }}
                onMouseLeave={scheduleCloseFlyout}
              >
                <button
                  type="button"
                  className={`desktop-nav-btn nav-${group.id}`}
                  aria-label={group.label}
                  aria-current={current ? 'page' : undefined}
                  aria-expanded={expanded}
                  aria-haspopup="menu"
                  onClick={() => handleGroupPrimary(group.id)}
                  onFocus={(e) => {
                    prefetchDesktopGroup(group.id);
                    openGroupFlyout(group.id, e.currentTarget);
                  }}
                >
                  <Icon size={19} className="desktop-nav-icon" />
                  <span>{group.label}</span>
                </button>
              </div>
            );
          })}
        </nav>
        <div className="desktop-preferences">
          <button
            type="button"
            className="theme-btn"
            aria-label={
              p.theme === 'dark'
                ? 'Switch to light theme'
                : 'Switch to dark theme'
            }
            onClick={p.onThemeChange}
          >
            {p.theme === 'dark' ? (
              <Sun size={19} aria-hidden="true" />
            ) : (
              <Moon size={19} aria-hidden="true" />
            )}
            <span>{p.theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>
          <button
            type="button"
            aria-label={DESKTOP_NAV.settings.label}
            onClick={openSettings}
          >
            <DESKTOP_NAV.settings.Icon size={19} aria-hidden="true" />
            <span>{DESKTOP_NAV.settings.label}</span>
          </button>
        </div>
      </aside>
      {activeFlyoutGroup && openMenu && (
        <div
          className="desktop-submenu"
          role="menu"
          aria-label={`${activeFlyoutGroup.label} menu`}
          style={{ top: `${openMenu.top}px`, left: `${openMenu.left}px` }}
          onMouseEnter={() => {
            if (closeMenuTimer.current !== undefined) {
              window.clearTimeout(closeMenuTimer.current);
              closeMenuTimer.current = undefined;
            }
          }}
          onMouseLeave={scheduleCloseFlyout}
        >
          {activeFlyoutGroup.items.map((item) => {
            const SubIcon = item.Icon;
            return (
              <React.Fragment key={item.id}>
                {item.dividerBefore && (
                  <div className="desktop-submenu-divider" role="separator" />
                )}
                <button
                  type="button"
                  role="menuitem"
                  className="desktop-submenu-item"
                  onMouseEnter={() => prefetchDesktopItem(item.id)}
                  onFocus={() => prefetchDesktopItem(item.id)}
                  onClick={() => handleSubmenuItem(item.id)}
                >
                  <SubIcon size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <em className="desktop-submenu-badge">{item.badge}</em>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </div>
      )}
      <dialog
        ref={settings}
        className="desktop-settings"
        aria-labelledby="desktop-settings-title"
        onCancel={(event) => {
          event.preventDefault();
          dismissSettings();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dismissSettings();
        }}
      >
        <div className="desktop-settings-body">
          <header>
            <h2 id="desktop-settings-title">Settings</h2>
            <button type="button" onClick={dismissSettings}>
              Done
            </button>
          </header>
          {!home &&
            !historyScreen &&
            !statsScreen &&
            !comingSoonScreen &&
            !trainScreen &&
            !(
              watchScreen &&
              (!p.watch ||
                p.watch.section === 'hub' ||
                p.watch.section === 'events' ||
                p.watch.section === 'streamers' ||
                p.watch.section === 'schedule')
            ) &&
            !(puzzlesScreen && p.puzzles.view !== 'solve') && (
              <div className="desktop-settings-options">
                <button
                  type="button"
                  onClick={() => {
                    if (openingsScreen) openingsFlipRef.current?.();
                    else if (watchScreen) watchFlipRef.current?.();
                    else if (puzzlesScreen) p.puzzles.flipBoard();
                    else if (playOnline) p.lichessGame?.flipBoard();
                    else p.onFlip();
                  }}
                >
                  Flip board
                </button>
              </div>
            )}
          <GameplaySettingsSection
            boardSounds={p.boardSounds}
            theme={p.theme}
            onThemeChange={p.onThemeChange}
          />
          <BoardSettingsSection showPreview />
          <CoachReviewSettingsSection />
          {p.settings(dismissSettings)}
          <details className="desktop-about-openchess">
            <summary>
              About OpenChess
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <AboutOpenChess />
          </details>
        </div>
      </dialog>
      {showSkills && (
        <ErrorBoundary
          resetKey="desktop:skills"
          onReturnHome={() => setShowSkills(false)}
        >
          <Suspense fallback={null}>
            <MobileSheet
              desktop
              kind="skills"
              onClose={() => setShowSkills(false)}
            />
          </Suspense>
        </ErrorBoundary>
      )}
      {home ? (
        <main className="desktop-library">
          {p.notice && <p role="status">{p.notice}</p>}
          {p.home(openSettings)}
        </main>
      ) : statsScreen ? (
        <main className="desktop-library">{p.statsView}</main>
      ) : historyScreen ? (
        <main className="desktop-library">{p.historyView(openSettings)}</main>
      ) : comingSoonScreen || trainScreen ? (
        <ErrorBoundary resetKey={p.screen} onReturnHome={p.onHome}>
          <Suspense fallback={null}>
            <DesktopComingSoonView
              featureId={trainScreen ? 'train' : activeComingSoonId}
              onBack={p.onBack}
              onPlayBots={p.onPlayBots}
              onGameReview={p.onReview}
            />
          </Suspense>
        </ErrorBoundary>
      ) : watchScreen ? (
        <ErrorBoundary resetKey={p.screen} onReturnHome={p.onHome}>
          <Suspense fallback={null}>
            <DesktopWatchRouter
              watchState={p.watch}
              onNavigate={p.onWatch}
              onBack={() =>
                p.watch && p.watch.section !== 'hub'
                  ? p.onWatch({ section: 'hub' })
                  : p.onBack()
              }
              onRegisterFlip={(fn) => {
                watchFlipRef.current = fn;
              }}
              onReviewGame={p.onReviewWatchGame}
            />
          </Suspense>
        </ErrorBoundary>
      ) : puzzlesScreen ? (
        <ErrorBoundary resetKey={p.screen} onReturnHome={p.onHome}>
          <Suspense fallback={null}>
            <DesktopPuzzlesRouter
              puzzles={p.puzzles}
              boardSounds={p.boardSounds}
              theme={p.theme}
              reviewTitleRef={reviewTitle}
              onBack={p.onBack}
              onOpenSettings={openSettings}
              onExplorePosition={p.onExplorePuzzlePosition}
            />
          </Suspense>
        </ErrorBoundary>
      ) : playOnline && p.lichessAccount && p.lichessGame ? (
        <ErrorBoundary resetKey={p.screen} onReturnHome={p.onHome}>
          <Suspense fallback={null}>
            <DesktopPlayOnlineView
              account={p.lichessAccount}
              game={p.lichessGame}
              seekConfig={p.onlineSeekConfig}
              onSeekConfigChange={p.onOnlineSeekConfigChange}
              boardSounds={p.boardSounds}
              reviewTitleRef={reviewTitle}
              playModeSwitcher={
                <DesktopPlaySwitcher
                  active="play-online"
                  onSelect={p.onSwitchPlayMode}
                />
              }
              onBack={p.onBack}
              onFinishedHistory={p.onFinishedHistory}
              onOpenSettings={openSettings}
              onPlayBots={p.onPlayBots}
            />
          </Suspense>
        </ErrorBoundary>
      ) : passAndPlay ? (
        <ErrorBoundary resetKey={p.screen} onReturnHome={p.onHome}>
          <Suspense fallback={null}>
            <DesktopPassAndPlay
              game={p.passAndPlay}
              boardSounds={p.boardSounds}
              reviewTitleRef={reviewTitle}
              playModeSwitcher={
                <DesktopPlaySwitcher
                  active="pass-and-play"
                  onSelect={p.onSwitchPlayMode}
                />
              }
              onBack={p.onBack}
              onOpenSettings={openSettings}
              onFinishedHistory={p.onFinishedHistory}
            />
          </Suspense>
        </ErrorBoundary>
      ) : playBots ? (
        <ErrorBoundary resetKey={p.screen} onReturnHome={p.onHome}>
          <Suspense fallback={null}>
            <DesktopPlayBots
              botGame={p.botGame}
              boardSounds={p.boardSounds}
              reviewTitleRef={reviewTitle}
              playModeSwitcher={
                <DesktopPlaySwitcher
                  active="play-bots"
                  onSelect={p.onSwitchPlayMode}
                />
              }
              onBack={p.onBack}
              onFinishedHistory={p.onFinishedHistory}
              onOpenSettings={openSettings}
            />
          </Suspense>
        </ErrorBoundary>
      ) : openingsScreen ? (
        <ErrorBoundary resetKey={p.screen} onReturnHome={p.onHome}>
          <Suspense fallback={null}>
            <DesktopOpeningsView
              boardSounds={p.boardSounds}
              reviewTitleRef={reviewTitle}
              onRegisterFlip={(fn) => {
                openingsFlipRef.current = fn;
              }}
              onBack={p.onBack}
              onOpenSettings={openSettings}
              onExploreLine={p.onExploreOpeningLine}
            />
          </Suspense>
        </ErrorBoundary>
      ) : (
        <ErrorBoundary resetKey={p.screen} onReturnHome={p.onHome}>
          <Suspense fallback={null}>
            <ReviewWorkspace
              screen={p.screen === 'guided' ? 'guided' : 'summary'}
              gameId={p.gameId}
              importOpen={p.importOpen}
              reviewTitleRef={reviewTitle}
              onOpenSettings={openSettings}
              onShowSkills={() => setShowSkills(true)}
              onBack={p.onBack}
              onStart={p.onStart}
              onGuidedMove={p.onGuidedMove}
              onNextKey={p.onNextKey}
              hasNextKey={p.hasNextKey}
              showTakeaways={p.showTakeaways}
            />
          </Suspense>
        </ErrorBoundary>
      )}
    </div>
  );
}
