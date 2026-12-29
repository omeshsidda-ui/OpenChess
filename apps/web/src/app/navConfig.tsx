import type { ComponentType, ReactNode } from 'react';
import {
  ChartNoAxesCombined,
  Compass,
  History,
  Menu,
  Puzzle,
  Settings,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import { ChessComPawnIcon, KnightIcon } from '@/shared/components/BrandIcons';
import {
  BotMonitorIcon,
  ChallengeHandPawnIcon,
  ClassicalCrownIcon,
  DailyPuzzleCalendarIcon,
  LearnGradCapIcon,
  OpeningsBoardIcon,
  PassAndPlayPhoneIcon,
  Puzzles3DIcon,
  RapidStopwatchIcon,
  StatsBarsIcon,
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
  ['review', 'Review', () => <ChartNoAxesCombined />],
  ['history', 'Games', () => <History />],
  ['more', 'More', () => <Menu />],
];

export type DesktopNavIcon = ComponentType<{
  size?: number;
  className?: string;
}>;

export type DesktopSubmenuItem = {
  id: string;
  label: string;
  badge?: string;
  dividerBefore?: boolean;
  Icon: DesktopNavIcon;
};

export type DesktopNavGroup = {
  id: 'play' | 'puzzles' | 'learn';
  label: string;
  Icon: DesktopNavIcon;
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
        Icon: RapidStopwatchIcon,
      },
      { id: 'play-bots', label: 'Play Bots', Icon: BotMonitorIcon },
      {
        id: 'pass-and-play',
        label: 'Pass & Play',
        Icon: PassAndPlayPhoneIcon,
      },
      {
        id: 'history',
        label: 'Game History',
        dividerBefore: true,
        Icon: History,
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
        Icon: SlidersHorizontal,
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
        Icon: ChartNoAxesCombined,
      },
      {
        id: 'explore',
        label: 'Explore / Analysis',
        Icon: Compass,
      },
      { id: 'openings', label: 'Openings', Icon: OpeningsBoardIcon },
      {
        id: 'import',
        label: 'Import Game',
        dividerBefore: true,
        Icon: Upload,
      },
      {
        id: 'endgames',
        label: 'Endgames',
        badge: 'Soon',
        Icon: ClassicalCrownIcon,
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
