import type { ComponentType, ReactNode } from 'react';
import {
  BookOpen,
  Bot,
  Calendar,
  ChartNoAxesCombined,
  Compass,
  Crown,
  GraduationCap,
  History,
  Menu,
  Puzzle,
  Radio,
  Settings,
  SlidersHorizontal,
  Swords,
  Trophy,
  Tv,
  Upload,
  Users,
  Zap,
} from 'lucide-react';
import { ChessComPawnIcon, KnightIcon } from '@/shared/components/BrandIcons';
import { WatchBinocularsGlyph } from '@/shared/icons';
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
        id: 'train',
        label: 'Train',
        badge: 'Soon',
        dividerBefore: true,
        Icon: GraduationCap,
      },
      {
        id: 'endgames',
        label: 'Endgames',
        badge: 'Soon',
        Icon: Crown,
      },
    ],
  },
  {
    id: 'watch',
    label: 'Watch',
    Icon: WatchBinocularsGlyph,
    items: [
      { id: 'watch', label: 'Watch Hub', Icon: WatchBinocularsGlyph },
      { id: 'watch-events', label: 'Events', Icon: Trophy },
      { id: 'watch-tv', label: 'Live TV', Icon: Tv },
      { id: 'watch-streamers', label: 'Streamers', Icon: Radio },
    ],
  },
];

export const DESKTOP_NAV = {
  settings: {
    label: 'Settings',
    Icon: Settings,
  },
} as const;
