import { recoverLocalResults } from '@/shared/board/localMatchRecovery';
import { useTrainingProgress } from '@/features/home/TrainingProgress';
import { usePassAndPlay } from '@/features/pass-and-play/usePassAndPlay';
import type { StatsPerf } from '@/features/play-online/lichessStats';
import {
  clearOnlineReturn,
  onlineCallbackRoute,
  profileStatsRoute,
} from '@/features/play-online/onlineEntry';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useBoardSounds } from '@/shared/board/boardSounds';
import { CoachProvider } from '@/shared/coach/Coach';
import { db, type ImportedGame } from '@/shared/data';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { demoPgn } from '@/shared/lib/demo';
import { readStorageItem, writeStorageItem } from '@/shared/lib/safeStorage';
import { useBotGame } from '@/features/bots/useBotGame';
import { PublicUsernamesManager } from '@/features/home/RecentGames';
import { useRecentGames } from '@/features/home/useRecentGames';
import { useOnlineGameActive } from '@/shared/lib/onlineGameLock';
import { LICHESS_SEEK_POOLS } from '@/features/play-online/lichess';
import type { OnlineSeekConfig } from '@/features/play-online/MobilePlayOnline';
import { useLichessAccount } from '@/features/play-online/useLichessAccount';
import { useLichessGame } from '@/features/play-online/useLichessGame';
import {
  usePuzzles,
  type PuzzleMode,
  type PuzzleView,
} from '@/features/puzzles/usePuzzles';
import {
  errorText,
  useReviewController,
} from '@/features/review/useReviewController';
import { MobileNavShell } from './MobileNavShell';
import { scheduleIdleMobilePrefetch } from './mobilePrefetch';
import { useDesktopFlow } from './useDesktopFlow';
import { useDesktopPuzzles } from './useDesktopPuzzles';
import { useMobileFlow, type MobileRoute, type RootTab } from './useMobileFlow';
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
const MobileGames = lazy(() =>
  import('@/features/home/MobileGames').then((m) => ({
    default: m.MobileGames,
  })),
);
const MobilePlayLive = lazy(() =>
  import('@/features/bots/MobilePlay').then((m) => ({
    default: m.MobilePlayLive,
  })),
);
const MobilePassAndPlay = lazy(
  () => import('@/features/pass-and-play/MobilePassAndPlay'),
);
const MobilePlayOnlineLive = lazy(() =>
  import('@/features/play-online/MobilePlayOnline').then((m) => ({
    default: m.MobilePlayOnlineLive,
  })),
);
const MobileSummary = lazy(() =>
  import('@/features/review/MobileSummary').then((m) => ({
    default: m.MobileSummary,
  })),
);
const MobileGuided = lazy(() =>
  import('@/features/review/MobileGuided').then((m) => ({
    default: m.MobileGuided,
  })),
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
const MobilePuzzles = lazy(() =>
  import('@/features/puzzles/PuzzlesPanel').then((m) => ({
    default: m.MobilePuzzles,
  })),
);
const MobilePuzzleHub = lazy(() =>
  import('@/features/puzzles/MobilePuzzleHub').then((m) => ({
    default: m.MobilePuzzleHub,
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
  const mobileBot = flow.route.screen === 'play-live';
  const mobilePass = flow.route.screen === 'pass-and-play-live';
  const botLive = flow.mobile ? mobileBot : desktop.screen === 'play-bots';
  const passLive = flow.mobile
    ? mobilePass
    : desktop.screen === 'pass-and-play';
  const { status: passStatus, pausePlay: pausePass } = passAndPlay;
  const { status: botStatus, pausePlay: pauseBot } = botGame;

  useEffect(() => {
    if (!passLive && passStatus === 'playing') pausePass();
    if (!botLive && botStatus === 'playing') pauseBot();
  }, [passLive, passStatus, pausePass, botLive, botStatus, pauseBot]);

  useEffect(() => {
    void recoverLocalResults();
  }, []);

  useEffect(() => {
    if (!flow.mobile) return;
    return scheduleIdleMobilePrefetch();
  }, [flow.mobile]);

  const routeMatch = botLive ? botGame : passLive ? passAndPlay : null;
  const routeMatchId = flow.mobile ? flow.route.matchId : desktop.matchId;
  const activeMatchId = routeMatch?.matchId;
  const activeMatchCanContinue = routeMatch?.canContinue ?? false;
  const activeMatchStatus = routeMatch?.status;
  const activeMatchResume = routeMatch?.resumePlay;

  const { visit: visitMobile } = flow;
  const { visit: visitDesktop } = desktop;
  const { refresh: refreshLichessAccount, autoSync: lichessAutoSync } =
    lichessAccount;
  const { refresh: refreshRecent } = recent;
  const {
    startEventStream,
    stopEventStream,
    leaveGame,
    cancelSeek,
    cancelOutgoingChallenge,
  } = lichessGame;
  const { stopStormClock } = puzzles;

  useEffect(() => {
    if (!activeMatchId) return;
    if (routeMatchId && routeMatchId === activeMatchId) {
      // Browser Forward re-enters a match that was paused when leaving its board.
      if (activeMatchCanContinue) activeMatchResume?.();
    } else if (activeMatchStatus === 'playing') {
      // Desktop setup opens the board in place. A rematch also keeps its entry.
      if (flow.mobile)
        visitMobile({ ...flow.route, matchId: activeMatchId }, true);
      else
        visitDesktop(desktop.screen, {
          replace: true,
          matchId: activeMatchId,
          resumedFromHome: desktop.resumedFromHome,
        });
    }
  }, [
    activeMatchId,
    activeMatchCanContinue,
    activeMatchStatus,
    activeMatchResume,
    routeMatchId,
    flow.mobile,
    flow.route,
    visitMobile,
    desktop.screen,
    desktop.resumedFromHome,
    visitDesktop,
  ]);
  const progress = useTrainingProgress(puzzles, saved.length);
  const [onlineReturn] = useState(() => onlineCallbackRoute(location.search));
  const handledOnlineReturn = useRef(false);

  useEffect(() => {
    if (!onlineReturn || handledOnlineReturn.current) return;
    handledOnlineReturn.current = true;
    clearOnlineReturn();
    if (flow.mobile) visitMobile({ screen: onlineReturn });
    else visitDesktop(onlineReturn);
  }, [onlineReturn, flow.mobile, visitMobile, visitDesktop]);

  const review = useReviewController({
    flow,
    desktop,
    sounds,
    recent,
    saved,
    onlineLocked,
    theme,
    onThemeChange: () =>
      setTheme((value) => (value === 'dark' ? 'light' : 'dark')),
  });
  openRef.current = review.open;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'light' ? '#f4f3ef' : '#201f1d');
    writeStorageItem('openchess-theme', theme);
  }, [theme]);

  const prevLichessStatus = useRef(lichessGame.status);
  useEffect(() => {
    if (
      prevLichessStatus.current !== 'gameover' &&
      lichessGame.status === 'gameover'
    ) {
      const autoSync = lichessAutoSync;
      void refreshLichessAccount().then((refreshed) => {
        // The account sync already updates its own Lichess feed.
        refreshRecent(refreshed && autoSync ? 'lichess' : undefined);
      });
    }
    prevLichessStatus.current = lichessGame.status;
    if (lichessGame.status === 'playing' || lichessGame.status === 'gameover') {
      setOnlineSeekConfig((prev) =>
        prev.subView === 'seek' ? prev : { ...prev, subView: 'seek' },
      );
    }
  }, [
    lichessGame.status,
    refreshLichessAccount,
    lichessAutoSync,
    refreshRecent,
  ]);

  useEffect(() => {
    if (lichessAccount.status !== 'signed_in' || !lichessAccount.token) {
      stopEventStream();
      if (lichessGame.status !== 'idle') {
        leaveGame();
      }
      return;
    }
    const inPlayOnline = flow.mobile
      ? flow.route.screen === 'play-online' ||
        flow.route.screen === 'play-online-live'
      : desktop.screen === 'play-online';
    if (inPlayOnline) {
      void startEventStream();
    } else if (lichessGame.status === 'idle') {
      stopEventStream();
    }
  }, [
    flow.mobile,
    flow.route.screen,
    desktop.screen,
    lichessAccount.status,
    lichessAccount.token,
    lichessGame.status,
    startEventStream,
    stopEventStream,
    leaveGame,
  ]);

  useEffect(() => {
    const inPlayOnlineLive = flow.mobile
      ? flow.route.screen === 'play-online-live'
      : desktop.screen === 'play-online';
    if (inPlayOnlineLive) return;
    if (lichessGame.status === 'seeking') {
      cancelSeek();
    } else if (lichessGame.status === 'challenging') {
      void cancelOutgoingChallenge();
    } else if (lichessGame.status === 'gameover') {
      leaveGame();
    }
  }, [
    flow.mobile,
    flow.route.screen,
    desktop.screen,
    lichessGame.status,
    cancelSeek,
    cancelOutgoingChallenge,
    leaveGame,
  ]);

  useEffect(() => {
    const inPuzzles = flow.mobile
      ? flow.route.screen === 'puzzles'
      : desktop.screen === 'puzzles';
    if (!inPuzzles) {
      stopStormClock();
    }
  }, [flow.mobile, flow.route.screen, desktop.screen, stopStormClock]);

  const more = () => flow.visit({ screen: flow.route.screen, overlay: 'more' });
  const openDesktopPuzzles = (options?: {
    view?: PuzzleView;
    mode?: PuzzleMode;
  }) => {
    const view = options?.view ?? 'path';
    const mode = options?.mode;
    const sameRoute =
      desktop.screen === 'puzzles' &&
      desktop.puzzleView === view &&
      desktop.puzzleMode === mode;
    desktop.visit('puzzles', { puzzleView: view, puzzleMode: mode });
    if (sameRoute) {
      void puzzles.openPuzzles(view, mode);
    }
  };
  const explorePuzzlePosition = () => {
    const input = puzzles.getExplorationInput();
    if (!input) return;
    review.open(input.pgn, undefined, input.ply, 'resume', undefined, true, {
      ephemeral: true,
      flipped: puzzles.flipped,
      returnScreen: 'puzzles',
    });
  };
  const resumeOnlineGame = (
    active: { gameId: string } | null,
    mobile: boolean,
  ) => {
    if (active) {
      if (lichessGame.gameId !== active.gameId) {
        void lichessGame.connectToGame(active.gameId);
      }
      if (mobile) flow.visit({ screen: 'play-online-live' });
      else desktop.visit('play-online');
    } else {
      void lichessAccount.refresh();
      if (mobile) flow.visit({ screen: 'play-online' });
      else desktop.visit('play-online');
    }
  };

  const openLocalSetup = (
    game: 'play-bots' | 'pass-and-play',
    replace = false,
  ) => {
    const match = game === 'play-bots' ? botGame : passAndPlay;
    if (match.status === 'gameover') match.leavePlay();
    else if (desktop.screen === game) return;
    desktop.visit(game, replace || desktop.screen === game);
  };
  const openDesktopPlayPrimary = () => {
    if (lichessGame.status === 'playing') desktop.visit('play-online');
    else if (botGame.status === 'playing') desktop.visit('play-bots');
    else if (passAndPlay.status === 'playing') desktop.visit('pass-and-play');
    else desktop.visit('play-online');
  };
  const switchDesktopPlayMode = (
    mode: 'play-online' | 'play-bots' | 'pass-and-play',
  ) => {
    if (mode === 'play-online') {
      if (desktop.screen !== 'play-online') {
        desktop.visit('play-online', { replace: true });
      }
    } else {
      openLocalSetup(mode, true);
    }
  };
  const localMatches = [
    {
      label: 'Resume Bot Game',
      detail: `vs ${botGame.activeBot.name}`,
      match: botGame,
      desktopScreen: 'play-bots',
      mobileScreen: 'play-live',
    },
    {
      label: 'Resume Pass & Play',
      detail: `${passAndPlay.settings.white} vs ${passAndPlay.settings.black}`,
      match: passAndPlay,
      desktopScreen: 'pass-and-play',
      mobileScreen: 'pass-and-play-live',
    },
  ] as const;
  const localResume = localMatches
    .filter(({ match }) => match.canContinue)
    .map(({ label, detail, match, desktopScreen, mobileScreen }) => ({
      label,
      detail,
      onResume: () => {
        if (!match.matchId || !match.resumePlay()) return;
        if (flow.mobile) {
          flow.visit({
            screen: mobileScreen,
            matchId: match.matchId,
            resumedFromHome: true,
          });
        } else
          desktop.visit(desktopScreen, {
            matchId: match.matchId,
            resumedFromHome: true,
          });
      },
    }));
  const openFinishedHistory = (entry: ImportedGame) => {
    if (flow.mobile) flow.visit({ screen: 'history', historyGameId: entry.id });
    else desktop.visit('history', { historyGameId: entry.id });
  };
  const newMobileMatch = (mode: 'play-bots' | 'pass-and-play') => {
    const match = mode === 'play-bots' ? botGame : passAndPlay;
    match.leavePlay();
    if (flow.route.resumedFromHome) flow.visit({ screen: mode }, true);
    else flow.back(mode);
  };

  const openStats = (statsPerf?: StatsPerf) => {
    const route = profileStatsRoute(statsPerf);
    if (flow.mobile) flow.visit(route);
    else desktop.visit(route.screen, route);
  };
  const statsView = (initialPerf?: StatsPerf) => (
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
    />
  );

  const mobileFallback = (
    <div className="oc-route-fallback" aria-hidden="true" />
  );

  const renderMobileRoute = (
    activeRoute: MobileRoute,
    meta?: { tabEnterToken: number; isActive: boolean },
  ) => {
    const isRouteBot = activeRoute.screen === 'play-live';
    const isRoutePass = activeRoute.screen === 'pass-and-play-live';
    const isRoutePuzzleLine =
      activeRoute.screen === 'puzzles' && activeRoute.overlay === 'line';
    const routeMatchActive = isRouteBot
      ? botGame
      : isRoutePass
        ? passAndPlay
        : null;
    const showRouteMatch =
      routeMatchActive &&
      routeMatchActive.status !== 'setup' &&
      activeRoute.matchId === routeMatchActive.matchId;

    const content =
      isRoutePass && showRouteMatch ? (
        <MobilePassAndPlay
          game={passAndPlay}
          boardSounds={sounds}
          theme={theme}
          onThemeChange={review.workspaceProps.onThemeChange}
          onBack={() => flow.back('pass-and-play')}
          onNew={() => newMobileMatch('pass-and-play')}
          onFinishedHistory={openFinishedHistory}
        />
      ) : isRouteBot && showRouteMatch ? (
        <MobilePlayLive
          botGame={botGame}
          boardSounds={sounds}
          theme={theme}
          onThemeChange={review.workspaceProps.onThemeChange}
          onBack={() => flow.back('play-bots')}
          onNew={() => newMobileMatch('play-bots')}
          onFinishedHistory={openFinishedHistory}
        />
      ) : activeRoute.screen === 'play-online-live' ? (
        <MobilePlayOnlineLive
          account={lichessAccount}
          game={lichessGame}
          config={onlineSeekConfig}
          boardSounds={sounds}
          theme={theme}
          onThemeChange={review.workspaceProps.onThemeChange}
          onBack={() => flow.back('play-online')}
          onFinishedHistory={openFinishedHistory}
        />
      ) : activeRoute.screen === 'puzzles' &&
        !(isRoutePuzzleLine && review.hasLineReplay) ? (
        activeRoute.puzzle?.view === 'solve' ? (
          <MobilePuzzles
            puzzles={mobilePuzzles}
            boardSounds={sounds}
            theme={theme}
            onThemeChange={review.workspaceProps.onThemeChange}
            onBack={() => flow.back('puzzles')}
            onExplorePosition={explorePuzzlePosition}
          />
        ) : (
          <MobilePuzzleHub
            puzzles={{
              ...mobilePuzzles,
              view: activeRoute.puzzle?.view ?? 'path',
            }}
            theme={theme}
            arrivalToken={meta?.tabEnterToken}
            isActive={meta?.isActive}
          />
        )
      ) : activeRoute.screen !== 'summary' &&
        activeRoute.screen !== 'guided' &&
        !isRoutePuzzleLine ? (
        <MobileGames
          boardSounds={sounds}
          recent={recent}
          page={
            activeRoute.screen === 'pass-and-play-live'
              ? 'pass-and-play'
              : activeRoute.screen === 'play-live'
                ? 'play-bots'
                : activeRoute.screen
          }
          localResume={localResume}
          focusedGameId={activeRoute.historyGameId}
          progress={progress}
          onStats={openStats}
          statsView={statsView(activeRoute.statsPerf)}
          comingSoon={activeRoute.comingSoon}
          botGame={botGame}
          passAndPlay={passAndPlay}
          onEnterPassAndPlay={() =>
            flow.visit(
              {
                screen: 'pass-and-play-live',
                matchId: passAndPlay.getState().matchId ?? undefined,
              },
              mobilePass,
            )
          }
          onStartBotGame={() =>
            flow.visit(
              {
                screen: 'play-live',
                matchId: botGame.getState().matchId ?? undefined,
              },
              mobileBot,
            )
          }
          lichessAccount={lichessAccount}
          lichessGame={lichessGame}
          onlineSeekConfig={onlineSeekConfig}
          onOnlineSeekConfigChange={setOnlineSeekConfig}
          onEnterOnlineLive={() => flow.visit({ screen: 'play-online-live' })}
          onResumeOnlineGame={(active) => resumeOnlineGame(active, true)}
          optionsGameId={
            activeRoute.overlay === 'options' ? activeRoute.gameId : undefined
          }
          onOptions={(gameId) =>
            flow.visit({ screen: 'history', overlay: 'options', gameId })
          }
          onDelete={async (id) => {
            await db.transaction('rw', db.games, db.reviews, async () => {
              await db.games.delete(id);
              await db.reviews.delete(id);
            });
            review.clearResumeIfDeleted(id);
            flow.back('history');
          }}
          onPage={(screen) => flow.visit({ screen })}
          onComingSoon={(comingSoon) =>
            flow.visit({ screen: 'coming-soon', comingSoon })
          }
          onExploreMode={() => review.startExplore(true)}
          onExploreOpeningLine={(pgn, ply, flipped) =>
            review.safeOpen(pgn, undefined, ply, 'resume', undefined, true, {
              ephemeral: true,
              flipped,
              returnScreen: 'openings',
            })
          }
          onBack={() => flow.back('games')}
          resume={review.resume}
          onResume={(entry, ply) => {
            if (review.safeOpen(entry?.pgn ?? demoPgn, entry, ply, 'resume')) {
              flow.visit({ screen: 'guided' });
            }
          }}
          saved={saved}
          onOpen={(entry) => review.safeOpen(entry.pgn, entry)}
          onDemo={() => review.safeOpen(demoPgn, undefined, 6)}
          onImport={(source) =>
            flow.visit({
              screen: activeRoute.screen,
              overlay: 'import',
              source,
            })
          }
          theme={theme}
          onThemeChange={review.workspaceProps.onThemeChange}
        />
      ) : activeRoute.screen === 'summary' ? (
        <MobileSummary
          {...review.workspaceProps}
          onNavigate={(id) => {
            review.clearTakeaways();
            review.showMove(id);
          }}
          showTakeaways={review.showTakeaways}
          onSkills={() => flow.visit({ screen: 'summary', overlay: 'skills' })}
          onMore={more}
          onBack={() => flow.back('games')}
          onStart={() => {
            review.clearTakeaways();
            review.showMove(review.firstMobileSummaryNodeId);
          }}
        />
      ) : (
        <MobileGuided
          {...review.workspaceProps}
          onBack={
            review.hasLineReplay
              ? review.closeCoachingLine
              : () => flow.back('summary')
          }
          flipped={review.flipped}
          onSkills={() => flow.visit({ screen: 'guided', overlay: 'skills' })}
          onMoves={() => flow.visit({ screen: 'guided', overlay: 'moves' })}
          onMore={more}
          hasNextKey={review.hasNextKey}
          onNextKey={() =>
            review.nextKeyId
              ? review.navigate(review.nextKeyId)
              : review.finishReview()
          }
        />
      );

    return (
      <ErrorBoundary
        resetKey={activeRoute.screen}
        onReturnHome={() => flow.visit({ screen: 'games' }, { replace: true })}
      >
        <Suspense fallback={mobileFallback}>{content}</Suspense>
      </ErrorBoundary>
    );
  };

  const handleSelectMobileTab = (tab: RootTab) => {
    if (flow.route.screen === 'puzzles' && tab !== 'puzzles') {
      puzzles.stopStormClock();
    }
    if (tab === 'puzzles' && flow.route.screen === 'puzzles') {
      mobilePuzzles.setView('path');
      return;
    }
    flow.visit({ screen: tab }, { transition: 'tab' });
  };

  return (
    <CoachProvider game={review.gameId} paused={review.pausedForCoach}>
      {!flow.mobile ? (
        <ErrorBoundary
          resetKey={desktop.screen}
          onReturnHome={() => desktop.visit('home', true)}
        >
          <Suspense fallback={null}>
            <DesktopShell
              {...review.workspaceProps}
              flipped={review.flipped}
              screen={desktop.screen}
              comingSoon={desktop.comingSoon}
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
              onPlayPrimary={openDesktopPlayPrimary}
              onSwitchPlayMode={switchDesktopPlayMode}
              onPassAndPlay={() => openLocalSetup('pass-and-play')}
              onPlayBots={() => openLocalSetup('play-bots')}
              onPlayOnline={() => desktop.visit('play-online')}
              onPuzzles={openDesktopPuzzles}
              onExplorePuzzlePosition={explorePuzzlePosition}
              onHistory={() => desktop.visit('history')}
              onStats={() => openStats()}
              onFinishedHistory={openFinishedHistory}
              onOpenings={() => desktop.visit('openings')}
              onExploreMode={() => review.startExplore(false)}
              onExploreOpeningLine={(pgn, ply, flipped) =>
                review.safeOpen(
                  pgn,
                  undefined,
                  ply,
                  'resume',
                  undefined,
                  true,
                  {
                    ephemeral: true,
                    flipped,
                    returnScreen: 'openings',
                  },
                )
              }
              onComingSoon={(comingSoon) =>
                desktop.visit('coming-soon', { comingSoon })
              }
              onReview={() => desktop.visit('summary')}
              onBack={() => {
                if (
                  desktop.screen === 'pass-and-play' ||
                  desktop.screen === 'play-bots'
                ) {
                  const match =
                    desktop.screen === 'pass-and-play' ? passAndPlay : botGame;
                  if (desktop.resumedFromHome || match.status === 'setup')
                    desktop.back('home');
                  else {
                    if (match.status === 'playing') match.pausePlay();
                    else match.leavePlay();
                    desktop.visit(desktop.screen, true);
                  }
                } else if (desktop.screen === 'play-online') {
                  if (lichessGame.status === 'gameover')
                    lichessGame.leaveGame();
                  desktop.back('home');
                } else if (
                  desktop.screen === 'puzzles' ||
                  desktop.screen === 'history' ||
                  desktop.screen === 'stats' ||
                  desktop.screen === 'openings' ||
                  desktop.screen === 'coming-soon'
                ) {
                  desktop.back('home');
                } else if (review.hasLineReplay) review.closeCoachingLine();
                else if (review.hasRetry) review.exitRetry();
                else
                  desktop.back(
                    desktop.screen === 'guided' ? 'summary' : 'home',
                  );
              }}
              onStart={() => review.showDesktopMove(review.firstReviewNodeId)}
              onGuidedMove={review.showDesktopMove}
              onNextKey={() =>
                review.nextKeyId
                  ? review.navigate(review.nextKeyId)
                  : review.finishReview()
              }
              hasNextKey={review.hasNextKey}
              showTakeaways={review.showTakeaways}
              onFlip={() => {
                if (desktop.screen === 'pass-and-play') passAndPlay.flipBoard();
                else if (desktop.screen === 'play-bots') botGame.flipBoard();
                else if (desktop.screen === 'play-online')
                  lichessGame.flipBoard();
                else review.toggleFlip();
              }}
              home={(openSettings) => (
                <DesktopHome
                  localResume={localResume}
                  recent={recent}
                  saved={saved}
                  resume={review.resume}
                  lichessAccount={lichessAccount}
                  onResumeOnlineGame={(active) =>
                    resumeOnlineGame(active, false)
                  }
                  progress={progress}
                  onStats={openStats}
                  onPlayOnline={() => desktop.visit('play-online')}
                  onPlayBots={() => openLocalSetup('play-bots')}
                  onPassAndPlay={() => openLocalSetup('pass-and-play')}
                  onOpenings={() => desktop.visit('openings')}
                  onPuzzles={() => openDesktopPuzzles({ view: 'path' })}
                  onHistory={() => desktop.visit('history')}
                  onResume={(entry, ply) =>
                    review.safeOpen(entry?.pgn ?? demoPgn, entry, ply, 'resume')
                  }
                  onOpen={(entry) => review.safeOpen(entry.pgn, entry)}
                  onDemo={() => review.safeOpen(demoPgn)}
                  onImport={review.showImport}
                  onOpenSettings={openSettings}
                />
              )}
              statsView={statsView(desktop.statsPerf)}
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
                  onOpenSettings={openSettings}
                  onOpen={(entry) => review.safeOpen(entry.pgn, entry)}
                  onDelete={async (id) => {
                    await db.transaction(
                      'rw',
                      db.games,
                      db.reviews,
                      async () => {
                        await db.games.delete(id);
                        await db.reviews.delete(id);
                      },
                    );
                    review.clearResumeIfDeleted(id);
                  }}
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
          onSelectTab={handleSelectMobileTab}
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
                {...review.workspaceProps}
                kind={flow.route.overlay}
                onFlip={
                  flow.route.screen === 'guided' ? review.toggleFlip : undefined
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
    </CoachProvider>
  );
}
