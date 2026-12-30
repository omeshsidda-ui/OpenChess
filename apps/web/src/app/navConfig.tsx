import type { ComponentType, ReactNode } from 'react';
import { GraduationCap, Menu, Puzzle, Settings } from 'lucide-react';
import { ChessComPawnIcon, KnightIcon } from '@/shared/components/BrandIcons';
import {
  ChallengeHandPawnIcon,
  DailyPuzzleCalendarIcon,
  EndgamesKingCrownIcon,
  EventsTrophyIcon,
  ExploreBoardCompassIcon,
  GameHistoryArchiveIcon,
  GameReviewMagnifierIcon,
  ImportPgnTrayIcon,
  LearnGradCapIcon,
  OpeningsBoardIcon,
  PassAndPlayPhoneIcon,
  PlayBotsCharacterIcon,
  Puzzles3DIcon,
  PuzzleThemesGridIcon,
  ScheduleTvIcon,
  StatsBarsIcon,
  StreamersBroadcastIcon,
  TrainWhistleCoachIcon,
  WatchBinocularsGlyph,
  WatchBinocularsIcon,
} from '@/shared/icons';
import {
  COMING_SOON_FEATURES,
  GUIDED_TOOL_ICONS,
  IMPORT_SOURCES,
  PLAY_HUB_MODES,
  PlayModeLabel,
  SAMPLE_GAMES,
  type ComingSoonFeature,
  type ComingSoonFeatureId,
  type PlayHubMode,
} from '@/shared/lib/appCatalog';
import type { LibraryPage } from '@/shared/lib/navigationTypes';

export {
  ChessComPawnIcon,
  COMING_SOON_FEATURES,
  GUIDED_TOOL_ICONS,
  IMPORT_SOURCES,
  KnightIcon,
  PLAY_HUB_MODES,
  PlayModeLabel,
  SAMPLE_GAMES,
  type ComingSoonFeature,
  type ComingSoonFeatureId,
  type PlayHubMode,
};

export const MOBILE_TABS: readonly [LibraryPage, string, () => ReactNode][] = [
  ['games', 'Home', () => <KnightIcon />],
  ['puzzles', 'Puzzles', () => <Puzzle />],
  ['train', 'Train', () => <GraduationCap />],
  ['watch', 'Watch', () => <WatchBinocularsGlyph />],
  ['more', 'More', () => <Menu />],
];

export type NavIconComponent = ComponentType<{
  size?: number;
  className?: string;
}>;

export type DesktopSubmenuItem = {
  id: string;
  label: string;
  badge?: string;
  dividerBefore?: boolean;
  Icon: NavIconComponent;
};

export type DesktopNavGroup = {
  id: 'play' | 'puzzles' | 'learn' | 'watch';
  label: string;
  Icon: NavIconComponent;
  items: readonly DesktopSubmenuItem[];
};

export const DESKTOP_NAV_GROUPS: readonly DesktopNavGroup[] = [
  {
    id: 'play',
    label: 'Play',
    Icon: ChallengeHandPawnIcon,
    items: [
      {
        id: 'play-online',
        label: 'Play Online',
        Icon: ChallengeHandPawnIcon,
      },
      { id: 'play-bots', label: 'Play Bots', Icon: PlayBotsCharacterIcon },
      {
        id: 'pass-and-play',
        label: 'Pass & Play',
        Icon: PassAndPlayPhoneIcon,
      },
      {
        id: 'history',
        label: 'Game History',
        dividerBefore: true,
        Icon: GameHistoryArchiveIcon,
      },
      {
        id: 'stats',
        label: 'Profile & Stats',
        Icon: StatsBarsIcon,
      },
    ],
  },
  {
    id: 'puzzles',
    label: 'Puzzles',
    Icon: Puzzles3DIcon,
    items: [
      { id: 'puzzles', label: 'Puzzles', Icon: Puzzles3DIcon },
      {
        id: 'daily-puzzle',
        label: 'Daily Puzzle',
        Icon: DailyPuzzleCalendarIcon,
      },
      {
        id: 'puzzles-by-theme',
        label: 'By Theme',
        Icon: PuzzleThemesGridIcon,
      },
    ],
  },
  {
    id: 'learn',
    label: 'Learn',
    Icon: LearnGradCapIcon,
    items: [
      {
        id: 'review',
        label: 'Game Review',
        Icon: GameReviewMagnifierIcon,
      },
      {
        id: 'explore',
        label: 'Explore / Analysis',
        Icon: ExploreBoardCompassIcon,
      },
      { id: 'openings', label: 'Openings', Icon: OpeningsBoardIcon },
      {
        id: 'import',
        label: 'Import Game',
        dividerBefore: true,
        Icon: ImportPgnTrayIcon,
      },
      {
        id: 'train',
        label: 'Train',
        badge: 'Soon',
        dividerBefore: true,
        Icon: TrainWhistleCoachIcon,
      },
      {
        id: 'endgames',
        label: 'Endgames',
        badge: 'Soon',
        Icon: EndgamesKingCrownIcon,
      },
    ],
  },
  {
    id: 'watch',
    label: 'Watch',
    Icon: WatchBinocularsIcon,
    items: [
      { id: 'watch', label: 'Watch Hub', Icon: WatchBinocularsIcon },
      { id: 'watch-events', label: 'Events', Icon: EventsTrophyIcon },
      { id: 'watch-tv', label: 'Live TV', Icon: ScheduleTvIcon },
      {
        id: 'watch-streamers',
        label: 'Streamers',
        Icon: StreamersBroadcastIcon,
      },
    ],
  },
];

export const DESKTOP_NAV = {
  settings: {
    label: 'Settings',
    Icon: Settings,
  },
} as const;
