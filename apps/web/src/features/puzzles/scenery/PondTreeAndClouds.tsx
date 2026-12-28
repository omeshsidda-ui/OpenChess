import type { PuzzleTier } from '@/features/puzzles/puzzles';

// Unified high-angle isometric basis (~40.24° diamond slope, matching Chess.com iOS 52.3 x 44.5 px)
export const ISO_STEP_X = 52;
export const ISO_STEP_Y = 44;
export const ISO_TILE_W = ISO_STEP_X * 2; // 104
export const ISO_TILE_H = ISO_STEP_Y * 2; // 88
export const ISO_SLOPE = ISO_STEP_Y / ISO_STEP_X; // 0.8461538
export const PATH_ORIGIN_Y = 1660;
export const CANVAS_HEIGHT = 1774; // Ends cleanly right below Tile 1 + XP bar; plain green shows only on iOS rubber-band pull
export const SVG_WIDTH = 960;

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
  solidBottom: string;
  skyTop: string;
  border: string;
  scrimTop: string;
  scrimBottom: string;
}

const TIER_GROUND_DARK: Record<PuzzleTier['id'], GroundPalette> = {
  wood: {
    light: '#3a5735',
    dark: '#324c2e',
    solidBottom: '#324c2e',
    skyTop: '#d4e4ea',
    border: '#233820',
    scrimTop: 'rgba(50, 76, 46, 0.88)',
    scrimBottom: '#2b3626',
  },
  stone: {
    light: '#b4b5b0',
    dark: '#a2a19d',
    solidBottom: '#a2a19d',
    skyTop: '#d7e3e8',
    border: '#767874',
    scrimTop: 'rgba(42, 46, 48, 0.84)',
    scrimBottom: '#2b3033',
  },
  bronze: {
    light: '#7d4d2c',
    dark: '#6d4124',
    solidBottom: '#6d4124',
    skyTop: '#d4e2e8',
    border: '#502d16',
    scrimTop: 'rgba(42, 24, 14, 0.86)',
    scrimBottom: '#291a10',
  },
  silver: {
    light: '#6c7986',
    dark: '#5e6b78',
    solidBottom: '#5e6b78',
    skyTop: '#d8e6ee',
    border: '#44505c',
    scrimTop: 'rgba(28, 34, 40, 0.86)',
    scrimBottom: '#21282e',
  },
  crystal: {
    light: '#246885',
    dark: '#1d5872',
    solidBottom: '#1d5872',
    skyTop: '#d4edf5',
    border: '#123e52',
    scrimTop: 'rgba(14, 38, 50, 0.86)',
    scrimBottom: '#102836',
  },
  elite: {
    light: '#4f3484',
    dark: '#422972',
    solidBottom: '#422972',
    skyTop: '#dfdcf0',
    border: '#2d1a52',
    scrimTop: 'rgba(24, 14, 44, 0.86)',
    scrimBottom: '#1c1232',
  },
  champion: {
    light: '#85561c',
    dark: '#744915',
    solidBottom: '#744915',
    skyTop: '#ece7da',
    border: '#54330b',
    scrimTop: 'rgba(44, 28, 10, 0.86)',
    scrimBottom: '#2c1d0c',
  },
  legend: {
    light: '#7d2439',
    dark: '#6b1c2f',
    solidBottom: '#6b1c2f',
    skyTop: '#ebd9df',
    border: '#4c1120',
    scrimTop: 'rgba(40, 12, 20, 0.86)',
    scrimBottom: '#2a0e16',
  },
};

const TIER_GROUND_LIGHT: Record<PuzzleTier['id'], GroundPalette> = {
  wood: {
    light: '#477a3f',
    dark: '#3e6e37',
    solidBottom: '#3e6e37',
    skyTop: '#e7f3f7',
    border: '#2c5326',
    scrimTop: 'rgba(46, 84, 40, 0.78)',
    scrimBottom: 'rgba(34, 62, 30, 0.94)',
  },
  stone: {
    light: '#b9bbb6',
    dark: '#a8a9a4',
    solidBottom: '#a8a9a4',
    skyTop: '#e6f1f5',
    border: '#7d807b',
    scrimTop: 'rgba(54, 60, 64, 0.72)',
    scrimBottom: 'rgba(42, 48, 52, 0.9)',
  },
  bronze: {
    light: '#925c36',
    dark: '#804e2b',
    solidBottom: '#804e2b',
    skyTop: '#e6f1f5',
    border: '#5f381d',
    scrimTop: 'rgba(48, 28, 16, 0.76)',
    scrimBottom: 'rgba(42, 24, 14, 0.9)',
  },
  silver: {
    light: '#7a8896',
    dark: '#6c7a88',
    solidBottom: '#6c7a88',
    skyTop: '#e8f3f8',
    border: '#4d5966',
    scrimTop: 'rgba(34, 42, 50, 0.74)',
    scrimBottom: 'rgba(28, 36, 44, 0.9)',
  },
  crystal: {
    light: '#2f7b9b',
    dark: '#266c8a',
    solidBottom: '#266c8a',
    skyTop: '#e4f5fa',
    border: '#194f66',
    scrimTop: 'rgba(16, 44, 58, 0.76)',
    scrimBottom: 'rgba(12, 36, 48, 0.9)',
  },
  elite: {
    light: '#61439d',
    dark: '#53378b',
    solidBottom: '#53378b',
    skyTop: '#ece9f8',
    border: '#3b2469',
    scrimTop: 'rgba(30, 18, 54, 0.76)',
    scrimBottom: 'rgba(24, 14, 44, 0.9)',
  },
  champion: {
    light: '#9c6824',
    dark: '#8a591c',
    solidBottom: '#8a591c',
    skyTop: '#f5f0e4',
    border: '#654010',
    scrimTop: 'rgba(50, 32, 10, 0.76)',
    scrimBottom: 'rgba(42, 26, 8, 0.9)',
  },
  legend: {
    light: '#942e47',
    dark: '#81243b',
    solidBottom: '#81243b',
    skyTop: '#f5e8ec',
    border: '#5e1628',
    scrimTop: 'rgba(46, 14, 24, 0.76)',
    scrimBottom: 'rgba(38, 10, 18, 0.9)',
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

// Tier boundary line parallel to Lv 17..20 along the 40.24° diamond grid edge
function borderYAt(x: number): number {
  const xLv20 = -1 * ISO_STEP_X;
  const yLv20 = PATH_ORIGIN_Y - 19 * ISO_STEP_Y; // 824
  return yLv20 - ISO_TILE_H + ((x - xLv20) * ISO_STEP_Y) / ISO_STEP_X;
}

// Crisp diamond-sawtooth bottom edge below Tile 1 so light meadow diamonds terminate
// naturally along their 40.24° facets into seamless solid meadow green (matching Chess.com iOS)
function buildMeadowBottomClipPolygon(halfW: number): string {
  const yApex = PATH_ORIGIN_Y + ISO_STEP_Y; // 1704 (centers of the last light diamond row)
  const yTip = yApex + ISO_STEP_Y; // 1748 (bottom tips of those light diamonds)
  const pts: string[] = [`${-halfW},0`, `${halfW},0`];
  const startCol = Math.ceil(halfW / ISO_STEP_X) + 1;
  const endCol = -startCol;
  for (let col = startCol; col >= endCol; col--) {
    const x = col * ISO_STEP_X;
    const isLightCol = Math.abs(col) % 2 === 1;
    pts.push(`${x},${isLightCol ? yTip : yApex}`);
  }
  return pts.join(' ');
}

const MEADOW_BOTTOM_CLIP_POINTS = buildMeadowBottomClipPolygon(SVG_WIDTH / 2);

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
  const isLight = theme === 'light';

  return (
    <svg
      className="puzzle-path-ground-svg"
      viewBox={`${-halfW} 0 ${SVG_WIDTH} ${CANVAS_HEIGHT}`}
      width={SVG_WIDTH}
      height={CANVAS_HEIGHT}
      style={{ width: SVG_WIDTH, height: CANVAS_HEIGHT }}
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="oc-ground-current-checker"
          width={ISO_TILE_W}
          height={ISO_TILE_H}
          x={-ISO_STEP_X}
          y={patternY - ISO_STEP_Y}
          patternUnits="userSpaceOnUse"
        >
          <rect
            width={ISO_TILE_W}
            height={ISO_TILE_H}
            fill={currentPal.light}
          />
          <polygon
            points={`${ISO_STEP_X},0 ${ISO_TILE_W},${ISO_STEP_Y} ${ISO_STEP_X},${ISO_TILE_H} 0,${ISO_STEP_Y}`}
            fill={currentPal.dark}
          />
        </pattern>

        <pattern
          id="oc-ground-next-checker"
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

        {/* Soft misty sky wash over the upper next-tier preview zone */}
        <linearGradient id="oc-ground-mist-wash" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={isLight ? '#e4f2f7' : '#d5e4ec'}
            stopOpacity={isLight ? 0.56 : 0.4}
          />
          <stop
            offset="44%"
            stopColor={isLight ? '#dcecf3' : '#c6d8e2'}
            stopOpacity={isLight ? 0.28 : 0.18}
          />
          <stop
            offset="78%"
            stopColor={isLight ? '#d6e9f0' : '#bacdd8'}
            stopOpacity={isLight ? 0.08 : 0.05}
          />
          <stop
            offset="100%"
            stopColor={isLight ? '#d6e9f0' : '#bacdd8'}
            stopOpacity="0"
          />
        </linearGradient>

        <clipPath id="oc-ground-meadow-clip">
          <polygon points={MEADOW_BOTTOM_CLIP_POINTS} />
        </clipPath>

        <clipPath id="oc-ground-stone-clip">
          <polygon
            points={`${-halfW},0 ${halfW},0 ${halfW},${yRight} ${-halfW},${yLeft}`}
          />
        </clipPath>
      </defs>

      {/* Seamless solid tier meadow base extending past bottom of Tile 1 (eliminates overscroll gaps) */}
      <rect
        x={-halfW}
        y={0}
        width={SVG_WIDTH}
        height={CANVAS_HEIGHT}
        fill={currentPal.solidBottom}
      />

      {/* Active tier seamless 40.24° isometric diamond grass ending on natural diamond facets */}
      <rect
        x={-halfW}
        y={0}
        width={SVG_WIDTH}
        height={CANVAS_HEIGHT}
        fill="url(#oc-ground-current-checker)"
        clipPath="url(#oc-ground-meadow-clip)"
      />

      {/* Next-tier isometric diamond zone above the diagonal edge */}
      <polygon
        points={`${-halfW},0 ${halfW},0 ${halfW},${yRight} ${-halfW},${yLeft}`}
        fill="url(#oc-ground-next-checker)"
      />

      {/* Soft misty sky gradient wash over the upper Stone zone */}
      <polygon
        points={`${-halfW},0 ${halfW},0 ${halfW},${yRight} ${-halfW},${yLeft}`}
        fill="url(#oc-ground-mist-wash)"
      />

      {/* Subtle feathered mist band just above the diagonal seam */}
      <g clipPath="url(#oc-ground-stone-clip)">
        <line
          x1={-halfW}
          y1={yLeft - 8}
          x2={halfW}
          y2={yRight - 8}
          stroke={
            isLight ? 'rgba(232, 244, 249, 0.24)' : 'rgba(202, 218, 226, 0.16)'
          }
          strokeWidth="16"
        />
      </g>

      {/* Crisp grounded transition along the diagonal Lv 20 -> Stone border */}
      <line
        x1={-halfW}
        y1={yLeft + 3}
        x2={halfW}
        y2={yRight + 3}
        stroke={currentPal.border}
        strokeWidth="6"
        opacity="0.26"
      />
      <line
        x1={-halfW}
        y1={yLeft + 0.8}
        x2={halfW}
        y2={yRight + 0.8}
        stroke={currentPal.border}
        strokeWidth="2.4"
        opacity="0.52"
      />
      <line
        x1={-halfW}
        y1={yLeft - 1}
        x2={halfW}
        y2={yRight - 1}
        stroke={nextPal.border}
        strokeWidth="1.2"
        opacity="0.28"
      />
    </svg>
  );
}

// ============================================================================
// LilyPondProp — vibrant cerulean pond ringed with pointed grass tufts,
// 3 V-notched lily pads, 2 crimson-pink lotus flowers, shore stones,
// and a smiling green frog perched on a 40.24°-aligned white stone block
// ============================================================================

export function LilyPondProp({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <radialGradient id="oc-pond-water" cx="44%" cy="40%" r="58%">
          <stop offset="0%" stopColor="#35bbf9" />
          <stop offset="48%" stopColor="#1b94e6" />
          <stop offset="84%" stopColor="#1173c7" />
          <stop offset="100%" stopColor="#0b5ba6" />
        </radialGradient>

        <radialGradient id="oc-pond-shimmer" cx="40%" cy="38%" r="52%">
          <stop offset="0%" stopColor="#8ce6ff" stopOpacity="0.45" />
          <stop offset="62%" stopColor="#3bc4ff" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#1b94e6" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="oc-pond-pad" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#86d15a" />
          <stop offset="60%" stopColor="#5eab3e" />
          <stop offset="100%" stopColor="#43872b" />
        </linearGradient>

        <linearGradient id="oc-pond-stone-top" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e4ecf0" />
        </linearGradient>

        <radialGradient id="oc-pond-frog" cx="38%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#94e35f" />
          <stop offset="58%" stopColor="#65bd3f" />
          <stop offset="100%" stopColor="#438e26" />
        </radialGradient>
      </defs>

      {/* Soft ground shadow around pond */}
      <ellipse cx="1" cy="7" rx="60" ry="42" fill="rgba(14, 34, 14, 0.22)" />

      {/* Organic uneven grass-blade tufts hugging the upper & left shoreline */}
      <g>
        <path d="M-36,-18 Q-44,-33 -34,-37 Q-28,-29 -27,-19 Z" fill="#4f8238" />
        <path d="M-24,-24 Q-26,-39 -16,-41 Q-13,-31 -15,-22 Z" fill="#639848" />
        <path d="M-12,-28 Q-10,-43 -2,-41 Q-1,-32 -5,-26 Z" fill="#52873b" />
        <path d="M2,-29 Q7,-44 15,-39 Q13,-30 7,-26 Z" fill="#6ca04d" />
        <path d="M16,-25 Q24,-39 30,-32 Q24,-23 19,-21 Z" fill="#558a3d" />
        <path d="M-47,-2 Q-60,-14 -52,-22 Q-43,-14 -41,-4 Z" fill="#588e3f" />
        <path d="M-50,12 Q-61,2 -54,-8 Q-45,0 -42,10 Z" fill="#669b49" />
      </g>

      {/* Natural lake-cerulean pond water tilted gently along the isometric slope */}
      <path
        d="M-46,2 C-48,-18 -24,-33 1,-30 C24,-28 44,-10 49,6 C54,23 36,39 11,38 C-14,37 -44,24 -46,2 Z"
        fill="url(#oc-pond-water)"
      />
      <path
        d="M-37,2 C-39,-13 -19,-24 1,-22 C19,-20 35,-7 39,6 C43,19 29,31 10,30 C-10,29 -35,19 -37,2 Z"
        fill="url(#oc-pond-shimmer)"
      />

      {/* Subtle stylized water ripples */}
      <path
        d="M-26,-11 Q-14,-15 -4,-9"
        fill="none"
        stroke="#9ee2ff"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.65"
      />
      <path
        d="M-15,19 Q-2,24 11,18"
        fill="none"
        stroke="#8ad8fa"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.58"
      />
      <path
        d="M12,-4 Q22,-7 30,-1"
        fill="none"
        stroke="#a8e6ff"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.52"
      />

      {/* Lily pad 1 (large, bottom-right) */}
      <g transform="translate(17, 13) rotate(-6)">
        <ellipse
          cx="0"
          cy="2.4"
          rx="16.5"
          ry="11.5"
          fill="rgba(8, 46, 86, 0.26)"
        />
        <path
          d="M 0,0 L 15.2,-3.6 A 16.5 11.5 0 1 0 14.4,4.4 Z"
          fill="url(#oc-pond-pad)"
          stroke="#3b7227"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path
          d="M0,0 L-11.5,-2.2 M0,0 L-7,7.2 M0,0 L-5.5,-7.2 M0,0 L4.5,8.2"
          stroke="#98d56e"
          strokeWidth="0.95"
          strokeLinecap="round"
          opacity="0.78"
        />
      </g>

      {/* Lily pad 2 (medium, center-left) */}
      <g transform="translate(-14, 2) rotate(14)">
        <ellipse
          cx="0"
          cy="2"
          rx="11.4"
          ry="8.2"
          fill="rgba(8, 46, 86, 0.24)"
        />
        <path
          d="M 0,0 L -10.4,-2.6 A 11.4 8.2 0 1 1 -9.8,3.2 Z"
          fill="url(#oc-pond-pad)"
          stroke="#3b7227"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M0,0 L7.6,-2 M0,0 L5.2,4.8 M0,0 L2.2,-5.5"
          stroke="#98d56e"
          strokeWidth="0.85"
          strokeLinecap="round"
          opacity="0.76"
        />
      </g>

      {/* Lily pad 3 (small, lower-left) */}
      <g transform="translate(-11, 20) rotate(-12)">
        <ellipse
          cx="0"
          cy="1.5"
          rx="8.2"
          ry="5.8"
          fill="rgba(8, 46, 86, 0.22)"
        />
        <path
          d="M 0,0 L 7.4,-2 A 8.2 5.8 0 1 0 7,2.4 Z"
          fill="url(#oc-pond-pad)"
          stroke="#3b7227"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <path
          d="M0,0 L-5.2,-1 M0,0 L-2.4,3.5"
          stroke="#98d56e"
          strokeWidth="0.75"
          strokeLinecap="round"
          opacity="0.74"
        />
      </g>

      {/* Lush multi-petal rose-crimson lotus rosette 1 (upper-center) */}
      <g transform="translate(-3, -17)">
        <ellipse
          cx="0"
          cy="3.8"
          rx="11.5"
          ry="5.8"
          fill="rgba(8, 46, 86, 0.28)"
        />
        <path d="M-9.5,1 Q-13,-5 -4,-6.8 Q0,-2 0,2 Z" fill="#cc1e4d" />
        <path d="M9.5,1 Q13,-5 4,-6.8 Q0,-2 0,2 Z" fill="#cc1e4d" />
        <path d="M-7.5,3.8 Q-10.5,8.2 -1.5,7 Q0,3.4 0,2 Z" fill="#b81743" />
        <path d="M7.5,3.8 Q10.5,8.2 1.5,7 Q0,3.4 0,2 Z" fill="#b81743" />
        <path
          d="M-7.2,-0.5 Q-8.5,-7.5 -1.8,-7.5 Q0,-2.5 0,1.5 Z"
          fill="#eb3466"
        />
        <path d="M7.2,-0.5 Q8.5,-7.5 1.8,-7.5 Q0,-2.5 0,1.5 Z" fill="#eb3466" />
        <path
          d="M-4.8,0.8 Q-5.2,-7.2 0,-8.8 Q5.2,-7.2 4.8,0.8 Q0,3.6 -4.8,0.8 Z"
          fill="#ff5c8a"
        />
        <path
          d="M-3,1.2 Q-1.8,-4.6 0,-6.2 Q1.8,-4.6 3,1.2 Q0,2.8 -3,1.2 Z"
          fill="#ff85a8"
        />
        <circle cx="0" cy="0.4" r="1.6" fill="#ffd84d" />
      </g>

      {/* Smaller rose-pink lotus blossom 2 (upper-left) */}
      <g transform="translate(-26, -9)">
        <ellipse
          cx="0"
          cy="2.6"
          rx="6.6"
          ry="3.4"
          fill="rgba(8, 46, 86, 0.24)"
        />
        <path d="M-5.5,0.5 Q-7.4,-4.2 -2,-4.8 Q0,-1 0,1.5 Z" fill="#d42254" />
        <path d="M5.5,0.5 Q7.4,-4.2 2,-4.8 Q0,-1 0,1.5 Z" fill="#d42254" />
        <path
          d="M-3.8,0 Q-4.2,-5.4 0,-6 Q4.2,-5.4 3.8,0 Q0,2.4 -3.8,0 Z"
          fill="#ff5c8a"
        />
        <circle cx="0" cy="0.1" r="1.2" fill="#ffe05c" />
      </g>

      {/* Foreground natural grass tufts hugging left & lower shore */}
      <g>
        <path d="M-44,18 Q-54,7 -47,-2 Q-39,7 -38,18 Z" fill="#5e9444" />
        <path d="M-37,25 Q-48,16 -43,5 Q-35,14 -32,24 Z" fill="#70a751" />
        <path d="M-29,30 Q-38,22 -34,13 Q-28,20 -25,29 Z" fill="#4f8238" />
        <path d="M-11,38 Q-16,29 -9,24 Q-4,30 -4,38 Z" fill="#5c9142" />
        <path d="M3,39 Q0,29 8,24 Q13,31 11,40 Z" fill="#71a852" />
        <path d="M13,38 Q17,29 24,27 Q24,36 19,40 Z" fill="#4e8037" />
        <path d="M42,14 Q53,7 56,14 Q48,19 42,18 Z" fill="#588e3f" />
      </g>

      {/* Faceted pale-grey boulders along bottom-right & right bank */}
      <g>
        {/* Larger bottom-right boulder */}
        <ellipse
          cx="43"
          cy="27"
          rx="12.5"
          ry="8.2"
          fill="rgba(16, 36, 16, 0.28)"
        />
        <path
          d="M32,23 L37,15 L48,14 L54,21 L50,29 L37,30 Z"
          fill="#c4cdd3"
          stroke="#7f8b94"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <polygon points="37,15 48,14 45,21 34,22" fill="#e4ebef" />
        <polygon points="48,14 54,21 50,29 45,21" fill="#a2aeb7" />

        {/* Small round stone beside frog block */}
        <ellipse
          cx="52"
          cy="-1"
          rx="6.6"
          ry="4.8"
          fill="rgba(16, 36, 16, 0.24)"
        />
        <ellipse
          cx="51"
          cy="-2.4"
          rx="6.2"
          ry="4.4"
          fill="#cfd7dc"
          stroke="#808b94"
          strokeWidth="0.85"
        />
        <ellipse cx="49" cy="-4" rx="3" ry="1.6" fill="#edf2f5" />
      </g>

      {/* 40.24°-aligned bevelled white stone block + smiling bright-green frog */}
      <g transform="translate(36, -15)">
        {/* Ground cast shadow */}
        <polygon
          points="-16,8 0,-5.5 16,8 0,21.5"
          fill="rgba(14, 34, 16, 0.28)"
        />
        {/* 40.24° isometric stone side faces (dy/dx = 44/52 = 0.846) */}
        <polygon
          points="-14,2 0,13.8 0,19.4 -14,7.6"
          fill="#cad4db"
          stroke="#8b98a2"
          strokeWidth="0.85"
          strokeLinejoin="round"
        />
        <polygon
          points="14,2 0,13.8 0,19.4 14,7.6"
          fill="#9eaab4"
          stroke="#7b8892"
          strokeWidth="0.85"
          strokeLinejoin="round"
        />
        {/* 40.24° isometric stone top face */}
        <polygon
          points="-14,2 0,-9.8 14,2 0,13.8"
          fill="url(#oc-pond-stone-top)"
          stroke="#9aa8b2"
          strokeWidth="0.95"
          strokeLinejoin="round"
        />

        {/* Frog contact shadow on stone */}
        <ellipse
          cx="0"
          cy="2.6"
          rx="8.8"
          ry="4.4"
          fill="rgba(54, 72, 86, 0.24)"
        />

        {/* Frog folded hind legs */}
        <path
          d="M-6.6,1.2 Q-11.8,3.8 -6.4,6.2"
          fill="none"
          stroke="#46962a"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M6.6,1.2 Q11.8,3.8 6.4,6.2"
          fill="none"
          stroke="#46962a"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Plump green frog body */}
        <ellipse
          cx="0"
          cy="-2.8"
          rx="8.8"
          ry="6.6"
          fill="url(#oc-pond-frog)"
          stroke="#3a7d20"
          strokeWidth="1"
        />
        {/* Cream-lime belly */}
        <ellipse cx="0" cy="-0.3" rx="5.5" ry="3.3" fill="#c2f29c" />

        {/* Front feet (warm orange-green pads matching Chess.com frog!) */}
        <path
          d="M-3.4,2.8 L-4.4,5.6 M3.4,2.8 L4.4,5.6"
          stroke="#e58c28"
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* Bulging eyes */}
        <circle
          cx="-4.2"
          cy="-8.8"
          r="3.2"
          fill="#75d44c"
          stroke="#3a7d20"
          strokeWidth="0.9"
        />
        <circle
          cx="4.2"
          cy="-8.8"
          r="3.2"
          fill="#75d44c"
          stroke="#3a7d20"
          strokeWidth="0.9"
        />
        <circle cx="-4.2" cy="-8.8" r="1.9" fill="#ffffff" />
        <circle cx="4.2" cy="-8.8" r="1.9" fill="#ffffff" />
        <circle cx="-4.0" cy="-8.8" r="1.2" fill="#182216" />
        <circle cx="4.0" cy="-8.8" r="1.2" fill="#182216" />
        <circle cx="-4.5" cy="-9.4" r="0.45" fill="#ffffff" />
        <circle cx="3.5" cy="-9.4" r="0.45" fill="#ffffff" />

        {/* Rosy cheeks & gentle smile */}
        <circle cx="-5.6" cy="-4.3" r="1.2" fill="#ff98ac" opacity="0.68" />
        <circle cx="5.6" cy="-4.3" r="1.2" fill="#ff98ac" opacity="0.68" />
        <path
          d="M-3,-4.4 Q0,-2.6 3,-4.4"
          fill="none"
          stroke="#2c6618"
          strokeWidth="0.95"
          strokeLinecap="round"
        />
      </g>

      {/* Tiny bank wildflowers */}
      <g>
        <g transform="translate(18, -46)">
          <circle cx="-1.5" cy="0" r="1.4" fill="#ffffff" />
          <circle cx="1.5" cy="0" r="1.4" fill="#ffffff" />
          <circle cx="0" cy="-1.4" r="1.4" fill="#ffffff" />
          <circle cx="0" cy="1.4" r="1.4" fill="#ffffff" />
          <circle cx="0" cy="0" r="0.9" fill="#ffd84d" />
        </g>
        <g transform="translate(36, -42)">
          <circle cx="-1.6" cy="0" r="1.5" fill="#ffe04d" />
          <circle cx="1.6" cy="0" r="1.5" fill="#ffe04d" />
          <circle cx="0" cy="-1.5" r="1.5" fill="#ffe04d" />
          <circle cx="0" cy="1.5" r="1.5" fill="#ffe04d" />
          <circle cx="0" cy="0" r="0.85" fill="#e69118" />
        </g>
        <g transform="translate(30, 39)">
          <circle cx="-1.4" cy="0" r="1.35" fill="#ffe45e" />
          <circle cx="1.4" cy="0" r="1.35" fill="#ffe45e" />
          <circle cx="0" cy="-1.3" r="1.35" fill="#ffe45e" />
          <circle cx="0" cy="1.3" r="1.35" fill="#ffe45e" />
          <circle cx="0" cy="0" r="0.8" fill="#e08814" />
        </g>
      </g>
    </g>
  );
}

// ============================================================================
// AppleTreeProp — lush apple tree with glossy red apples, fallen apple,
// and sculpted chess-piece topiary bushes (queen/bishop + pawn silhouettes)
// ============================================================================

export function AppleTreeProp({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <linearGradient id="oc-tree-trunk" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ce9e65" />
          <stop offset="55%" stopColor="#b07f4a" />
          <stop offset="100%" stopColor="#855a2f" />
        </linearGradient>

        {/* Calm woodland olive-sage canopy matching Chess.com's storybook foliage */}
        <linearGradient
          id="oc-tree-canopy-back"
          x1="0.2"
          y1="0"
          x2="0.8"
          y2="1"
        >
          <stop offset="0%" stopColor="#6a9548" />
          <stop offset="100%" stopColor="#4c7432" />
        </linearGradient>
        <linearGradient id="oc-tree-canopy-mid" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#7ca754" />
          <stop offset="65%" stopColor="#659143" />
          <stop offset="100%" stopColor="#4f7834" />
        </linearGradient>
        <linearGradient id="oc-tree-canopy-lit" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#89b55e" />
          <stop offset="70%" stopColor="#74a04d" />
          <stop offset="100%" stopColor="#5d883d" />
        </linearGradient>

        <radialGradient id="oc-tree-apple" cx="34%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#ff5f5f" />
          <stop offset="50%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991515" />
        </radialGradient>

        <linearGradient id="oc-topiary-hedge" x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#81ad58" />
          <stop offset="55%" stopColor="#699446" />
          <stop offset="100%" stopColor="#4f7834" />
        </linearGradient>
      </defs>

      {/* 1. Tall leafy Queen/Bishop hedge topiary (right of apple tree, organically scalloped) */}
      <g transform="translate(42, 12) scale(1.12)">
        <ellipse
          cx="1"
          cy="18"
          rx="16.5"
          ry="8.5"
          fill="rgba(16, 36, 16, 0.25)"
        />
        {/* Soft clipped-hedge silhouette */}
        <path
          d="M-12,13 C-16,9 -15,1 -10,-3 C-13,-9 -11,-17 -6,-21 C-9,-26 -8,-34 -3,-37 C-4,-43 4,-43 3,-37 C8,-34 9,-26 6,-21 C11,-17 13,-9 10,-3 C15,1 16,9 12,13 C7,17 -7,17 -12,13 Z"
          fill="url(#oc-topiary-hedge)"
        />
        {/* Shaded underside foliage lobes */}
        <path
          d="M3,-36 C8,-32 9,-25 6,-20 C11,-16 13,-8 10,-2 C15,2 16,9 12,13 C8,16 2,16 -2,15 C4,12 7,5 5,-2 C7,-9 6,-18 2,-23 C4,-28 4,-32 3,-36 Z"
          fill="#527b36"
          opacity="0.58"
        />
        {/* Sunlit upper leafy tufts */}
        <path
          d="M-8,-22 Q-4,-27 1,-24 M-10,-6 Q-5,-12 2,-9 M-11,6 Q-5,1 3,4"
          fill="none"
          stroke="#95c269"
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.58"
        />
      </g>

      {/* 2. Front-left Rook/Pawn hedge topiary (organically scalloped) */}
      <g transform="translate(-26, 48)">
        <ellipse
          cx="1"
          cy="15"
          rx="16"
          ry="8.5"
          fill="rgba(16, 36, 16, 0.25)"
        />
        <path
          d="M-11,11 C-15,7 -15,-1 -10,-5 C-13,-10 -12,-18 -8,-22 C-12,-27 -10,-34 -4,-34 C-2,-37 2,-37 4,-34 C10,-34 12,-27 8,-22 C12,-18 13,-10 10,-5 C15,-1 15,7 11,11 C6,15 -6,15 -11,11 Z"
          fill="url(#oc-topiary-hedge)"
        />
        <path
          d="M4,-33 C10,-32 11,-26 8,-21 C12,-17 13,-9 10,-4 C15,0 15,7 11,11 C7,14 2,14 -2,13 C4,10 6,3 5,-4 C7,-11 6,-19 2,-24 Z"
          fill="#527b36"
          opacity="0.56"
        />
        <path
          d="M-7,-28 Q-2,-32 3,-29 M-9,-12 Q-4,-17 2,-14 M-10,3 Q-4,-2 3,1"
          fill="none"
          stroke="#95c269"
          strokeWidth="2.0"
          strokeLinecap="round"
          opacity="0.56"
        />
      </g>

      {/* 3. Mid garden shrub tucked between trunk & front topiary */}
      <g transform="translate(8, 37)">
        <ellipse
          cx="1"
          cy="12"
          rx="15"
          ry="7.6"
          fill="rgba(16, 36, 16, 0.22)"
        />
        <path
          d="M-11,9 C-15,5 -15,-4 -10,-9 C-11,-16 -5,-22 1,-21 C7,-22 12,-15 11,-8 C15,-3 15,5 11,9 C6,13 -6,13 -11,9 Z"
          fill="url(#oc-topiary-hedge)"
        />
        <path
          d="M2,-20 C8,-19 12,-13 11,-7 C15,-2 15,5 11,9 C7,12 1,12 -3,11 C3,8 6,2 5,-5 C6,-12 5,-17 2,-20 Z"
          fill="#527b36"
          opacity="0.52"
        />
        <path
          d="M-7,-12 Q-2,-17 3,-14 M-9,0 Q-3,-5 3,-2"
          fill="none"
          stroke="#95c269"
          strokeWidth="1.9"
          strokeLinecap="round"
          opacity="0.54"
        />
      </g>

      {/* Apple tree ground shadow */}
      <ellipse cx="1" cy="23" rx="34" ry="16" fill="rgba(16, 36, 16, 0.26)" />

      {/* Warm tapered trunk & forked branches */}
      <path
        d="M-13,23 Q-7,18 -6,7 Q-5,-5 -7,-18 L7,-18 Q5,-4 6.5,8 Q8.5,18 15,23 Q5.5,26.5 0,24.5 Q-6.5,26.5 -13,23 Z"
        fill="url(#oc-tree-trunk)"
      />
      <path
        d="M-3,17 Q-2,5 -3.5,-6 M2.2,19 Q3,8 2,-4"
        fill="none"
        stroke="#734924"
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity="0.48"
      />
      <path
        d="M-3.5,-5 L-18,-21 M3,-9 L18,-23 M0,-13 L-1,-26"
        stroke="#9b6c3d"
        strokeWidth="4.4"
        strokeLinecap="round"
      />

      {/* Painterly 3-tier scalloped apple-tree canopy matching Chess.com's taller organic silhouette */}
      <path
        d="M-25,-9 C-38,-10 -45,-21 -38,-31 C-42,-41 -33,-52 -22,-51 C-23,-62 -12,-73 0,-72 C12,-73 23,-63 22,-51 C33,-52 42,-41 38,-30 C44,-19 35,-9 23,-10 C15,-3 6,-3 0,-7 C-7,-3 -18,-4 -25,-9 Z"
        fill="url(#oc-tree-canopy-back)"
      />
      {/* Mid scalloped leaf boughs */}
      <path
        d="M-28,-19 C-37,-23 -40,-34 -31,-41 C-34,-51 -24,-62 -14,-61 C-11,-73 5,-77 14,-67 C24,-67 32,-56 28,-46 C36,-40 37,-27 28,-22 C22,-14 10,-12 2,-16 C-8,-11 -21,-13 -28,-19 Z"
        fill="url(#oc-tree-canopy-mid)"
      />
      {/* Sunlit upper crown bough */}
      <path
        d="M-19,-40 C-25,-48 -22,-60 -12,-64 C-9,-76 7,-79 15,-69 C23,-67 27,-56 22,-47 C26,-38 18,-29 9,-31 C3,-25 -8,-26 -13,-32 C-18,-32 -22,-36 -19,-40 Z"
        fill="url(#oc-tree-canopy-lit)"
      />
      {/* Soft leafy crest highlights */}
      <path
        d="M-30,-31 Q-22,-39 -12,-36 M-14,-61 Q-2,-72 10,-65 M11,-54 Q21,-56 25,-45 M-10,-22 Q1,-28 12,-22"
        fill="none"
        stroke="#9dc96e"
        strokeWidth="2.3"
        strokeLinecap="round"
        opacity="0.48"
      />

      {/* Subtle nestled crimson red apples in foliage */}
      {[
        { ax: -23, ay: -25, r: 3.3 },
        { ax: -19, ay: -42, r: 3.1 },
        { ax: -2, ay: -31, r: 3.5 },
        { ax: 13, ay: -49, r: 3.0 },
        { ax: 18, ay: -32, r: 3.4 },
      ].map((apple, idx) => (
        <g key={idx} transform={`translate(${apple.ax}, ${apple.ay})`}>
          <ellipse
            cx="0"
            cy="0.6"
            rx={apple.r + 0.4}
            ry={apple.r * 0.85}
            fill="rgba(26, 48, 20, 0.25)"
          />
          <ellipse
            cx="0"
            cy="0"
            rx={apple.r}
            ry={apple.r * 0.9}
            fill="url(#oc-tree-apple)"
          />
          <ellipse
            cx={-apple.r * 0.3}
            cy={-apple.r * 0.28}
            rx={apple.r * 0.28}
            ry={apple.r * 0.18}
            transform={`rotate(-25 ${-apple.r * 0.3} ${-apple.r * 0.28})`}
            fill="#ffd6d6"
            opacity="0.82"
          />
        </g>
      ))}

      {/* Fallen red apple resting in the grass below the left branch */}
      <g transform="translate(-21, 13)">
        <ellipse
          cx="0.4"
          cy="2.6"
          rx="4.0"
          ry="2.0"
          fill="rgba(16, 36, 16, 0.28)"
        />
        <ellipse cx="0" cy="0" rx="3.4" ry="3.1" fill="url(#oc-tree-apple)" />
        <path
          d="M0,-2.8 Q0.8,-4.5 1.7,-4.7"
          fill="none"
          stroke="#593318"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <circle cx="-1.1" cy="-1.0" r="0.85" fill="#ffd6d6" opacity="0.82" />
      </g>

      {/* Tiny meadow wildflowers */}
      <g>
        <g transform="translate(-4, 54)">
          <circle cx="-1.3" cy="0" r="1.25" fill="#ffffff" />
          <circle cx="1.3" cy="0" r="1.25" fill="#ffffff" />
          <circle cx="0" cy="-1.2" r="1.25" fill="#ffffff" />
          <circle cx="0" cy="1.2" r="1.25" fill="#ffffff" />
          <circle cx="0" cy="0" r="0.8" fill="#ffd94a" />
        </g>
        <g transform="translate(26, 35)">
          <circle cx="-1.3" cy="0" r="1.25" fill="#ffe15c" />
          <circle cx="1.3" cy="0" r="1.25" fill="#ffe15c" />
          <circle cx="0" cy="-1.2" r="1.25" fill="#ffe15c" />
          <circle cx="0" cy="1.2" r="1.25" fill="#ffe15c" />
          <circle cx="0" cy="0" r="0.75" fill="#e08814" />
        </g>
        <g transform="translate(26, -6)">
          <circle cx="-1.2" cy="0" r="1.15" fill="#ffe15c" />
          <circle cx="1.2" cy="0" r="1.15" fill="#ffe15c" />
          <circle cx="0" cy="-1.1" r="1.15" fill="#ffe15c" />
          <circle cx="0" cy="1.1" r="1.15" fill="#ffe15c" />
          <circle cx="0" cy="0" r="0.7" fill="#e08814" />
        </g>
      </g>
    </g>
  );
}

function CloudBank({
  x,
  y,
  scaleX = 1,
  scaleY = 1,
  flip = false,
  opacity = 0.96,
}: {
  x: number;
  y: number;
  scaleX?: number;
  scaleY?: number;
  flip?: boolean;
  opacity?: number;
}) {
  return (
    <g
      transform={`translate(${x}, ${y}) scale(${flip ? -scaleX : scaleX}, ${scaleY})`}
      opacity={opacity}
    >
      <path
        d="M-112,32 Q-122,4 -90,-18 Q-84,-58 -40,-64 Q-10,-94 42,-68 Q84,-74 102,-32 Q128,-12 112,26 Q92,54 44,50 Q0,66 -54,52 Q-94,54 -112,32 Z"
        fill="#bddae6"
        opacity="0.34"
      />
      <path
        d="M-104,24 Q-114,-6 -82,-24 Q-78,-62 -34,-66 Q-6,-94 42,-68 Q82,-72 94,-30 Q118,-10 100,24 Q82,48 36,46 Q-2,60 -50,48 Q-88,48 -104,24 Z"
        fill="#cfe6ef"
      />
      <path
        d="M-93,16 Q-102,-10 -72,-25 Q-68,-56 -28,-59 Q-2,-82 40,-58 Q74,-60 82,-24 Q102,-8 86,17 Q68,38 30,36 Q-4,48 -44,38 Q-76,38 -93,16 Z"
        fill="#f6faf2"
      />
      <path
        d="M-58,-28 Q-44,-52 -16,-48 M-4,-62 Q22,-70 42,-50 M52,-46 Q74,-44 80,-20"
        fill="none"
        stroke="#ffffff"
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path
        d="M-64,-8 Q-38,-30 -4,-20 M14,-38 Q46,-44 64,-18 M-70,12 Q-36,26 6,16 M22,14 Q52,20 72,2"
        fill="none"
        stroke="#cfe6ef"
        strokeWidth="5.2"
        strokeLinecap="round"
        opacity="0.9"
      />
    </g>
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
      style={{ width: SVG_WIDTH, height: CANVAS_HEIGHT }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="oc-clouds-horizon-mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#eff8fa" stopOpacity="0.88" />
          <stop offset="22%" stopColor="#e2f2f7" stopOpacity="0.62" />
          <stop offset="56%" stopColor="#d6ecf4" stopOpacity="0.28" />
          <stop offset="84%" stopColor="#cbe7f0" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#cbe7f0" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="oc-clouds-side-mist-l" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#e6f4f8" stopOpacity="0.72" />
          <stop offset="65%" stopColor="#dff0f5" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#dff0f5" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="oc-clouds-side-mist-r" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor="#e6f4f8" stopOpacity="0.72" />
          <stop offset="65%" stopColor="#dff0f5" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#dff0f5" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect
        x={-halfW}
        y={0}
        width={SVG_WIDTH}
        height={780}
        fill="url(#oc-clouds-horizon-mist)"
      />
      <rect
        x={-halfW}
        y={0}
        width={280}
        height={740}
        fill="url(#oc-clouds-side-mist-l)"
      />
      <rect
        x={halfW - 280}
        y={0}
        width={280}
        height={740}
        fill="url(#oc-clouds-side-mist-r)"
      />

      <CloudBank x={-148} y={136} scaleX={1.24} scaleY={1.08} opacity={0.97} />
      <CloudBank
        x={152}
        y={142}
        scaleX={1.24}
        scaleY={1.06}
        flip
        opacity={0.97}
      />
      <CloudBank x={-6} y={64} scaleX={1.12} scaleY={0.88} opacity={0.92} />

      <CloudBank x={-180} y={292} scaleX={1.22} scaleY={1.12} opacity={0.96} />
      <CloudBank
        x={-162}
        y={440}
        scaleX={1.08}
        scaleY={0.96}
        flip
        opacity={0.94}
      />
      <CloudBank x={-190} y={584} scaleX={1.14} scaleY={1.0} opacity={0.95} />
      <CloudBank
        x={-155}
        y={700}
        scaleX={0.88}
        scaleY={0.78}
        flip
        opacity={0.88}
      />

      <CloudBank
        x={182}
        y={274}
        scaleX={1.2}
        scaleY={1.1}
        flip
        opacity={0.96}
      />
      <CloudBank x={188} y={414} scaleX={1.12} scaleY={0.98} opacity={0.94} />
      <CloudBank
        x={165}
        y={550}
        scaleX={1.12}
        scaleY={1.0}
        flip
        opacity={0.94}
      />
      <CloudBank x={176} y={676} scaleX={0.84} scaleY={0.74} opacity={0.84} />
    </svg>
  );
}
