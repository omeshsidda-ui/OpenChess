import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useBoardSounds } from '@/shared/board/boardSounds';
import { CoachProvider } from '@/shared/coach/Coach';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { db, type ImportedGame } from '@/shared/data';
import { demoPgn } from '@/shared/lib/demo';
import { useOnlineGameActive } from '@/shared/lib/onlineGameLock';
import { readStorageItem } from '@/shared/lib/safeStorage';
import { useBotGame } from '@/features/bots/useBotGame';
import { PublicUsernamesManager } from '@/features/home/RecentGames';
import { useTrainingProgress } from '@/features/home/TrainingProgress';
import { useRecentGames } from '@/features/home/useRecentGames';
import { usePassAndPlay } from '@/features/pass-and-play/usePassAndPlay';
import { LICHESS_SEEK_POOLS } from '@/features/play-online/lichess';
import type { StatsPerf } from '@/features/play-online/lichessStats';
import type { OnlineSeekConfig } from '@/features/play-online/MobilePlayOnline';
import { useLichessAccount } from '@/features/play-online/useLichessAccount';
import { useLichessGame } from '@/features/play-online/useLichessGame';
import { usePuzzles } from '@/features/puzzles/usePuzzles';
import { ReviewWorkspaceProvider } from '@/features/review/ReviewWorkspaceContext';
import {
  errorText,
  useReviewController,
} from '@/features/review/useReviewController';
import { MobileNavShell } from './MobileNavShell';
import { createMobileRouteRenderer } from './MobileRouteRenderer';
import { useAppLifecycle } from './useAppLifecycle';
import { useDesktopFlow } from './useDesktopFlow';
import { useDesktopPuzzles } from './useDesktopPuzzles';
import { useMobileFlow } from './useMobileFlow';
import { useMobilePuzzles } from './useMobilePuzzles';

const ProfileStats = lazy(() =>
  import('@/features/home/ProfileStats').then((m) => ({
    default: m.ProfileStats,
  })),
);
const DesktopHome = lazy(() =>
  import('@/features/home/DesktopHome').then((m) => ({
    default: m.DesktopHome,
  })),
);
const DesktopHistory = lazy(() =>
  import('@/features/home/DesktopHome').then((m) => ({
    default: m.DesktopHistory,
  })),
);
const DesktopShell = lazy(() =>
  import('./DesktopShell').then((m) => ({ default: m.DesktopShell })),
);
const MobileSheet = lazy(() =>
  import('@/features/review/MobileSheet').then((m) => ({
    default: m.MobileSheet,
  })),
);
const LichessSettingsPanel = lazy(() =>
  import('@/features/play-online/LichessAccountUI').then((m) => ({
    default: m.LichessSettingsPanel,
  })),
);
const ImportDialog = lazy(() =>
  import('./ImportDialog').then((m) => ({ default: m.ImportDialog })),
);

export default function App() {
  const flow = useMobileFlow();
  const desktop = useDesktopFlow(flow.mobile);
  const sounds = useBoardSounds();
  const recent = useRecentGames();
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    readStorageItem('openchess-theme') === 'light' ? 'light' : 'dark',
  );
  const [onlineSeekConfig, setOnlineSeekConfig] = useState<OnlineSeekConfig>({
    pool: LICHESS_SEEK_POOLS[0],
    rated: true,
    colorPref: 'random',
    subView: 'seek',
  });
  const onlineLocked = useOnlineGameActive();
  const saved = useLiveQuery(
    async () => {
      try {
        return await db.games.orderBy('savedAt').reverse().toArray();
      } catch {
        return [];
      }
    },
    [],
    [],
  );

  const openRef = useRef<
    ((pgn: string, entry?: ImportedGame) => void) | undefined
  >(undefined);
  const passAndPlay = usePassAndPlay({
    recoverMatches: true,
    sounds,
    onReviewGame: (entry) => openRef.current?.(entry.pgn, entry),
  });
  const botGame = useBotGame({
    recoverMatches: true,
    sounds,
    onReviewGame: (entry) => openRef.current?.(entry.pgn, entry),
  });
  const lichessAccount = useLichessAccount({
    recent,
    defaultAutoSync: true,
  });
  const lichessGame = useLichessGame({
    token: lichessAccount.token,
    username: lichessAccount.profile?.username,
    sounds,
    onReviewGame: (entry) => openRef.current?.(entry.pgn, entry),
    onUnauthorized: () => lichessAccount.expireSession(),
  });
  const puzzles = usePuzzles({ sounds });
  const mobilePuzzles = useMobilePuzzles(flow, puzzles);
  const desktopPuzzles = useDesktopPuzzles(flow.mobile, desktop, puzzles);
  const progress = useTrainingProgress(puzzles, saved.length);

  const toggleTheme = () =>
    setTheme((value) => (value === 'dark' ? 'light' : 'dark'));

  const review = useReviewController({
    flow,
    desktop,
    sounds,
    recent,
    saved,
    onlineLocked,
    theme,
    onThemeChange: toggleTheme,
  });
  useLayoutEffect(() => {
    openRef.current = review.open;
  }, [review.open]);

  const lifecycle = useAppLifecycle({
    flow,
    desktop,
    recent,
    passAndPlay,
    botGame,
    lichessAccount,
    lichessGame,
    puzzles,
    mobilePuzzles,
    review,
    theme,
  });

  const renderStatsView = (initialPerf?: StatsPerf) => (
    <ProfileStats
      key={initialPerf ?? 'default'}
      account={lichessAccount}
      progress={progress}
      initialPerf={initialPerf}
      onConnect={() =>
        flow.mobile
          ? flow.visit({ screen: 'play-online' })
          : desktop.visit('play-online')
      }
      onBack={flow.mobile ? undefined : () => desktop.back('home')}
      onPlayBots={
        flow.mobile ? undefined : () => lifecycle.openLocalSetup('play-bots')
      }
      onImport={flow.mobile ? undefined : review.showImport}
    />
  );

  const renderMobileRoute = createMobileRouteRenderer({
    flow,
    sounds,
    recent,
    saved,
    theme,
    onThemeChange: toggleTheme,
    botGame,
    passAndPlay,
    lichessAccount,
    lichessGame,
    onlineSeekConfig,
    onOnlineSeekConfigChange: setOnlineSeekConfig,
    mobilePuzzles,
    progress,
    review,
    lifecycle,
    renderStatsView,
  });

  return (
    <CoachProvider
      game={review.gameId}
      paused={review.pausedForCoach}
      engineBusy={
        review.workspaceProps.analysisStatus === 'sweeping' ||
        review.workspaceProps.analysisStatus === 'refining'
      }
    >
      <ReviewWorkspaceProvider value={review.workspaceProps}>
        {!flow.mobile ? (
          <ErrorBoundary
            resetKey={desktop.screen}
            onReturnHome={() => desktop.visit('home', true)}
          >
            <Suspense fallback={null}>
              <DesktopShell
                theme={theme}
                onThemeChange={toggleTheme}
                boardSounds={sounds}
                notice={review.workspaceProps.notice}
                onImport={review.showImport}
                screen={desktop.screen}
                comingSoon={desktop.comingSoon}
                watch={desktop.watch}
                gameId={review.gameId}
                importOpen={review.isImportOpen}
                botGame={botGame}
                passAndPlay={passAndPlay}
                lichessAccount={lichessAccount}
                lichessGame={lichessGame}
                onlineSeekConfig={onlineSeekConfig}
                onOnlineSeekConfigChange={setOnlineSeekConfig}
                puzzles={desktopPuzzles}
                onHome={() => desktop.visit('home')}
                onPlayPrimary={lifecycle.openDesktopPlayPrimary}
                onSwitchPlayMode={lifecycle.switchDesktopPlayMode}
                onPassAndPlay={() => lifecycle.openLocalSetup('pass-and-play')}
                onPlayBots={() => lifecycle.openLocalSetup('play-bots')}
                onPlayOnline={() => desktop.visit('play-online')}
                onPuzzles={lifecycle.openDesktopPuzzles}
                onExplorePuzzlePosition={lifecycle.explorePuzzlePosition}
                onHistory={() => desktop.visit('history')}
                onStats={() => lifecycle.openStats()}
                onFinishedHistory={lifecycle.openFinishedHistory}
                onOpenings={() => desktop.visit('openings')}
                onExploreMode={() => review.startExplore(false)}
                onExploreOpeningLine={lifecycle.exploreOpeningLine}
                onComingSoon={(comingSoon) =>
                  desktop.visit('coming-soon', { comingSoon })
                }
                onTrain={() => desktop.visit('train')}
                onWatch={(watch, replace) =>
                  desktop.visit('watch', { watch, replace })
                }
                onReviewWatchGame={(pgn, entry) => review.safeOpen(pgn, entry)}
                onReview={() => desktop.visit('summary')}
                onBack={lifecycle.handleDesktopBack}
                onStart={() => review.showDesktopMove(review.firstReviewNodeId)}
                onGuidedMove={review.showDesktopMove}
                onNextKey={() =>
                  review.nextKeyId
                    ? review.navigate(review.nextKeyId)
                    : review.finishReview()
                }
                hasNextKey={review.hasNextKey}
                showTakeaways={review.showTakeaways}
                onFlip={lifecycle.handleDesktopFlip}
                home={(openSettings) => (
                  <DesktopHome
                    localResume={lifecycle.localResume}
                    recent={recent}
                    saved={saved}
                    resume={review.resume}
                    lichessAccount={lichessAccount}
                    onResumeOnlineGame={(active) =>
                      lifecycle.resumeOnlineGame(active, false)
                    }
                    progress={progress}
                    onStats={lifecycle.openStats}
                    onPlayOnline={(pool) => {
                      if (pool) {
                        setOnlineSeekConfig((prev) => ({
                          ...prev,
                          pool,
                          subView: 'seek',
                          friendUsername: undefined,
                        }));
                      }
                      desktop.visit('play-online');
                    }}
                    onQuickSeek={(pool) => {
                      setOnlineSeekConfig((prev) => ({
                        ...prev,
                        pool,
                        subView: 'seek',
                        friendUsername: undefined,
                      }));
                      desktop.visit('play-online');
                      void lichessGame.startSeek({
                        time: pool.timeMinutes,
                        increment: pool.incrementSeconds,
                        rated: onlineSeekConfig.rated,
                        color: onlineSeekConfig.rated
                          ? 'random'
                          : onlineSeekConfig.colorPref,
                      });
                    }}
                    onChallengeFriend={(username) => {
                      setOnlineSeekConfig((prev) => ({
                        ...prev,
                        subView: 'friend',
                        friendUsername: username,
                      }));
                      desktop.visit('play-online');
                    }}
                    onPlayBots={() => lifecycle.openLocalSetup('play-bots')}
                    onPassAndPlay={() =>
                      lifecycle.openLocalSetup('pass-and-play')
                    }
                    onOpenings={() => desktop.visit('openings')}
                    onPuzzles={() =>
                      lifecycle.openDesktopPuzzles({ view: 'path' })
                    }
                    onHistory={() => desktop.visit('history')}
                    onResume={(entry, ply) =>
                      review.safeOpen(
                        entry?.pgn ?? demoPgn,
                        entry,
                        ply,
                        'resume',
                      )
                    }
                    onOpen={(entry) => review.safeOpen(entry.pgn, entry)}
                    onDemo={() => review.safeOpen(demoPgn)}
                    onImport={review.showImport}
                    onOpenSettings={openSettings}
                  />
                )}
                statsView={renderStatsView(desktop.statsPerf)}
                historyView={(openSettings) => (
                  <DesktopHistory
                    focusedGameId={desktop.historyGameId}
                    recent={recent}
                    saved={saved}
                    lichessUsername={
                      lichessAccount.status === 'signed_in'
                        ? lichessAccount.profile?.username
                        : undefined
                    }
                    onBack={() => desktop.back('home')}
                    onImport={review.showImport}
                    onPlayBots={() => lifecycle.openLocalSetup('play-bots')}
                    onDemo={() => review.safeOpen(demoPgn)}
                    onOpenSettings={openSettings}
                    onOpen={(entry) => review.safeOpen(entry.pgn, entry)}
                    onDelete={lifecycle.deleteSavedGame}
                  />
                )}
                settings={(dismiss) => (
                  <>
                    <Suspense fallback={null}>
                      <LichessSettingsPanel
                        account={lichessAccount}
                        onDisconnect={() => {
                          lichessGame.leaveGame();
                          lichessGame.stopEventStream();
                        }}
                      />
                    </Suspense>
                    <PublicUsernamesManager
                      recent={recent}
                      onImport={(source) => {
                        dismiss();
                        review.openProvider(source);
                      }}
                    />
                  </>
                )}
              />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <MobileNavShell
            route={flow.route}
            transition={flow.transition}
            theme={theme}
            onClearTransition={flow.clearTransition}
            onSelectTab={lifecycle.handleSelectMobileTab}
            onBack={flow.back}
            renderRoute={renderMobileRoute}
          />
        )}
        {flow.mobile &&
          (flow.route.overlay === 'moves' ||
            flow.route.overlay === 'more' ||
            flow.route.overlay === 'skills') && (
            <ErrorBoundary
              resetKey={`${flow.route.screen}:${flow.route.overlay}`}
              onReturnHome={() => flow.back(flow.route.screen)}
            >
              <Suspense fallback={null}>
                <MobileSheet
                  kind={flow.route.overlay}
                  onFlip={
                    flow.route.screen === 'guided'
                      ? review.toggleFlip
                      : undefined
                  }
                  onNavigate={review.navigateFromMoves}
                  onClose={() => flow.back(flow.route.screen)}
                />
              </Suspense>
            </ErrorBoundary>
          )}
        {(flow.mobile
          ? flow.route.overlay === 'import'
          : review.isImportOpen) && (
          <ErrorBoundary
            resetKey={
              flow.mobile ? `${flow.route.screen}:import` : 'desktop:import'
            }
            onReturnHome={() =>
              flow.mobile
                ? flow.back(flow.route.screen)
                : review.setImportOpen(false)
            }
          >
            <Suspense fallback={null}>
              <ImportDialog
                recent={recent}
                initialTab={flow.mobile ? flow.route.source : review.desktopTab}
                saved={saved}
                onClose={() =>
                  flow.mobile
                    ? flow.back(flow.route.screen)
                    : review.setImportOpen(false)
                }
                onDemo={() =>
                  review.open(demoPgn, undefined, flow.mobile ? 6 : 0)
                }
                onOpen={(pgn, entry) => {
                  try {
                    review.open(pgn, entry);
                    return '';
                  } catch (cause) {
                    return errorText(cause);
                  }
                }}
              />
            </Suspense>
          </ErrorBoundary>
        )}
      </ReviewWorkspaceProvider>
    </CoachProvider>
  );
}
