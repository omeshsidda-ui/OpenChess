import type { ComingSoonFeatureId } from './appCatalog';

export type NavStatsPerf =
  'rapid' | 'bullet' | 'blitz' | 'correspondence' | 'classical' | 'puzzle';
export type NavPuzzleThemeFilter =
  'all' | 'mate' | 'fork' | 'pin' | 'skewer' | 'discoveredAttack' | 'endgame';
export type NavPuzzleMode =
  'path' | 'rated' | 'daily' | 'theme' | 'streak' | 'storm';
export type NavPuzzleView = 'path' | 'browse' | 'themes' | 'history' | 'solve';

export type WatchSection =
  'hub' | 'events' | 'event' | 'tv' | 'streamers' | 'schedule' | 'board';

export interface WatchRouteState {
  section: WatchSection;
  tourId?: string;
  roundId?: string;
  gameId?: string;
  channel?: string;
  source?: 'broadcast' | 'tv' | 'game';
}

export type LibraryPage =
  | 'games'
  | 'play'
  | 'puzzles'
  | 'train'
  | 'watch'
  | 'review'
  | 'history'
  | 'more'
  | 'play-bots'
  | 'pass-and-play'
  | 'profile'
  | 'stats'
  | 'play-online'
  | 'openings'
  | 'accounts'
  | 'board'
  | 'review-coach'
  | 'about'
  | 'coming-soon';

export type MobileScreen =
  | LibraryPage
  | 'play-live'
  | 'play-online-live'
  | 'pass-and-play-live'
  | 'summary'
  | 'guided';

export type MobileOverlay =
  'options' | 'skills' | 'import' | 'more' | 'moves' | 'retry' | 'line';

export interface MobileRoute {
  screen: MobileScreen;
  overlay?: MobileOverlay;
  statsPerf?: NavStatsPerf;
  gameId?: string;
  matchId?: string;
  resumedFromHome?: boolean;
  historyGameId?: string;
  source?: 'paste' | 'lichess' | 'chess.com';
  comingSoon?: ComingSoonFeatureId;
  watch?: WatchRouteState;
  puzzle?:
    | { view: Exclude<NavPuzzleView, 'solve'> }
    | { view: 'solve'; mode: NavPuzzleMode; theme?: NavPuzzleThemeFilter }
    | { view: 'solve'; replayId: string };
}

export type TransitionKind = 'push' | 'pop' | 'tab' | 'none';

export interface MobileTransition {
  id: number;
  kind: TransitionKind;
  from: MobileRoute;
  to: MobileRoute;
}

export interface VisitOptions {
  replace?: boolean;
  transition?: TransitionKind;
  skipAnimation?: boolean;
}

export const ROOT_TABS = [
  'games',
  'puzzles',
  'train',
  'watch',
  'more',
] as const;
export type RootTab = (typeof ROOT_TABS)[number];

export interface MobileFlowHandle {
  mobile: boolean;
  route: MobileRoute;
  transition: MobileTransition;
  visit: (next: MobileRoute, replaceOrOptions?: boolean | VisitOptions) => void;
  back: (fallback: MobileScreen, options?: { skipAnimation?: boolean }) => void;
  clearTransition: (id: number) => void;
}

export type DesktopScreen =
  | 'home'
  | 'play-bots'
  | 'pass-and-play'
  | 'stats'
  | 'play-online'
  | 'puzzles'
  | 'train'
  | 'watch'
  | 'history'
  | 'openings'
  | 'coming-soon'
  | 'summary'
  | 'guided';

export type DesktopVisitOptions = {
  replace?: boolean;
  newReview?: boolean;
  comingSoon?: ComingSoonFeatureId;
  watch?: WatchRouteState;
  puzzleMode?: NavPuzzleMode;
  puzzleView?: NavPuzzleView;
  puzzleTheme?: NavPuzzleThemeFilter;
  puzzleReplayId?: string;
  statsPerf?: NavStatsPerf;
  matchId?: string;
  resumedFromHome?: boolean;
  historyGameId?: string;
};

export type DesktopRoute = {
  screen: DesktopScreen;
  comingSoon?: ComingSoonFeatureId;
  watch?: WatchRouteState;
  puzzleMode?: NavPuzzleMode;
  puzzleView?: NavPuzzleView;
  puzzleTheme?: NavPuzzleThemeFilter;
  puzzleReplayId?: string;
  previous?: DesktopScreen;
  statsPerf?: NavStatsPerf;
  matchId?: string;
  resumedFromHome?: boolean;
  historyGameId?: string;
};

export interface DesktopFlowHandle {
  screen: DesktopScreen;
  matchId?: string;
  resumedFromHome?: boolean;
  historyGameId?: string;
  statsPerf?: NavStatsPerf;
  comingSoon?: ComingSoonFeatureId;
  watch?: WatchRouteState;
  puzzleMode?: NavPuzzleMode;
  puzzleView?: NavPuzzleView;
  puzzleTheme?: NavPuzzleThemeFilter;
  puzzleReplayId?: string;
  visit: (
    screen: DesktopScreen,
    replaceOrOptions?: boolean | DesktopVisitOptions,
  ) => void;
  back: (fallback: DesktopScreen) => void;
}

export type MobilePrefetchScreen =
  MobileScreen | 'puzzle-solve' | 'sheet' | 'import';
