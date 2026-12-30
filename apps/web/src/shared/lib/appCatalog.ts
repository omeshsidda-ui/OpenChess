import { createElement, Fragment, type ReactNode } from 'react';
import {
  ChevronRight,
  CircleStar,
  Compass,
  Route,
  Share2,
  Star,
} from 'lucide-react';
import { Piece } from '@/shared/board/Piece';
import { ChessComPawnIcon, ImportPgnTrayIcon } from '@/shared/icons';
import type { ImportedGame, Provider } from '@/shared/data';

export type ComingSoonFeatureId = 'endgames' | 'train';

export type ComingSoonFeature = {
  id: ComingSoonFeatureId;
  title: string;
  subtitle: string;
  description: string;
  sourceLabel: string;
  primaryCta: 'play-bots' | 'game-review';
};

export const COMING_SOON_FEATURES: Record<
  ComingSoonFeatureId,
  ComingSoonFeature
> = {
  endgames: {
    id: 'endgames',
    title: 'Endgames',
    subtitle: 'Practice essential king, pawn, and rook endings',
    description:
      'Interactive endgame drills powered by Stockfish 19 Lite so you can master Lucena, Philidor, opposition, and mating patterns.',
    sourceLabel: 'Stockfish 19 Lite Endgame Drills',
    primaryCta: 'game-review',
  },
  train: {
    id: 'train',
    title: 'Train',
    subtitle: 'Structured chess lessons, drills, and daily mastery',
    description:
      'Guided lessons, endgame drills, opening practice, and interactive coaching workouts—100% free, local, and unlimited.',
    sourceLabel: 'OpenChess Training Suite',
    primaryCta: 'play-bots',
  },
};

export type PlayHubMode = {
  id: 'play-bots' | 'play-online' | 'pass-and-play';
  title: string;
  subtitle: string;
  badge?: string;
};

export const PLAY_HUB_MODES: readonly PlayHubMode[] = [
  {
    id: 'play-online',
    title: 'Play Online',
    subtitle: 'Find an opponent on Lichess',
  },
  {
    id: 'play-bots',
    title: 'Play Bots',
    subtitle: 'Practice offline, from beginner to master',
  },
  {
    id: 'pass-and-play',
    title: 'Pass & Play',
    subtitle: 'Two-player chess on one device',
  },
];

export function PlayModeLabel({ mode }: { mode: PlayHubMode }): ReactNode {
  return createElement(
    Fragment,
    null,
    createElement(
      'span',
      { className: 'play-mode-copy' },
      createElement(
        'span',
        { className: 'play-mode-title' },
        createElement('strong', null, mode.title),
        mode.badge ? createElement('small', null, mode.badge) : null,
      ),
      createElement('small', null, mode.subtitle),
    ),
    createElement(ChevronRight, { size: 18, 'aria-hidden': 'true' }),
  );
}

export const IMPORT_SOURCES: readonly {
  id: Provider | 'paste';
  label: string;
  renderIcon: () => ReactNode;
}[] = [
  {
    id: 'chess.com',
    label: 'Chess.com',
    renderIcon: () => createElement(ChessComPawnIcon),
  },
  {
    id: 'lichess',
    label: 'Lichess',
    renderIcon: () => createElement(Piece, { color: 'w', type: 'n' }),
  },
  {
    id: 'paste',
    label: 'PGN / FEN',
    renderIcon: () => createElement(ImportPgnTrayIcon, { size: 28 }),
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
