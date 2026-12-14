import type { PuzzleTier } from '../puzzles';

export const ISO_STEP_X = 45;
export const ISO_STEP_Y = 39;
export const ISO_TILE_W = ISO_STEP_X * 2; // 90
export const ISO_TILE_H = ISO_STEP_Y * 2; // 78
export const CANVAS_HEIGHT = 1600;
export const PATH_ORIGIN_Y = 1430;
export const SVG_WIDTH = 900;

export interface PathCoord {
  lvl: number;
  col: number;
  row: number;
  x: number; // relative to horizontal center (0)
  y: number;
}

// 4-step zigzag matching Chess.com Puzzle Path: 1->5 up-left, 5->9 up-right, 9->13 up-left, 13->17 up-right, 17->20 up-left
const ZIGZAG_COLS = [
  2, 1, 0, -1, -2, -1, 0, 1, 2, 1, 0, -1, -2, -1, 0, 1, 2, 1, 0, -1,
] as const;

export function buildPathNodes(total: number): PathCoord[] {
  return Array.from({ length: total }, (_, idx) => {
    const col = ZIGZAG_COLS[idx % ZIGZAG_COLS.length];
    const row = -idx;
    return {
      lvl: idx + 1,
      col,
      row,
      x: col * ISO_STEP_X,
      y: PATH_ORIGIN_Y + row * ISO_STEP_Y,
    };
  });
}

// Next-tier locked preview nodes above tile 20 (levels 1..12)
const NEXT_TIER_COLS = [2, 1, 0, -1, -2, -1, 0, 1, 2, 1, 0, -1] as const;

export function buildNextTierNodes(count = 12): PathCoord[] {
  return Array.from({ length: count }, (_, idx) => {
    const col = NEXT_TIER_COLS[idx % NEXT_TIER_COLS.length];
    const row = -21 - idx;
    return {
      lvl: idx + 1,
      col,
      row,
      x: col * ISO_STEP_X,
      y: PATH_ORIGIN_Y + row * ISO_STEP_Y,
    };
  });
}

export interface GroundPalette {
  light: string;
  dark: string;
  border: string;
  scrimTop: string;
  scrimBottom: string;
}

const TIER_GROUND_DARK: Record<PuzzleTier['id'], GroundPalette> = {
  wood: {
    light: '#2f5f2b',
    dark: '#254e23',
    border: '#1c3b1a',
    scrimTop: 'rgba(18, 34, 18, 0.86)',
    scrimBottom: 'rgba(18, 34, 18, 0.94)',
  },
  stone: {
    light: '#8e9ba2',
    dark: '#7f8c94',
    border: '#5f6b73',
    scrimTop: 'rgba(34, 40, 46, 0.82)',
    scrimBottom: 'rgba(34, 40, 46, 0.92)',
  },
  bronze: {
    light: '#7d4d2c',
    dark: '#6c4023',
    border: '#502d16',
    scrimTop: 'rgba(42, 24, 14, 0.84)',
    scrimBottom: 'rgba(42, 24, 14, 0.94)',
  },
  silver: {
    light: '#647280',
    dark: '#576471',
    border: '#414c57',
    scrimTop: 'rgba(28, 34, 40, 0.84)',
    scrimBottom: 'rgba(28, 34, 40, 0.94)',
  },
  crystal: {
    light: '#226582',
    dark: '#1b5670',
    border: '#123e52',
    scrimTop: 'rgba(12, 34, 46, 0.84)',
    scrimBottom: 'rgba(12, 34, 46, 0.94)',
  },
  elite: {
    light: '#4d3282',
    dark: '#412870',
    border: '#2d1a52',
    scrimTop: 'rgba(24, 14, 44, 0.84)',
    scrimBottom: 'rgba(24, 14, 44, 0.94)',
  },
  champion: {
    light: '#84551b',
    dark: '#734814',
    border: '#54330b',
    scrimTop: 'rgba(44, 28, 10, 0.84)',
    scrimBottom: 'rgba(44, 28, 10, 0.94)',
  },
  legend: {
    light: '#7c2238',
    dark: '#6a1b2e',
    border: '#4c1120',
    scrimTop: 'rgba(40, 12, 20, 0.84)',
    scrimBottom: 'rgba(40, 12, 20, 0.94)',
  },
};

const TIER_GROUND_LIGHT: Record<PuzzleTier['id'], GroundPalette> = {
  wood: {
    light: '#407636',
    dark: '#35662d',
    border: '#264d20',
    scrimTop: 'rgba(26, 52, 24, 0.72)',
    scrimBottom: 'rgba(22, 44, 20, 0.88)',
  },
  stone: {
    light: '#9ba8b0',
    dark: '#8d9aa2',
    border: '#6b7880',
    scrimTop: 'rgba(44, 52, 58, 0.68)',
    scrimBottom: 'rgba(38, 45, 50, 0.86)',
  },
  bronze: {
    light: '#925c36',
    dark: '#804e2b',
    border: '#5f381d',
    scrimTop: 'rgba(48, 28, 16, 0.74)',
    scrimBottom: 'rgba(42, 24, 14, 0.88)',
  },
  silver: {
    light: '#778695',
    dark: '#697786',
    border: '#4d5966',
    scrimTop: 'rgba(34, 42, 50, 0.72)',
    scrimBottom: 'rgba(28, 36, 44, 0.88)',
  },
  crystal: {
    light: '#2f7b9b',
    dark: '#266c8a',
    border: '#194f66',
    scrimTop: 'rgba(16, 44, 58, 0.74)',
    scrimBottom: 'rgba(12, 36, 48, 0.88)',
  },
  elite: {
    light: '#61439d',
    dark: '#53378b',
    border: '#3b2469',
    scrimTop: 'rgba(30, 18, 54, 0.74)',
    scrimBottom: 'rgba(24, 14, 44, 0.88)',
  },
  champion: {
    light: '#9c6824',
    dark: '#8a591c',
    border: '#654010',
    scrimTop: 'rgba(50, 32, 10, 0.74)',
    scrimBottom: 'rgba(42, 26, 8, 0.88)',
  },
  legend: {
    light: '#942e47',
    dark: '#81243b',
    border: '#5e1628',
    scrimTop: 'rgba(46, 14, 24, 0.74)',
    scrimBottom: 'rgba(38, 10, 18, 0.88)',
  },
};

export function getGroundPalette(
  tierId: PuzzleTier['id'],
  theme: 'dark' | 'light',
): GroundPalette {
  return theme === 'light'
    ? TIER_GROUND_LIGHT[tierId]
    : TIER_GROUND_DARK[tierId];
}

// Tier boundary line parallel to Lv 17..20 along the diamond grid edge
function borderYAt(x: number): number {
  const xLv20 = -1 * ISO_STEP_X;
  const yLv20 = PATH_ORIGIN_Y - 19 * ISO_STEP_Y; // 689
  return yLv20 - ISO_TILE_H + ((x - xLv20) * ISO_STEP_Y) / ISO_STEP_X;
}

export function IsometricGroundSvg({
  tier,
  nextTier,
  theme,
}: {
  tier: PuzzleTier;
  nextTier: PuzzleTier | null;
  theme: 'dark' | 'light';
}) {
  const currentPal = getGroundPalette(tier.id, theme);
  const nextPal = getGroundPalette(nextTier ? nextTier.id : 'stone', theme);

  const halfW = SVG_WIDTH / 2;
  const yLeft = borderYAt(-halfW);
  const yRight = borderYAt(halfW);
  const patternY = PATH_ORIGIN_Y % ISO_TILE_H;

  return (
    <svg
      className="puzzle-path-ground-svg"
      viewBox={`${-halfW} 0 ${SVG_WIDTH} ${CANVAS_HEIGHT}`}
      width={SVG_WIDTH}
      height={CANVAS_HEIGHT}
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="iso-current-checker"
          width={ISO_TILE_W}
          height={ISO_TILE_H}
          x={-ISO_STEP_X}
          y={patternY - ISO_STEP_Y}
          patternUnits="userSpaceOnUse"
        >
          <rect width={ISO_TILE_W} height={ISO_TILE_H} fill={currentPal.light} />
          <polygon
            points={`${ISO_STEP_X},0 ${ISO_TILE_W},${ISO_STEP_Y} ${ISO_STEP_X},${ISO_TILE_H} 0,${ISO_STEP_Y}`}
            fill={currentPal.dark}
          />
        </pattern>
        <pattern
          id="iso-next-checker"
          width={ISO_TILE_W}
          height={ISO_TILE_H}
          x={-ISO_STEP_X}
          y={patternY - ISO_STEP_Y}
          patternUnits="userSpaceOnUse"
        >
          <rect width={ISO_TILE_W} height={ISO_TILE_H} fill={nextPal.light} />
          <polygon
            points={`${ISO_STEP_X},0 ${ISO_TILE_W},${ISO_STEP_Y} ${ISO_STEP_X},${ISO_TILE_H} 0,${ISO_STEP_Y}`}
            fill={nextPal.dark}
          />
        </pattern>
      </defs>

      {/* Active tier isometric diamond grass */}
      <rect
        x={-halfW}
        y={0}
        width={SVG_WIDTH}
        height={CANVAS_HEIGHT}
        fill="url(#iso-current-checker)"
      />

      {/* Next-tier isometric diamond zone above the diagonal edge */}
      <polygon
        points={`${-halfW},0 ${halfW},0 ${halfW},${yRight} ${-halfW},${yLeft}`}
        fill="url(#iso-next-checker)"
      />

      {/* Crisp seam shadow between current meadow and next-tier stone */}
      <line
        x1={-halfW}
        y1={yLeft}
        x2={halfW}
        y2={yRight}
        stroke={currentPal.border}
        strokeWidth="3.5"
        opacity="0.55"
      />
      <line
        x1={-halfW}
        y1={yLeft - 2}
        x2={halfW}
        y2={yRight - 2}
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.5"
      />
    </svg>
  );
}

const TILE_ACCENTS: Record<
  PuzzleTier['id'],
  {
    lightTop: string;
    lightRing: string;
    darkTop: string;
    darkRing: string;
    bark: string;
    barkDark: string;
    isStoneLike?: boolean;
  }
> = {
  wood: {
    lightTop: '#ebd09a',
    lightRing: '#cfa366',
    darkTop: '#a47344',
    darkRing: '#82552c',
    bark: '#5a361d',
    barkDark: '#3f2311',
  },
  stone: {
    lightTop: '#cbd3d8',
    lightRing: '#a9b3ba',
    darkTop: '#7f8991',
    darkRing: '#677178',
    bark: '#566068',
    barkDark: '#3e464d',
    isStoneLike: true,
  },
  bronze: {
    lightTop: '#e6ae7a',
    lightRing: '#c4834b',
    darkTop: '#a36132',
    darkRing: '#824921',
    bark: '#5e3214',
    barkDark: '#42200a',
  },
  silver: {
    lightTop: '#e2e9f0',
    lightRing: '#b8c4d1',
    darkTop: '#95a3b3',
    darkRing: '#768494',
    bark: '#556270',
    barkDark: '#3c4652',
    isStoneLike: true,
  },
  crystal: {
    lightTop: '#9ae4fa',
    lightRing: '#5bc3e6',
    darkTop: '#3692b8',
    darkRing: '#227294',
    bark: '#19546e',
    barkDark: '#0f394d',
  },
  elite: {
    lightTop: '#ccb7fa',
    lightRing: '#9e7fe0',
    darkTop: '#7451bd',
    darkRing: '#583799',
    bark: '#3f2473',
    barkDark: '#2a1552',
  },
  champion: {
    lightTop: '#fae08c',
    lightRing: '#dba63b',
    darkTop: '#bd7c19',
    darkRing: '#945b0b',
    bark: '#663c05',
    barkDark: '#452702',
  },
  legend: {
    lightTop: '#ffadc0',
    lightRing: '#e06c88',
    darkTop: '#b8324f',
    darkRing: '#8f1f37',
    bark: '#631224',
    barkDark: '#420916',
  },
};

// Isometric diamond wood-slice stump (or carved stone block for Stone/Silver/locked preview)
export function IsometricTileSvg({
  tierId,
  isDarkChecker,
  isCurrent,
  isCompleted,
  isPreview = false,
}: {
  tierId: PuzzleTier['id'];
  isDarkChecker: boolean;
  isCurrent?: boolean;
  isCompleted?: boolean;
  isPreview?: boolean;
}) {
  const pal = TILE_ACCENTS[tierId];
  const topColor = isDarkChecker ? pal.darkTop : pal.lightTop;
  const ringColor = isDarkChecker ? pal.darkRing : pal.lightRing;

  return (
    <svg
      className="puzzle-stone-svg"
      viewBox="0 0 80 68"
      width="74"
      height="63"
      aria-hidden="true"
    >
      {/* Ground drop shadow */}
      <path
        d="M 40 16 L 75 37 Q 78 39 75 41 L 40 62 Q 38 63 36 62 L 5 41 Q 2 39 5 37 L 36 16 Q 38 15 40 16 Z"
        fill="rgba(0, 0, 0, 0.34)"
        transform="translate(0, 4)"
      />

      {/* Active glowing rim */}
      {isCurrent && (
        <path
          d="M 40 6 L 76 28 Q 79 30 76 32 L 40 54 Q 38 55 36 54 L 4 32 Q 1 30 4 28 L 36 6 Q 38 5 40 6 Z"
          fill="none"
          stroke="#d9ff7a"
          strokeWidth="3.5"
          opacity="0.9"
        />
      )}

      {/* 3D extruded bark / stone side skirt */}
      <path
        d="M 5 30 L 5 39 Q 5 41 7 42 L 37 60 Q 40 62 43 60 L 73 42 Q 75 41 75 39 L 75 30 L 40 51 Z"
        fill={pal.bark}
      />
      {/* Darker right-side shadow face for crisp isometric 3D depth */}
      <path
        d="M 40 51 L 75 30 L 75 39 Q 75 41 73 42 L 43 60 Q 41 61 40 61 Z"
        fill={pal.barkDark}
      />
      {/* Bark vertical grooves / stone bevel notches */}
      {!pal.isStoneLike ? (
        <g stroke={pal.barkDark} strokeWidth="1.5" strokeLinecap="round" opacity="0.7">
          <line x1="14" y1="38" x2="14" y2="45" />
          <line x1="23" y1="43" x2="23" y2="51" />
          <line x1="32" y1="48" x2="32" y2="56" />
          <line x1="51" y1="46" x2="51" y2="54" stroke="#2c1608" />
          <line x1="63" y1="39" x2="63" y2="47" stroke="#2c1608" />
        </g>
      ) : (
        <g stroke="rgba(255,255,255,0.16)" strokeWidth="1.3" strokeLinecap="round">
          <line x1="18" y1="41" x2="18" y2="48" />
          <line x1="58" y1="43" x2="58" y2="49" stroke="rgba(0,0,0,0.3)" />
        </g>
      )}

      {/* Top isometric diamond face */}
      <path
        d="M 40 7 Q 42 7 44 8 L 74 26 Q 77 28 74 30 L 44 48 Q 40 50 36 48 L 6 30 Q 3 28 6 26 L 36 8 Q 38 7 40 7 Z"
        fill={topColor}
        stroke={isCurrent ? '#fff2b0' : isCompleted ? '#8cd452' : ringColor}
        strokeWidth={isCurrent ? '2.2' : '1.4'}
      />

      {/* Top-edge specular rim highlight */}
      <path
        d="M 8 28 L 38 10 Q 40 9 42 10 L 72 28"
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* Concentric wood growth rings OR carved stone tile cracks & moss */}
      {!pal.isStoneLike ? (
        <g fill="none" stroke={ringColor} strokeLinecap="round" opacity="0.72">
          <path
            d="M 40 12 L 66 28 L 40 44 L 14 28 Z"
            strokeWidth="1.3"
          />
          <path
            d="M 40 17 L 57 28 L 40 39 L 23 28 Z"
            strokeWidth="1.2"
          />
          <ellipse cx="40" cy="28" rx="9.5" ry="6" strokeWidth="1.1" />
        </g>
      ) : (
        <g>
          {/* Crossed stone slab seams */}
          <line x1="23" y1="18" x2="57" y2="38" stroke={ringColor} strokeWidth="1.2" opacity="0.75" />
          <line x1="57" y1="18" x2="23" y2="38" stroke={ringColor} strokeWidth="1.2" opacity="0.75" />
          {/* Little moss tufts on preview stone blocks */}
          {isPreview && (
            <g fill="#5c9c43" opacity="0.78">
              <circle cx="22" cy="36" r="2.1" />
              <circle cx="25" cy="37" r="1.6" />
              <circle cx="57" cy="21" r="1.9" />
            </g>
          )}
        </g>
      )}
    </svg>
  );
}

function LogCabinProp({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Ground shadow */}
      <ellipse cx="0" cy="34" rx="54" ry="26" fill="rgba(0,0,0,0.28)" />

      {/* Left shaded timber wall (isometric front-left face) */}
      <polygon points="-46,6 0,32 0,-12 -46,-38" fill="#8b5d38" />
      {/* Log horizontal stripes on front-left wall */}
      <g stroke="#6c4324" strokeWidth="2.2">
        <line x1="-45" y1="-28" x2="0" y2="-2" />
        <line x1="-45" y1="-18" x2="0" y2="8" />
        <line x1="-45" y1="-8" x2="0" y2="18" />
        <line x1="-45" y1="2" x2="0" y2="28" />
      </g>

      {/* Right sunlit timber wall (front-right face) */}
      <polygon points="0,32 46,6 46,-34 0,-8" fill="#ba8654" />
      <g stroke="#966538" strokeWidth="2.2">
        <line x1="0" y1="2" x2="45" y2="-24" />
        <line x1="0" y1="12" x2="45" y2="-14" />
        <line x1="0" y1="22" x2="45" y2="-4" />
      </g>

      {/* Corner notched log ends */}
      {[-34, -24, -14, -4, 6].map((ly, i) => (
        <g key={ly}>
          <circle cx="-46" cy={ly} r="3.4" fill="#d4a46e" stroke="#5e3a1e" strokeWidth="1" />
          <circle cx="0" cy={ly + 24} r="3.4" fill="#c7945e" stroke="#5e3a1e" strokeWidth="1" />
          {i > 0 && (
            <circle cx="46" cy={ly - 4} r="3.2" fill="#e0b37e" stroke="#6c4324" strokeWidth="1" />
          )}
        </g>
      ))}

      {/* Front gable wall */}
      <polygon points="-46,-38 0,-12 -23,-58" fill="#a27045" />

      {/* Front door with green chess pawn window motif */}
      <polygon points="-31,15 -14,25 -14,-10 -31,-20" fill="#59361d" stroke="#3c220f" strokeWidth="1.4" />
      <polygon points="-27,-2 -18,3 -18,-10 -27,-15" fill="#e9f2dc" stroke="#3c220f" strokeWidth="1" />
      {/* Tiny green pawn silhouette inside door window */}
      <circle cx="-22.5" cy="-9" r="2.2" fill="#4b8338" />
      <path d="M-25,-3 L-20,-3 L-22.5,-7 Z" fill="#4b8338" />
      <circle cx="-17" cy="9" r="1.4" fill="#e8c36b" />

      {/* Cozy side window with warm glow & tiny cat silhouette */}
      <polygon points="15,8 34,-3 34,-17 15,-6" fill="#ffe7a6" stroke="#5c381e" strokeWidth="1.8" />
      <line x1="24.5" y1="-11.5" x2="24.5" y2="2.5" stroke="#5c381e" strokeWidth="1.4" />
      {/* Tiny cat ears in window */}
      <circle cx="29" cy="-3" r="2.6" fill="#9c6b47" />
      <polygon points="27,-5 28,-8 30,-5" fill="#9c6b47" />
      <polygon points="30,-5 31,-8 32,-5" fill="#9c6b47" />

      {/* Roof (back slope + rich shingled front-right slope) */}
      <polygon points="-52,-36 -23,-64 25,-90 -4,-62" fill="#5e3c24" />
      <polygon points="-23,-64 25,-90 54,-38 4,-10" fill="#774c2d" stroke="#472b17" strokeWidth="1.4" />
      {/* Scalloped shingle rows */}
      <g stroke="#54331c" strokeWidth="1.4" fill="none" opacity="0.72">
        <path d="M-14,-56 Q-8,-50 -3,-55 Q3,-49 9,-54 Q15,-48 21,-53 Q27,-47 33,-52" />
        <path d="M-9,-44 Q-3,-38 3,-43 Q9,-37 15,-42 Q21,-36 27,-41 Q33,-35 39,-40" />
        <path d="M-4,-32 Q2,-26 8,-31 Q14,-25 20,-30 Q26,-24 32,-29 Q38,-23 44,-28" />
        <path d="M1,-20 Q7,-14 13,-19 Q19,-13 25,-18 Q31,-12 37,-17 Q43,-11 49,-16" />
      </g>
      {/* Roof ridge cap */}
      <line x1="-24" y1="-64" x2="25" y2="-90" stroke="#9b6a44" strokeWidth="4" strokeLinecap="round" />

      {/* Stone chimney + rising translucent smoke */}
      <g transform="translate(22, -74)">
        <polygon points="-7,4 0,8 0,-12 -7,-16" fill="#7f8890" />
        <polygon points="0,8 8,4 8,-16 0,-12" fill="#9ea8b0" />
        <polygon points="-7,-16 0,-20 8,-16 0,-12" fill="#b8c2ca" />
        <ellipse cx="0.5" cy="-16" rx="4" ry="2" fill="#3a4046" />
        {/* Smoke wisps */}
        <circle cx="2" cy="-24" r="4" fill="#ffffff" opacity="0.34" />
        <circle cx="6" cy="-33" r="5.5" fill="#ffffff" opacity="0.24" />
        <circle cx="4" cy="-43" r="6.5" fill="#ffffff" opacity="0.16" />
      </g>

      {/* Bush & tiny wildflowers at cabin corner */}
      <g transform="translate(36, 20)">
        <circle cx="0" cy="0" r="11" fill="#4f8b37" />
        <circle cx="9" cy="3" r="8.5" fill="#5fa143" />
        <circle cx="-7" cy="4" r="7.5" fill="#447b2f" />
      </g>
      <circle cx="-40" cy="18" r="2.2" fill="#fff7c2" />
      <circle cx="-46" cy="14" r="1.8" fill="#ff9bb2" />
      <circle cx="-35" cy="23" r="1.7" fill="#ffffff" />
    </g>
  );
}

function ParkBenchProp({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Shady leafy tree behind the bench */}
      <g transform="translate(-14, -56)">
        <ellipse cx="0" cy="48" rx="22" ry="11" fill="rgba(0,0,0,0.22)" />
        <path d="M-6,46 L-5,6 L5,6 L7,46 Z" fill="#8b5a34" />
        <path d="M0,46 L0,6 L5,6 L7,46 Z" fill="#734827" />
        <circle cx="-16" cy="-6" r="19" fill="#4c8734" />
        <circle cx="16" cy="-4" r="18" fill="#57963c" />
        <circle cx="0" cy="-20" r="22" fill="#63a645" />
        <circle cx="-6" cy="-24" r="13" fill="#73b752" opacity="0.7" />
      </g>

      {/* Small bush & wildflowers to right of bench */}
      <g transform="translate(34, -8)">
        <circle cx="0" cy="0" r="12" fill="#4d8a35" />
        <circle cx="8" cy="4" r="9" fill="#5da041" />
        <circle cx="-8" cy="4" r="8" fill="#42782d" />
      </g>
      <circle cx="40" cy="8" r="2.3" fill="#ffd952" />
      <circle cx="46" cy="12" r="1.9" fill="#fff4a8" />
      <circle cx="14" cy="-28" r="2" fill="#ffffff" />
      <circle cx="20" cy="-31" r="1.8" fill="#fff3b0" />

      {/* Bench ground shadow */}
      <ellipse cx="0" cy="22" rx="46" ry="18" fill="rgba(0,0,0,0.28)" />

      {/* Back legs & slatted backrest */}
      <line x1="-28" y1="-2" x2="-28" y2="20" stroke="#4f2d16" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="16" y1="-26" x2="16" y2="-4" stroke="#4f2d16" strokeWidth="3.5" strokeLinecap="round" />
      <polygon points="-32,-14 18,-42 18,-35 -32,-7" fill="#9c6538" stroke="#5b361a" strokeWidth="1" />
      <polygon points="-32,-5 18,-33 18,-26 -32,2" fill="#8b572f" stroke="#5b361a" strokeWidth="1" />

      {/* Bench seat slats */}
      <polygon points="-36,6 16,-23 35,-12 -17,17" fill="#b47947" stroke="#5b361a" strokeWidth="1.2" />
      <line x1="-29" y1="10" x2="23" y2="-19" stroke="#6f4422" strokeWidth="1.3" />
      <line x1="-23" y1="13" x2="29" y2="-16" stroke="#6f4422" strokeWidth="1.3" />

      {/* Front bench legs & curved armrests */}
      <line x1="-17" y1="17" x2="-17" y2="33" stroke="#5b361a" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="34" y1="-12" x2="34" y2="4" stroke="#5b361a" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M-34,-2 Q-26,3 -16,13" fill="none" stroke="#7c4c26" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M17,-30 Q26,-24 35,-14" fill="none" stroke="#7c4c26" strokeWidth="3.5" strokeLinecap="round" />

      {/* Miniature isometric chessboard on the bench seat */}
      <g transform="translate(-14, 1)">
        <polygon points="0,-10 17,-1 0,8 -17,-1" fill="#e8e8cc" stroke="#445c30" strokeWidth="1.2" />
        {/* Alternating 4x4 simplified mini squares */}
        <polygon points="0,-10 4.2,-7.7 0,-5.5 -4.2,-7.7" fill="#6d934e" />
        <polygon points="8.5,-5.5 12.7,-3.2 8.5,-1 4.2,-3.2" fill="#6d934e" />
        <polygon points="-8.5,-5.5 -4.2,-3.2 -8.5,-1 -12.7,-3.2" fill="#6d934e" />
        <polygon points="0,-5.5 4.2,-3.2 0,-1 -4.2,-3.2" fill="#6d934e" />
        <polygon points="0,-1 4.2,1.2 0,3.5 -4.2,1.2" fill="#6d934e" />
        <polygon points="-8.5,-1 -4.2,1.2 -8.5,3.5 -12.7,1.2" fill="#6d934e" />
        <polygon points="8.5,-1 12.7,1.2 8.5,3.5 4.2,1.2" fill="#6d934e" />
        <polygon points="0,3.5 4.2,5.7 0,8 -4.2,5.7" fill="#6d934e" />
      </g>

      {/* Cute white chess pawn spectator figurine resting on the bench */}
      <g transform="translate(12, -16)">
        <ellipse cx="0" cy="4" rx="7" ry="3.5" fill="rgba(0,0,0,0.22)" />
        <path d="M-7,3 Q0,6 7,3 L4,-5 L-4,-5 Z" fill="#e9edf2" stroke="#9aa6b2" strokeWidth="1" />
        <circle cx="0" cy="-10" r="6" fill="#f7f9fc" stroke="#9aa6b2" strokeWidth="1" />
        <circle cx="0" cy="-19" r="5" fill="#ffffff" stroke="#9aa6b2" strokeWidth="1" />
      </g>
    </g>
  );
}

function LilyPondProp({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Grassy outer shoreline */}
      <path
        d="M-54,4 Q-60,-22 -24,-34 Q18,-46 46,-22 Q64,0 46,24 Q14,42 -26,32 Q-50,24 -54,4 Z"
        fill="#3e7430"
        opacity="0.7"
      />
      {/* Cerulean water surface */}
      <path
        d="M-46,4 Q-52,-18 -20,-28 Q16,-38 40,-18 Q56,0 40,20 Q12,36 -22,26 Q-44,20 -46,4 Z"
        fill="#1993e6"
        stroke="#276e37"
        strokeWidth="2.5"
      />
      {/* Lighter water depth ripple */}
      <path
        d="M-32,2 Q-34,-12 -14,-18 Q10,-24 26,-12 Q36,0 24,14 Q6,24 -16,18 Q-30,14 -32,2 Z"
        fill="#27aef8"
        opacity="0.55"
      />
      {/* Water shimmer arcs */}
      <path d="M-24,-10 Q-12,-14 -4,-9" fill="none" stroke="#8ae0ff" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
      <path d="M-6,12 Q6,15 16,10" fill="none" stroke="#8ae0ff" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />

      {/* Lily pads */}
      <g transform="translate(18, 12)">
        <ellipse cx="0" cy="0" rx="14" ry="9" fill="#68b847" stroke="#3c7a26" strokeWidth="1.2" />
        <polygon points="0,0 13,-3 12,4" fill="#1993e6" />
        <path d="M-8,-2 L0,0 M-3,6 L0,0" stroke="#88d663" strokeWidth="1" />
      </g>
      <g transform="translate(-14, 3)">
        <ellipse cx="0" cy="0" rx="10" ry="6.5" fill="#70c24e" stroke="#3c7a26" strokeWidth="1.1" />
        <polygon points="0,0 -9,-2 -8,3" fill="#27aef8" />
      </g>
      <g transform="translate(-8, 18)">
        <ellipse cx="0" cy="0" rx="7" ry="4.5" fill="#64b344" stroke="#3c7a26" strokeWidth="1" />
      </g>

      {/* Pink water-lily blossoms */}
      <g transform="translate(4, -18)">
        <circle cx="-4" cy="0" r="4" fill="#ff3b6b" />
        <circle cx="4" cy="0" r="4" fill="#ff5480" />
        <circle cx="0" cy="-3" r="4.2" fill="#ff7096" />
        <circle cx="0" cy="1" r="2.2" fill="#ffe169" />
      </g>
      <g transform="translate(-18, -12)">
        <circle cx="-2.5" cy="0" r="2.8" fill="#ff4778" />
        <circle cx="2.5" cy="0" r="2.8" fill="#ff6690" />
        <circle cx="0" cy="-1.5" r="2" fill="#ffe169" />
      </g>

      {/* Shoreline reed blades */}
      <g fill="#5ea342">
        <path d="M-48,10 Q-56,-4 -50,-16 Q-44,-4 -43,10 Z" />
        <path d="M-42,16 Q-52,6 -48,-6 Q-40,4 -37,16 Z" />
        <path d="M16,-30 Q22,-42 28,-38 Q24,-28 20,-26 Z" />
      </g>

      {/* Smooth shore rocks */}
      <ellipse cx="42" cy="22" rx="10" ry="7" fill="#a8b4bd" stroke="#6f7a82" strokeWidth="1.2" />
      <ellipse cx="51" cy="-2" rx="5.5" ry="4" fill="#b7c2ca" stroke="#758088" strokeWidth="1" />

      {/* Flat white stone + cute green frog sitting on it */}
      <g transform="translate(36, -16)">
        <polygon points="-13,3 0,-5 13,3 0,11" fill="#e6edf2" stroke="#9aa6b0" strokeWidth="1.2" />
        {/* Frog body */}
        <ellipse cx="0" cy="-3" rx="8.5" ry="6.5" fill="#65bd46" stroke="#3c7d24" strokeWidth="1.1" />
        <ellipse cx="0" cy="-1" rx="5.5" ry="3.5" fill="#9de37a" />
        {/* Frog eyes */}
        <circle cx="-4" cy="-9" r="3" fill="#65bd46" stroke="#3c7d24" strokeWidth="1" />
        <circle cx="4" cy="-9" r="3" fill="#65bd46" stroke="#3c7d24" strokeWidth="1" />
        <circle cx="-4" cy="-9" r="1.4" fill="#1d241b" />
        <circle cx="4" cy="-9" r="1.4" fill="#1d241b" />
        {/* Frog legs */}
        <path d="M-7,1 Q-11,4 -6,6 M7,1 Q11,4 6,6" fill="none" stroke="#48962c" strokeWidth="2.2" strokeLinecap="round" />
      </g>

      {/* Tiny bank wildflowers */}
      <circle cx="28" cy="-34" r="2.2" fill="#ffe45e" />
      <circle cx="-38" cy="28" r="2" fill="#ffffff" />
      <circle cx="22" cy="34" r="1.8" fill="#ff96b0" />
    </g>
  );
}

function AppleTreeProp({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Sculpted cypress bushes flanking the tree */}
      <g transform="translate(-26, 48)">
        <ellipse cx="0" cy="14" rx="16" ry="7" fill="rgba(0,0,0,0.22)" />
        <ellipse cx="0" cy="-6" rx="14" ry="22" fill="#4f8f37" />
        <ellipse cx="2" cy="-12" rx="10" ry="15" fill="#5da342" />
        <circle cx="-2" cy="-22" r="8" fill="#6cb54f" />
      </g>
      <g transform="translate(36, 12)">
        <ellipse cx="0" cy="16" rx="15" ry="7" fill="rgba(0,0,0,0.22)" />
        <ellipse cx="0" cy="-10" rx="13" ry="26" fill="#4c8c34" />
        <ellipse cx="2" cy="-16" rx="9" ry="18" fill="#5da342" />
        <circle cx="0" cy="-30" r="7.5" fill="#6cb54f" />
      </g>
      <g transform="translate(8, 36)">
        <ellipse cx="0" cy="12" rx="14" ry="6.5" fill="rgba(0,0,0,0.2)" />
        <ellipse cx="0" cy="-5" rx="12" ry="17" fill="#54963b" />
        <circle cx="-2" cy="-14" r="8.5" fill="#67ad4b" />
      </g>

      {/* Apple tree ground shadow */}
      <ellipse cx="0" cy="24" rx="34" ry="15" fill="rgba(0,0,0,0.26)" />

      {/* Textured brown trunk & branches */}
      <path d="M-8,22 Q-6,2 -7,-16 L7,-16 Q6,2 10,22 Z" fill="#8f5d38" />
      <path d="M1,22 Q1,2 2,-16 L7,-16 Q6,2 10,22 Z" fill="#704626" />
      <path d="M-4,-6 L-18,-22 M3,-10 L18,-24" stroke="#7c4e2c" strokeWidth="4.5" strokeLinecap="round" />

      {/* Multi-layered lush green canopy */}
      <circle cx="-22" cy="-28" r="19" fill="#468230" />
      <circle cx="22" cy="-26" r="18" fill="#4f8f37" />
      <circle cx="-12" cy="-46" r="20" fill="#5ca141" />
      <circle cx="13" cy="-44" r="19" fill="#63aa47" />
      <circle cx="0" cy="-30" r="22" fill="#569b3c" />
      <circle cx="0" cy="-54" r="17" fill="#72ba54" />

      {/* Bright red apples in the canopy + 1 fallen apple */}
      <circle cx="-18" cy="-38" r="3.8" fill="#e63333" />
      <circle cx="14" cy="-30" r="3.8" fill="#e63333" />
      <circle cx="4" cy="-48" r="3.6" fill="#f04242" />
      <circle cx="-6" cy="-22" r="3.5" fill="#dc2c2c" />
      <circle cx="-16" cy="22" r="3.5" fill="#e63333" />
      {/* Tiny highlights on apples */}
      <circle cx="-19" cy="-39.5" r="1.1" fill="#ffb8b8" />
      <circle cx="13" cy="-31.5" r="1.1" fill="#ffb8b8" />
      <circle cx="3" cy="-49.5" r="1" fill="#ffb8b8" />

      {/* Tiny grass wildflowers */}
      <circle cx="-4" cy="48" r="2" fill="#ffffff" />
      <circle cx="24" cy="44" r="2.2" fill="#ffe15c" />
    </g>
  );
}

function IsometricCloud({
  x,
  y,
  scale = 1,
  flip = false,
}: {
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
}) {
  return (
    <g
      transform={`translate(${x}, ${y}) scale(${flip ? -scale : scale}, ${scale})`}
      opacity="0.95"
    >
      {/* Outer pale-cyan cloud silhouette */}
      <path
        d="M-88,22 Q-98,-6 -70,-22 Q-66,-56 -28,-60 Q-4,-86 38,-62 Q74,-66 86,-28 Q108,-10 92,22 Q76,44 34,42 Q0,56 -44,44 Q-76,44 -88,22 Z"
        fill="#cdecf2"
      />
      {/* Warm cream-white main body */}
      <path
        d="M-78,15 Q-86,-8 -60,-22 Q-56,-50 -22,-52 Q0,-74 36,-52 Q66,-54 74,-22 Q92,-8 78,16 Q62,34 28,32 Q-2,44 -38,34 Q-66,34 -78,15 Z"
        fill="#f2f9e9"
      />
      {/* Layered puff curves for tactile depth */}
      <path
        d="M-44,-14 Q-26,-34 6,-26 M16,-40 Q42,-44 56,-22 M-56,10 Q-28,22 8,14 M22,12 Q46,18 62,2"
        fill="none"
        stroke="#cdecf2"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.88"
      />
    </g>
  );
}

export function PuzzlePathScenerySvg() {
  const halfW = SVG_WIDTH / 2;

  return (
    <svg
      className="puzzle-path-scenery-svg"
      viewBox={`${-halfW} 0 ${SVG_WIDTH} ${CANVAS_HEIGHT}`}
      width={SVG_WIDTH}
      height={CANVAS_HEIGHT}
      aria-hidden="true"
    >
      {/* 1. Cozy log cabin near tiles 1-4 */}
      <LogCabinProp x={122} y={1280} />

      {/* 2. Wooden park bench with mini chessboard near tiles 5-7 */}
      <ParkBenchProp x={-122} y={1140} />

      {/* 3. Blue lily-pad pond with flowers & little green frog near tiles 9-12 */}
      <LilyPondProp x={124} y={975} />

      {/* 4. Apple tree & sculpted bushes near tiles 13-17 */}
      <AppleTreeProp x={-126} y={805} />
    </svg>
  );
}

export function PuzzlePathCloudsSvg() {
  const halfW = SVG_WIDTH / 2;

  return (
    <svg
      className="puzzle-path-clouds-svg"
      viewBox={`${-halfW} 0 ${SVG_WIDTH} ${CANVAS_HEIGHT}`}
      width={SVG_WIDTH}
      height={CANVAS_HEIGHT}
      aria-hidden="true"
    >
      {/* Soft layered isometric clouds partially veiling next-tier preview tiles */}
      <IsometricCloud x={-126} y={565} scale={0.84} />
      <IsometricCloud x={124} y={445} scale={1.06} flip />
      <IsometricCloud x={-124} y={295} scale={1.15} />
      <IsometricCloud x={130} y={165} scale={0.92} flip />
    </svg>
  );
}
