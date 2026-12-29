import { useEffect, useRef, useState } from 'react';
import { recoverLocalResults } from '@/shared/board/localMatchRecovery';
import { db, type ImportedGame } from '@/shared/data';
import type { RecentGames } from '@/shared/data/recentGames';
import { writeStorageItem } from '@/shared/lib/safeStorage';
import type { BotGameControl } from '@/features/bots/useBotGame';
import type { PassAndPlayControl } from '@/features/pass-and-play/usePassAndPlay';
import type { LichessAccountControl } from '@/features/play-online/LichessAccountUI';
import type { LichessGameControl } from '@/features/play-online/PlayOnlinePanel';
import type { StatsPerf } from '@/features/play-online/lichessStats';
import {
  clearOnlineReturn,
  onlineCallbackRoute,
  profileStatsRoute,
} from '@/features/play-online/onlineEntry';
import type {
  PuzzleMode,
  PuzzlesControl,
  PuzzleView,
} from '@/features/puzzles/usePuzzles';
import type { useReviewController } from '@/features/review/useReviewController';
import { scheduleIdleMobilePrefetch } from './mobilePrefetch';
import type { useDesktopFlow } from './useDesktopFlow';
import type { RootTab, useMobileFlow } from './useMobileFlow';

type ReviewControl = ReturnType<typeof useReviewController>;

export interface UseAppLifecycleOptions {
  flow: ReturnType<typeof useMobileFlow>;
  desktop: ReturnType<typeof useDesktopFlow>;
  recent: RecentGames;
  passAndPlay: PassAndPlayControl;
  botGame: BotGameControl;
  lichessAccount: LichessAccountControl;
  lichessGame: LichessGameControl;
  puzzles: PuzzlesControl;
  mobilePuzzles: PuzzlesControl;
  review: ReviewControl;
  theme: 'dark' | 'light';
}

export function useAppLifecycle({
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
}: UseAppLifecycleOptions) {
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

  const [onlineReturn] = useState(() =>
    onlineCallbackRoute(location.search, undefined, flow.mobile),
  );
  const handledOnlineReturn = useRef(false);

  useEffect(() => {
    if (!onlineReturn || handledOnlineReturn.current) return;
    handledOnlineReturn.current = true;
    clearOnlineReturn();
    if (flow.mobile) {
      visitMobile({
        screen: onlineReturn === 'play-online' ? 'play' : onlineReturn,
      });
    } else {
      visitDesktop('play-online');
    }
  }, [onlineReturn, flow.mobile, visitMobile, visitDesktop]);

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
      ? flow.route.screen === 'play' ||
        flow.route.screen === 'play-online' ||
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
      if (mobile) flow.visit({ screen: 'play' });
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
        } else {
          desktop.visit(desktopScreen, {
            matchId: match.matchId,
            resumedFromHome: true,
          });
        }
      },
    }));

  const openFinishedHistory = (entry: ImportedGame) => {
    if (flow.mobile) {
      flow.visit(
        { screen: 'history', historyGameId: entry.id },
        {
          replace: flow.route.screen === 'play-online-live',
          transition: 'push',
        },
      );
    } else {
      desktop.visit('history', { historyGameId: entry.id });
    }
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

  const exploreOpeningLine = (pgn: string, ply: number, flipped?: boolean) =>
    review.safeOpen(pgn, undefined, ply, 'resume', undefined, true, {
      ephemeral: true,
      flipped,
      returnScreen: 'openings',
    });

  const deleteSavedGame = async (id: string) => {
    await db.transaction('rw', db.games, db.reviews, async () => {
      await db.games.delete(id);
      await db.reviews.delete(id);
    });
    review.clearResumeIfDeleted(id);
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

  const handleDesktopBack = () => {
    if (desktop.screen === 'pass-and-play' || desktop.screen === 'play-bots') {
      const match = desktop.screen === 'pass-and-play' ? passAndPlay : botGame;
      if (desktop.resumedFromHome || match.status === 'setup')
        desktop.back('home');
      else {
        if (match.status === 'playing') match.pausePlay();
        else match.leavePlay();
        desktop.visit(desktop.screen, true);
      }
    } else if (desktop.screen === 'play-online') {
      if (lichessGame.status === 'gameover') lichessGame.leaveGame();
      desktop.back('home');
    } else if (
      desktop.screen === 'puzzles' ||
      desktop.screen === 'watch' ||
      desktop.screen === 'train' ||
      desktop.screen === 'history' ||
      desktop.screen === 'stats' ||
      desktop.screen === 'openings' ||
      desktop.screen === 'coming-soon'
    ) {
      desktop.back('home');
    } else if (review.hasLineReplay) review.closeCoachingLine();
    else if (review.hasRetry) review.exitRetry();
    else desktop.back(desktop.screen === 'guided' ? 'summary' : 'home');
  };

  const handleDesktopFlip = () => {
    if (desktop.screen === 'pass-and-play') passAndPlay.flipBoard();
    else if (desktop.screen === 'play-bots') botGame.flipBoard();
    else if (desktop.screen === 'play-online') lichessGame.flipBoard();
    else review.toggleFlip();
  };

  return {
    mobileBot,
    mobilePass,
    more,
    openDesktopPuzzles,
    explorePuzzlePosition,
    resumeOnlineGame,
    openLocalSetup,
    openDesktopPlayPrimary,
    switchDesktopPlayMode,
    localResume,
    openFinishedHistory,
    newMobileMatch,
    openStats,
    exploreOpeningLine,
    deleteSavedGame,
    handleSelectMobileTab,
    handleDesktopBack,
    handleDesktopFlip,
  };
}

export type AppLifecycle = ReturnType<typeof useAppLifecycle>;
