import type { ReactNode } from 'react';
import {
  BookOpen,
  Bot,
  Calendar,
  ChartNoAxesCombined,
  Compass,
  Crown,
  History,
  Menu,
  Puzzle,
  Settings,
  SlidersHorizontal,
  Swords,
  Upload,
  Users,
  Zap,
} from 'lucide-react';
import { ChessComPawnIcon, KnightIcon } from '@/shared/components/BrandIcons';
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

export type DesktopSubmenuItem = {
  id: string;
  label: string;
  badge?: string;
  dividerBefore?: boolean;
  Icon: typeof Bot;
};

export type DesktopNavGroup = {
  id: 'play' | 'puzzles' | 'learn';
  label: string;
  Icon: typeof Bot;
  items: readonly DesktopSubmenuItem[];
};

export const DESKTOP_NAV_GROUPS: readonly DesktopNavGroup[] = [
  {
    id: 'play',
    label: 'Play',
    Icon: Swords,
    items: [
      {
        id: 'play-online',
        label: 'Play Online',
        Icon: Zap,
      },
      { id: 'play-bots', label: 'Play Bots', Icon: Bot },
      {
        id: 'pass-and-play',
        label: 'Pass & Play',
        Icon: Users,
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
        Icon: ChartNoAxesCombined,
      },
    ],
  },
  {
    id: 'puzzles',
    label: 'Puzzles',
    Icon: Puzzle,
    items: [
      { id: 'puzzles', label: 'Puzzles', Icon: Puzzle },
      {
        id: 'daily-puzzle',
        label: 'Daily Puzzle',
        Icon: Calendar,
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
    Icon: BookOpen,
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
      { id: 'openings', label: 'Openings', Icon: BookOpen },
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
        Icon: Crown,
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
