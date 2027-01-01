import { lazy, Suspense, type ReactNode } from 'react';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import type { ImportedGame } from '@/shared/data';
import type { RecentGames } from '@/shared/data/recentGames';
import { demoPgn } from '@/shared/lib/demo';
import type { BotGameControl } from '@/features/bots/useBotGame';
import type { useTrainingProgress } from '@/features/home/TrainingProgress';
import type { PassAndPlayControl } from '@/features/pass-and-play/usePassAndPlay';
import type { LichessAccountControl } from '@/features/play-online/LichessAccountUI';
import type { OnlineSeekConfig } from '@/features/play-online/MobilePlayOnline';
import type { LichessGameControl } from '@/features/play-online/PlayOnlinePanel';
import type { StatsPerf } from '@/features/play-online/lichessStats';
import type { PuzzlesControl } from '@/features/puzzles/usePuzzles';
import type { useReviewController } from '@/features/review/useReviewController';
import type { AppLifecycle } from './useAppLifecycle';
import type { MobileRoute, useMobileFlow } from './useMobileFlow';

const MobileGames = lazy(() =>
  import('@/features/home/MobileGames').then((m) => ({
    default: m.MobileGames,
  })),
);
const MobileProfile = lazy(() =>
  import('@/features/home/MobileProfile').then((m) => ({
    default: m.MobileProfile,
  })),
);
const MobileStats = lazy(() =>
  import('@/features/home/stats/MobileStats').then((m) => ({
    default: m.MobileStats,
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
const MobileWatchRouter = lazy(() =>
  import('@/features/watch/MobileWatchRouter').then((m) => ({
    default: m.MobileWatchRouter,
  })),
);

const mobileFallback = <div className="oc-route-fallback" aria-hidden="true" />;

export interface MobileRouteRendererDeps {
  flow: ReturnType<typeof useMobileFlow>;
  sounds: BoardSoundsControl;
  recent: RecentGames;
  saved: ImportedGame[];
  theme: 'dark' | 'light';
  onThemeChange: () => void;
  botGame: BotGameControl;
  passAndPlay: PassAndPlayControl;
  lichessAccount: LichessAccountControl;
  lichessGame: LichessGameControl;
  onlineSeekConfig: OnlineSeekConfig;
  onOnlineSeekConfigChange: (next: OnlineSeekConfig) => void;
  mobilePuzzles: PuzzlesControl;
  progress: ReturnType<typeof useTrainingProgress>;
  review: ReturnType<typeof useReviewController>;
  lifecycle: AppLifecycle;
  renderStatsView: (initialPerf?: StatsPerf) => ReactNode;
}

export function createMobileRouteRenderer(deps: MobileRouteRendererDeps) {
  const {
    flow,
    sounds,
    recent,
    saved,
    theme,
    onThemeChange,
    botGame,
    passAndPlay,
    lichessAccount,
    lichessGame,
    onlineSeekConfig,
    onOnlineSeekConfigChange,
    mobilePuzzles,
    progress,
    review,
    lifecycle,
    renderStatsView,
  } = deps;

  return (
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
          onThemeChange={onThemeChange}
          onBack={() => flow.back('pass-and-play')}
          onNew={() => lifecycle.newMobileMatch('pass-and-play')}
          onFinishedHistory={lifecycle.openFinishedHistory}
        />
      ) : isRouteBot && showRouteMatch ? (
        <MobilePlayLive
          botGame={botGame}
          boardSounds={sounds}
          theme={theme}
          onThemeChange={onThemeChange}
          onBack={() => flow.back('play-bots')}
          onNew={() => lifecycle.newMobileMatch('play-bots')}
          onFinishedHistory={lifecycle.openFinishedHistory}
        />
      ) : activeRoute.screen === 'play-online-live' ? (
        <MobilePlayOnlineLive
          account={lichessAccount}
          game={lichessGame}
          config={onlineSeekConfig}
          boardSounds={sounds}
          theme={theme}
          onThemeChange={onThemeChange}
          onBack={() => flow.back('play')}
          onFinishedHistory={lifecycle.openFinishedHistory}
        />
      ) : activeRoute.screen === 'watch' ? (
        <MobileWatchRouter
          watchState={activeRoute.watch}
          isActive={meta?.isActive ?? true}
          theme={theme}
          boardSounds={sounds}
          onNavigate={(next, replace) =>
            flow.visit({ screen: 'watch', watch: next }, replace)
          }
          onBack={() => flow.back('watch')}
          onReviewGame={(pgn, entry) => review.safeOpen(pgn, entry)}
        />
      ) : activeRoute.screen === 'puzzles' &&
        !(isRoutePuzzleLine && review.hasLineReplay) ? (
        activeRoute.puzzle?.view === 'solve' ? (
          <MobilePuzzles
            puzzles={mobilePuzzles}
            boardSounds={sounds}
            theme={theme}
            onThemeChange={onThemeChange}
            onBack={() => flow.back('puzzles')}
            onExplorePosition={lifecycle.explorePuzzlePosition}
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
      ) : activeRoute.screen === 'profile' ? (
        <MobileProfile
          account={lichessAccount}
          progress={progress}
          recent={recent}
          saved={saved}
          onClose={() => flow.back('games')}
          onSettings={() => flow.visit({ screen: 'accounts' })}
          onConnect={() => flow.visit({ screen: 'play-online' })}
          onStats={lifecycle.openStats}
          onPuzzles={() => flow.visit({ screen: 'puzzles' })}
          onSkills={() => flow.visit({ screen: 'review' })}
          onHistory={() => flow.visit({ screen: 'history' })}
          onReview={() => flow.visit({ screen: 'review' })}
          onChallengeFriend={(friendUsername) => {
            onOnlineSeekConfigChange({
              ...onlineSeekConfig,
              subView: 'friend',
              friendUsername: friendUsername ?? '',
            });
            flow.visit({ screen: 'play-online' });
          }}
          onOpenGame={(entry) => review.safeOpen(entry.pgn, entry)}
        />
      ) : activeRoute.screen === 'stats' ? (
        <MobileStats
          key={activeRoute.statsPerf ?? 'default'}
          account={lichessAccount}
          progress={progress}
          recent={recent}
          saved={saved}
          initialPerf={activeRoute.statsPerf}
          onBack={() => flow.back('more')}
          onConnect={() => flow.visit({ screen: 'play-online' })}
          onPlayBots={() => flow.visit({ screen: 'play-bots' })}
          onImport={review.showImport}
        />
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
          localResume={lifecycle.localResume}
          focusedGameId={activeRoute.historyGameId}
          progress={progress}
          onStats={lifecycle.openStats}
          statsView={renderStatsView(activeRoute.statsPerf)}
          comingSoon={activeRoute.comingSoon}
          botGame={botGame}
          passAndPlay={passAndPlay}
          onEnterPassAndPlay={() =>
            flow.visit(
              {
                screen: 'pass-and-play-live',
                matchId: passAndPlay.getState().matchId ?? undefined,
              },
              lifecycle.mobilePass,
            )
          }
          onStartBotGame={() =>
            flow.visit(
              {
                screen: 'play-live',
                matchId: botGame.getState().matchId ?? undefined,
              },
              lifecycle.mobileBot,
            )
          }
          lichessAccount={lichessAccount}
          lichessGame={lichessGame}
          onlineSeekConfig={onlineSeekConfig}
          onOnlineSeekConfigChange={onOnlineSeekConfigChange}
          onEnterOnlineLive={() => flow.visit({ screen: 'play-online-live' })}
          onResumeOnlineGame={(active) =>
            lifecycle.resumeOnlineGame(active, true)
          }
          optionsGameId={
            activeRoute.overlay === 'options' ? activeRoute.gameId : undefined
          }
          onOptions={(gameId) =>
            flow.visit({ screen: 'history', overlay: 'options', gameId })
          }
          onDelete={async (id) => {
            await lifecycle.deleteSavedGame(id);
            flow.back('history');
          }}
          onPage={(screen) => flow.visit({ screen })}
          onDailyPuzzle={() =>
            flow.visit({
              screen: 'puzzles',
              puzzle: { view: 'solve', mode: 'daily' },
            })
          }
          onPopToReview={() => flow.back('review')}
          onComingSoon={(comingSoon) =>
            flow.visit({ screen: 'coming-soon', comingSoon })
          }
          onExploreMode={() => review.startExplore(true)}
          onExploreOpeningLine={lifecycle.exploreOpeningLine}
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
          onThemeChange={onThemeChange}
        />
      ) : activeRoute.screen === 'summary' ? (
        <MobileSummary
          onNavigate={(id) => {
            review.clearTakeaways();
            review.showMove(id);
          }}
          showTakeaways={review.showTakeaways}
          onSkills={() => flow.visit({ screen: 'summary', overlay: 'skills' })}
          onMore={lifecycle.more}
          onBack={() => flow.back('games')}
          onStart={() => {
            review.clearTakeaways();
            review.showMove(review.firstMobileSummaryNodeId);
          }}
        />
      ) : (
        <MobileGuided
          onBack={
            review.hasLineReplay
              ? review.closeCoachingLine
              : () => flow.back('summary')
          }
          onSkills={() => flow.visit({ screen: 'guided', overlay: 'skills' })}
          onMoves={() => flow.visit({ screen: 'guided', overlay: 'moves' })}
          onMore={lifecycle.more}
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
}
