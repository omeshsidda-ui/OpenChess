import type { ReactNode } from 'react';
import {
  Bot,
  ChartNoAxesCombined,
  CircleStar,
  FileText,
  History,
  Route,
  Settings,
  Share2,
  Compass,
  Star,
  Upload,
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

export const MOBILE_TABS: readonly [
  LibraryPage,
  string,
  () => ReactNode,
][] = [
  ['games', 'Home', () => <KnightIcon />],
  ['play', 'Play', () => <Bot />],
  ['history', 'My Games', () => <History />],
  ['settings', 'Settings', () => <Settings />],
];

export const DESKTOP_NAV = {
  home: {
    label: 'Home',
    renderIcon: () => <KnightIcon size={20} className="desktop-nav-knight" />,
  },
  play: {
    label: 'Play',
    Icon: Bot,
  },
  import: {
    label: 'Import game',
    Icon: Upload,
  },
  review: {
    label: 'Game Review',
    Icon: ChartNoAxesCombined,
  },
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
