import type { ReactNode } from 'react';
import {
  BookOpen,
  Bot,
  ChartNoAxesCombined,
  CircleStar,
  Compass,
  Crown,
  FileText,
  History,
  Menu,
  Puzzle,
  Route,
  Settings,
  Share2,
  Sparkles,
  Star,
  Calendar,
  Upload,
  Users,
  Zap,
} from 'lucide-react';
import type { ImportedGame, Provider } from '../data';
import type { LibraryPage } from '../useMobileFlow';
import { Piece } from './Piece';
import knight from './openchess-knight.webp';

export function KnightIcon({
  size,
  className = 'library-knight',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <img
      className={className}
      src={knight}
      width={size ?? 26}
      height={size ?? 30}
      alt=""
    />
  );
}

export function ChessComPawnIcon({ size }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 38"
      width={size ?? 26}
      height={size ? Math.round((size * 30) / 26) : 30}
      fill="currentColor"
    >
      <circle cx="16" cy="8" r="7" />
      <path d="M9 14h14q4 2 0 5H9q-4-3 0-5m3 5h8q0 7 7 11H5q7-4 7-11M5 31h22q3 0 3 5H2q0-5 3-5" />
    </svg>
  );
}

export type ComingSoonFeatureId =
  | 'play-online'
  | 'pass-and-play'
  | 'puzzles'
  | 'daily-puzzle'
  | 'endgames';

export type ComingSoonFeature = {
  id: ComingSoonFeatureId;
  title: string;
  subtitle: string;
  description: string;
  sourceLabel: string;
  primaryCta: 'play-bots' | 'game-review';
  Icon: typeof Zap;
};

export const COMING_SOON_FEATURES: Record<
  ComingSoonFeatureId,
  ComingSoonFeature
> = {
  'play-online': {
    id: 'play-online',
    title: 'Play Online',
    subtitle: 'Play vs a person of similar skill',
    description:
      'Upcoming open-source online matchmaking powered by the Lichess Board API—seek rated or casual games and launch straight into local Game Review when finished.',
    sourceLabel: 'Lichess Online Play',
    primaryCta: 'play-bots',
    Icon: Zap,
  },
  'pass-and-play': {
    id: 'pass-and-play',
    title: 'Pass & Play',
    subtitle: 'Local over-the-board two-player chess',
    description:
      'Play face-to-face on one screen with optional increment clocks, auto-flipping turns, and one-tap handoff to Game Review.',
    sourceLabel: 'Local Pass & Play',
    primaryCta: 'play-bots',
    Icon: Users,
  },
  puzzles: {
    id: 'puzzles',
    title: 'Puzzles',
    subtitle: 'Tactical training with zero paywalls',
    description:
      'Unlimited tactical puzzles sourced from the Lichess CC0 Puzzle Database, calibrated to your strength and drawn from real game motifs.',
    sourceLabel: 'Lichess CC0 Puzzles',
    primaryCta: 'game-review',
    Icon: Puzzle,
  },
  'daily-puzzle': {
    id: 'daily-puzzle',
    title: 'Daily Puzzle',
    subtitle: 'A fresh tactical motif every day',
    description:
      'Solve today’s featured tactic from the Lichess CC0 Puzzle collection and explore every refutation locally with Stockfish 19 Lite.',
    sourceLabel: 'Lichess CC0 Daily Tactic',
    primaryCta: 'game-review',
    Icon: Calendar,
  },
  endgames: {
    id: 'endgames',
    title: 'Endgames',
    subtitle: 'Practice essential king, pawn, and rook endings',
    description:
      'Interactive endgame drills powered by Stockfish 19 Lite so you can master Lucena, Philidor, opposition, and mating patterns.',
    sourceLabel: 'Stockfish 19 Lite Endgame Drills',
    primaryCta: 'game-review',
    Icon: Crown,
  },
};

export type PlayHubMode = {
  id: 'play-bots' | 'play-online' | 'pass-and-play';
  title: string;
  subtitle: string;
  badge?: string;
  Icon: typeof Bot;
};

export const PLAY_HUB_MODES: readonly PlayHubMode[] = [
  {
    id: 'play-bots',
    title: 'Play Bots',
    subtitle: 'Challenge a bot from Easy to Master',
    Icon: Bot,
  },
  {
    id: 'play-online',
    title: 'Play Online',
    subtitle: 'Play vs a person of similar skill',
    badge: 'Coming Soon',
    Icon: Zap,
  },
  {
    id: 'pass-and-play',
    title: 'Pass & Play',
    subtitle: 'Two-player chess on one device',
    badge: 'Coming Soon',
    Icon: Users,
  },
];

export const MOBILE_TABS: readonly [
  LibraryPage,
  string,
  () => ReactNode,
][] = [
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
    Icon: Sparkles,
    items: [
      { id: 'play-bots', label: 'Play Bots', Icon: Bot },
      {
        id: 'play-online',
        label: 'Play Online',
        badge: 'Soon',
        Icon: Zap,
      },
      {
        id: 'pass-and-play',
        label: 'Pass & Play',
        badge: 'Soon',
        Icon: Users,
      },
      {
        id: 'history',
        label: 'Game History',
        dividerBefore: true,
        Icon: History,
      },
    ],
  },
  {
    id: 'puzzles',
    label: 'Puzzles',
    Icon: Puzzle,
    items: [
      { id: 'puzzles', label: 'Puzzles', badge: 'Soon', Icon: Puzzle },
      {
        id: 'daily-puzzle',
        label: 'Daily Puzzle',
        badge: 'Soon',
        Icon: Calendar,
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

export const IMPORT_SOURCES: readonly {
  id: Provider | 'paste';
  label: string;
  renderIcon: () => ReactNode;
}[] = [
  {
    id: 'chess.com',
    label: 'Chess.com',
    renderIcon: () => <ChessComPawnIcon />,
  },
  {
    id: 'lichess',
    label: 'Lichess',
    renderIcon: () => <Piece color="w" type="n" />,
  },
  {
    id: 'paste',
    label: 'PGN / FEN',
    renderIcon: () => <FileText />,
  },
];

export const GUIDED_TOOL_ICONS = {
  skills: Star,
  played: Route,
  alternative: CircleStar,
  share: Share2,
  explore: Compass,
} as const;

export const SAMPLE_GAMES = [
  ['Fool’s Mate', '1. f3 e5 2. g4 Qh4# 0-1'],
  [
    'Légal’s Mate',
    '1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5# 1-0',
  ],
  [
    'Opera Game',
    '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0',
  ],
].map(([title, moves], index) => {
  const white = index === 2 ? 'Morphy' : 'White';
  const black = index === 2 ? 'Duke & Count' : 'Black';
  const result = moves.split(' ').at(-1)!;
  const game: ImportedGame = {
    id: 'example-' + index,
    source: 'paste',
    white,
    black,
    result,
    pgn: `[Event "${title}"]\n[White "${white}"]\n[Black "${black}"]\n[Result "${result}"]\n\n${moves}`,
  };
  return {
    title,
    game,
    count: moves.split('.').length - 1,
    piece: ['q', 'n', 'r'][index],
  };
});
