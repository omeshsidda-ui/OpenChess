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
  skyScrim: string;
  border: string;
  scrimTop: string;
  scrimBottom: string;
}

const TIER_GROUND_DARK: Record<PuzzleTier['id'], GroundPalette> = {
  wood: {
    light: '#3a5735',
    dark: '#324c2e',
    solidBottom: '#324c2e',
    skyTop: '#9cb0c3',
    skyScrim: '#94aec4',
    border: '#233820',
    scrimTop: 'rgba(50, 76, 46, 0.88)',
    scrimBottom: '#2b3626',
  },
  stone: {
    light: '#b4b5b0',
    dark: '#a2a19d',
    solidBottom: '#a2a19d',
    skyTop: '#9cb0c3',
    skyScrim: '#94aec4',
    border: '#767874',
    scrimTop: 'rgba(42, 46, 48, 0.84)',
    scrimBottom: '#2b3033',
  },
  bronze: {
    light: '#7d4d2c',
    dark: '#6d4124',
    solidBottom: '#6d4124',
    skyTop: '#9cb0c3',
    skyScrim: '#94aec4',
    border: '#502d16',
    scrimTop: 'rgba(42, 24, 14, 0.86)',
    scrimBottom: '#291a10',
  },
  silver: {
    light: '#6c7986',
    dark: '#5e6b78',
    solidBottom: '#5e6b78',
    skyTop: '#9cb4c8',
    skyScrim: '#94aec4',
    border: '#44505c',
    scrimTop: 'rgba(28, 34, 40, 0.86)',
    scrimBottom: '#21282e',
  },
  crystal: {
    light: '#246885',
    dark: '#1d5872',
    solidBottom: '#1d5872',
    skyTop: '#8db9d2',
    skyScrim: '#8ab4ce',
    border: '#123e52',
    scrimTop: 'rgba(14, 38, 50, 0.86)',
    scrimBottom: '#102836',
  },
  elite: {
    light: '#4f3484',
    dark: '#422972',
    solidBottom: '#422972',
    skyTop: '#a6a4c8',
    skyScrim: '#9fa2c4',
    border: '#2d1a52',
    scrimTop: 'rgba(24, 14, 44, 0.86)',
    scrimBottom: '#1c1232',
  },
  champion: {
    light: '#85561c',
    dark: '#744915',
    solidBottom: '#744915',
    skyTop: '#b8b4a4',
    skyScrim: '#a6b2bc',
    border: '#54330b',
    scrimTop: 'rgba(44, 28, 10, 0.86)',
    scrimBottom: '#2c1d0c',
  },
  legend: {
    light: '#7d2439',
    dark: '#6b1c2f',
    solidBottom: '#6b1c2f',
    skyTop: '#b4a2ae',
    skyScrim: '#a4a4b4',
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
    skyTop: '#b4d0e4',
    skyScrim: '#82a9c6',
    border: '#2c5326',
    scrimTop: 'rgba(46, 84, 40, 0.78)',
    scrimBottom: 'rgba(34, 62, 30, 0.94)',
  },
  stone: {
    light: '#b9bbb6',
    dark: '#a8a9a4',
    solidBottom: '#a8a9a4',
    skyTop: '#b4d0e4',
    skyScrim: '#aecce2',
    border: '#7d807b',
    scrimTop: 'rgba(54, 60, 64, 0.72)',
    scrimBottom: 'rgba(42, 48, 52, 0.9)',
  },
  bronze: {
    light: '#925c36',
    dark: '#804e2b',
    solidBottom: '#804e2b',
    skyTop: '#b4d0e4',
    skyScrim: '#aecce2',
    border: '#5f381d',
    scrimTop: 'rgba(48, 28, 16, 0.76)',
    scrimBottom: 'rgba(42, 24, 14, 0.9)',
  },
  silver: {
    light: '#7a8896',
    dark: '#6c7a88',
    solidBottom: '#6c7a88',
    skyTop: '#b6d2e6',
    skyScrim: '#aecce2',
    border: '#4d5966',
    scrimTop: 'rgba(34, 42, 50, 0.74)',
    scrimBottom: 'rgba(28, 36, 44, 0.9)',
  },
  crystal: {
    light: '#2f7b9b',
    dark: '#266c8a',
    solidBottom: '#266c8a',
    skyTop: '#a6d4ea',
    skyScrim: '#a2cfe6',
    border: '#194f66',
    scrimTop: 'rgba(16, 44, 58, 0.76)',
    scrimBottom: 'rgba(12, 36, 48, 0.9)',
  },
  elite: {
    light: '#61439d',
    dark: '#53378b',
    solidBottom: '#53378b',
    skyTop: '#c2c0e6',
    skyScrim: '#babae0',
    border: '#3b2469',
    scrimTop: 'rgba(30, 18, 54, 0.76)',
    scrimBottom: 'rgba(24, 14, 44, 0.9)',
  },
  champion: {
    light: '#9c6824',
    dark: '#8a591c',
    solidBottom: '#8a591c',
    skyTop: '#ccd6dc',
    skyScrim: '#b8ccda',
    border: '#654010',
    scrimTop: 'rgba(50, 32, 10, 0.76)',
    scrimBottom: 'rgba(42, 26, 8, 0.9)',
  },
  legend: {
    light: '#942e47',
    dark: '#81243b',
    solidBottom: '#81243b',
    skyTop: '#ccb8c6',
    skyScrim: '#b8bcc8',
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

        {/* Dreamy cerulean sky wash over the upper next-tier preview zone (matching Chess.com's misty blue horizon) */}
        <linearGradient id="oc-ground-mist-wash" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={isLight ? '#8ec0de' : '#7baed0'}
            stopOpacity={isLight ? 0.86 : 0.84}
          />
          <stop
            offset="48%"
            stopColor={isLight ? '#a6cee6' : '#94b8d0'}
            stopOpacity={isLight ? 0.76 : 0.74}
          />
          <stop
            offset="82%"
            stopColor={isLight ? '#c2dce9' : '#a8c2d2'}
            stopOpacity={isLight ? 0.34 : 0.32}
          />
          <stop
            offset="100%"
            stopColor={isLight ? '#d0e2ea' : '#b2c4ce'}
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
// LilyPondProp — handcrafted kidney/crescent woodland lagoon curving around
// the frog's chiseled white stone, layered storybook cerulean water pools,
// dense multi-blade meadow sedge & broad shoreline leaves, multi-petal coral
// lotus rosettes, outline-free olive-lime lily pads & 3/4 left-facing frog
// ============================================================================

export function LilyPondProp({
  x = 0,
  y = 0,
  reactionTick = 0,
}: {
  x?: number;
  y?: number;
  reactionTick?: number;
}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <linearGradient
          id="oc-pond-water"
          x1="0.15"
          y1="0.05"
          x2="0.85"
          y2="0.95"
        >
          <stop offset="0%" stopColor="#469fe3" />
          <stop offset="52%" stopColor="#358bd4" />
          <stop offset="100%" stopColor="#2977be" />
        </linearGradient>

        <linearGradient
          id="oc-pond-pad"
          x1="0.12"
          y1="0.08"
          x2="0.88"
          y2="0.92"
        >
          <stop offset="0%" stopColor="#85b95b" />
          <stop offset="58%" stopColor="#6c9e47" />
          <stop offset="100%" stopColor="#588738" />
        </linearGradient>

        <radialGradient id="oc-pond-frog" cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#94c868" />
          <stop offset="58%" stopColor="#75aa4d" />
          <stop offset="100%" stopColor="#578836" />
        </radialGradient>
      </defs>

      {/* Soft ambient meadow shadow around kidney lagoon */}
      <path
        d="M-46,4 C-50,-22 -22,-42 4,-38 C22,-36 22,-18 28,-8 C34,2 52,8 50,23 C48,40 24,48 -2,45 C-28,42 -44,27 -46,4 Z"
        fill="rgba(14, 34, 14, 0.22)"
        transform="translate(1, 5)"
      />

      {/* Back-shore dense overlapping meadow grass clumps & broad fan shoots */}
      <g>
        <path d="M-36,-22 Q-42,-36 -33,-40 Q-29,-31 -29,-22 Z" fill="#52823a" />
        <path d="M-30,-25 Q-33,-42 -24,-44 Q-21,-33 -22,-25 Z" fill="#689949" />
        <path d="M-22,-28 Q-22,-46 -13,-47 Q-12,-35 -14,-28 Z" fill="#58893f" />
        <path d="M-14,-31 Q-12,-48 -4,-47 Q-4,-36 -7,-30 Z" fill="#70a250" />
        <path d="M-6,-32 Q-2,-47 6,-44 Q4,-35 -1,-31 Z" fill="#5c8e42" />
        {/* Broad lush fan leaves at top-right inlet */}
        <path d="M2,-32 Q8,-49 16,-48 Q16,-37 8,-30 Z" fill="#6fa34f" />
        <path d="M8,-30 Q18,-48 25,-43 Q21,-33 13,-28 Z" fill="#82b65d" />
        <path d="M12,-27 Q24,-37 26,-29 Q19,-24 12,-24 Z" fill="#639445" />
      </g>

      {/* Hand-painted kidney/crescent lagoon water silhouette */}
      <path
        d="M-45,4 C-48,-20 -22,-39 3,-36 C20,-34 17,-16 24,-5 C31,6 50,10 49,24 C48,39 23,46 -2,43 C-28,40 -43,26 -45,4 Z"
        fill="url(#oc-pond-water)"
      />

      {/* Soft layered storybook cerulean water pools & shore contour ribbons */}
      <path
        d="M-39,3 C-41,-15 -20,-31 1,-29 C14,-28 13,-12 20,-1 C27,10 42,13 41,24 C40,35 20,40 -1,38 C-23,35 -37,22 -39,3 Z"
        fill="#4ea6e8"
        opacity="0.34"
      />
      <path
        d="M-28,0 C-29,-12 -14,-23 0,-21 C10,-20 11,-8 18,3 C24,13 33,17 31,24 C29,31 14,34 -3,31 C-19,28 -27,16 -28,0 Z"
        fill="#2b7bc4"
        opacity="0.38"
      />
      {/* Gentle curved shoreline water ripples with soft shimmer animation */}
      <path
        className="puzzle-pond-shimmer"
        d="M-33,-12 Q-22,-25 -5,-26 M-34,12 Q-25,28 -6,32 M12,-14 Q15,-3 26,4"
        fill="none"
        stroke="#70bff4"
        strokeWidth="2.0"
        strokeLinecap="round"
        opacity="0.4"
      />

      {/* Interactive tap reaction: concentric water ripples radiating across the pond */}
      {reactionTick > 0 && (
        <g key={`pond-ripples-${reactionTick}`} aria-hidden="true">
          <ellipse
            className="puzzle-scenery-pond-ring"
            cx="2"
            cy="10"
            rx="16"
            ry="11"
            fill="none"
            stroke="#c6ecff"
            strokeWidth="2.4"
          />
          <ellipse
            className="puzzle-scenery-pond-ring ring-b"
            cx="2"
            cy="10"
            rx="12"
            ry="8"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.9"
          />
        </g>
      )}

      {/* Large V-notched lily pad (lower-right lagoon basin — subtle water sway) */}
      <g transform="translate(17, 19) rotate(-8)">
        <g className="puzzle-lily-sway">
          <ellipse
            cx="0.6"
            cy="2.8"
            rx="18.2"
            ry="13.4"
            fill="rgba(16, 62, 112, 0.28)"
          />
          <path
            d="M 0,0 L 16.4,-4.4 A 18 13.2 0 1 0 16.2,4.4 Z"
            fill="url(#oc-pond-pad)"
          />
          <path
            d="M 0,0 L 14.8,-3.8 A 16.2 11.8 0 1 0 14.6,3.8 Z"
            fill="none"
            stroke="#98cb6e"
            strokeWidth="1.2"
            opacity="0.52"
          />
          <path
            d="M0,0 L-13.2,-2.2 M0,0 L-8.6,8.4 M0,0 L-7.4,-8.2 M0,0 L4.6,9.8 M0,0 L6.0,-9.2"
            stroke="#558436"
            strokeWidth="1.0"
            strokeLinecap="round"
            opacity="0.52"
          />
        </g>
      </g>

      {/* Medium V-notched lily pad (center-left) */}
      <g transform="translate(-14, 3) rotate(18)">
        <ellipse
          cx="0.4"
          cy="2.2"
          rx="11.6"
          ry="9.0"
          fill="rgba(16, 62, 112, 0.25)"
        />
        <path
          d="M 0,0 L 9.8,-4.2 A 11.4 8.8 0 1 0 10.6,2.2 Z"
          fill="url(#oc-pond-pad)"
        />
        <path
          d="M0,0 L-8.2,-1.6 M0,0 L-5.2,5.6 M0,0 L-4.0,-5.8 M0,0 L3.4,6.4"
          stroke="#558436"
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity="0.52"
        />
      </g>

      {/* Small V-notched lily pad (lower-left) */}
      <g transform="translate(-17, 25) rotate(-18)">
        <ellipse
          cx="0.4"
          cy="1.8"
          rx="8.8"
          ry="6.6"
          fill="rgba(16, 62, 112, 0.24)"
        />
        <path
          d="M 0,0 L 7.8,-2.8 A 8.6 6.4 0 1 0 8.0,2.0 Z"
          fill="url(#oc-pond-pad)"
        />
        <path
          d="M0,0 L-5.6,-1.2 M0,0 L-3.2,4.0 M0,0 L-2.6,-3.8"
          stroke="#558436"
          strokeWidth="0.8"
          strokeLinecap="round"
          opacity="0.5"
        />
      </g>

      {/* Compact handcrafted multi-petal coral-rose lotus rosette 1 (upper center) */}
      <g transform="translate(-7, -21)">
        <ellipse
          cx="0"
          cy="3.2"
          rx="10.8"
          ry="5.4"
          fill="rgba(16, 62, 112, 0.28)"
        />
        {/* Snug layered coral-rose petals */}
        <ellipse cx="0" cy="0.8" rx="9.6" ry="5.8" fill="#c93954" />
        <path
          d="M-8.8,0.4 C-10.2,-3.2 -5.8,-5.8 -2.2,-4.4 C-0.8,-1.8 -2.4,2.4 -8.8,0.4 Z"
          fill="#dc4763"
        />
        <path
          d="M8.8,0.4 C10.2,-3.2 5.8,-5.8 2.2,-4.4 C0.8,-1.8 2.4,2.4 8.8,0.4 Z"
          fill="#dc4763"
        />
        <path
          d="M-6.4,2.4 C-7.2,5.6 -1.4,6.4 0,4.2 C1.4,6.4 7.2,5.6 6.4,2.4 C3.4,1.2 -3.4,1.2 -6.4,2.4 Z"
          fill="#d23f5a"
        />
        <path
          d="M-6.2,-0.6 C-6.8,-4.8 -2.6,-6.8 0,-4.8 C2.6,-6.8 6.8,-4.8 6.2,-0.6 C3.0,1.4 -3.0,1.4 -6.2,-0.6 Z"
          fill="#ec5d77"
        />
        <path
          d="M-3.8,-0.4 C-4.0,-4.2 -1.2,-5.8 0,-5.8 C1.2,-5.8 4.0,-4.2 3.8,-0.4 C1.8,1.2 -1.8,1.2 -3.8,-0.4 Z"
          fill="#f78398"
        />
        <ellipse cx="0" cy="-1.2" rx="2.0" ry="1.4" fill="#fba5b4" />
      </g>

      {/* Smaller compact rose lotus blossom 2 (upper-left) */}
      <g transform="translate(-25, -10)">
        <ellipse
          cx="0"
          cy="2.4"
          rx="6.4"
          ry="3.4"
          fill="rgba(16, 62, 112, 0.25)"
        />
        <ellipse cx="0" cy="0.6" rx="5.8" ry="3.6" fill="#cc3a55" />
        <path
          d="M-4.6,-0.2 C-5.0,-3.2 -1.6,-4.4 0,-3.2 C1.6,-4.4 5.0,-3.2 4.6,-0.2 C2.2,1.2 -2.2,1.2 -4.6,-0.2 Z"
          fill="#ea5b75"
        />
        <ellipse cx="0" cy="-0.8" rx="2.2" ry="1.5" fill="#f88da0" />
      </g>

      {/* Dense overlapping hand-painted meadow sedge & broad grass tufts hugging front-left & bottom shore */}
      <g>
        {/* Left curving sedge bank */}
        <path d="M-43,-8 Q-58,-18 -60,-28 Q-49,-20 -41,-8 Z" fill="#5b8c40" />
        <path d="M-45,4 Q-57,-7 -55,-18 Q-45,-9 -40,4 Z" fill="#6a9b4b" />
        <path d="M-44,16 Q-56,4 -53,-6 Q-43,4 -39,16 Z" fill="#52823a" />
        <path d="M-39,26 Q-54,15 -51,5 Q-40,14 -34,25 Z" fill="#649546" />
        <path d="M-33,33 Q-48,24 -46,15 Q-35,23 -28,32 Z" fill="#72a351" />
        <path d="M-25,38 Q-36,30 -35,21 Q-25,28 -20,38 Z" fill="#56873d" />
        <path d="M-16,42 Q-26,34 -24,25 Q-15,32 -11,42 Z" fill="#689949" />
        {/* Broad fanning water-plant leaves at lower-center shore */}
        <path d="M-4,44 Q-16,45 -18,52 Q-8,54 0,46 Z" fill="#6ea04e" />
        <path d="M1,46 Q-4,31 4,29 Q11,35 5,47 Z" fill="#7fb25b" />
        <path d="M4,46 Q15,49 16,56 Q6,56 0,48 Z" fill="#649646" />
        {/* Reeds hugging right water edge */}
        <path d="M40,26 Q38,14 43,10 Q46,18 44,28 Z" fill="#56873d" />
        <path d="M45,28 Q48,14 54,11 Q53,21 49,30 Z" fill="#679949" />
        <path d="M48,31 Q56,19 60,18 Q56,28 51,34 Z" fill="#4f7e38" />
      </g>

      {/* Softly chiseled off-white boulders along bottom-right & middle-right shore */}
      <g>
        {/* Bottom-right flat-topped chiseled shore boulder nestled in grass */}
        <ellipse
          cx="38"
          cy="40"
          rx="13.5"
          ry="8.0"
          fill="rgba(16, 36, 16, 0.28)"
        />
        <path d="M27,36 L32,28 L44,27 L49,35 L45,42 L32,43 Z" fill="#babdb9" />
        <polygon points="32,28 44,27 42,33 31,34" fill="#dfe2de" />
        <polygon points="44,27 49,35 45,42 42,33" fill="#a8aba7" />
        <path d="M24,41 Q26,33 30,36 Q33,31 35,41 Z" fill="#5d8e42" />
        <path
          d="M43,43 Q48,34 52,37 Q54,32 56,42 Q50,46 43,43 Z"
          fill="#6a9b4b"
        />

        {/* Smooth rounded pebble tucked beside the frog stone */}
        <ellipse
          cx="47"
          cy="1"
          rx="7.6"
          ry="5.4"
          fill="rgba(16, 36, 16, 0.24)"
        />
        <path
          d="M40,-1 C40,-5 44,-8 49,-7 C53,-6 54,-2 53,1 C51,4 45,5 41,2 C40,1 40,0 40,-1 Z"
          fill="#c4c7c4"
        />
        <ellipse cx="46" cy="-3.6" rx="4.2" ry="2.2" fill="#e5e7e4" />
      </g>

      {/* Chiseled warm off-white stone block + 3/4 left-facing cute frog */}
      <g transform="translate(36, -15)">
        {/* Ground cast shadow */}
        <polygon points="-17,9 0,-5 17,9 0,23" fill="rgba(14, 34, 16, 0.28)" />
        {/* Smoothly chiseled matte off-white stone faces (zero harsh lines) */}
        <polygon points="-14.5,2.4 0,14.6 0,20.4 -14.5,8.2" fill="#cfd3d0" />
        <polygon points="14.5,2.4 0,14.6 0,20.4 14.5,8.2" fill="#eceee9" />
        <polygon points="-14.5,2.4 0,-9.8 14.5,2.4 0,14.6" fill="#f5f6f2" />
        <polygon
          points="-11,2.2 0,-7.0 11,2.2 0,11.4"
          fill="#ffffff"
          opacity="0.55"
        />

        {/* Frog contact shadow on white stone */}
        <ellipse
          cx="-0.5"
          cy="1.5"
          rx="10.2"
          ry="4.8"
          fill="rgba(82, 92, 86, 0.22)"
        />

        {/* 3/4 LEFT-FACING plump cute frog gazing over the pond (matching Chess.com!) */}
        <g
          key={reactionTick > 0 ? `frog-hop-${reactionTick}` : 'frog-idle'}
          className={reactionTick > 0 ? 'puzzle-scenery-frog-hop' : undefined}
        >
          {/* Far orange webbed front foot gripping left edge of stone */}
          <path
            d="M-7.4,-0.8 L-10.2,2.4 M-10.2,2.4 L-12.4,2.0 M-10.2,2.4 L-11.4,4.2 M-10.2,2.4 L-8.6,3.8"
            stroke="#e89444"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Near folded hind leg on right side */}
          <path
            d="M5.2,-2.2 C10.4,-4.4 12.6,0.4 8.6,3.6 C5.8,5.6 2.8,4.6 2.6,2.2 Z"
            fill="#679b42"
          />
          {/* Plump arched green frog body */}
          <path
            d="M-9.6,-3.8 C-10.0,-8.8 -5.0,-12.0 1.4,-11.4 C7.6,-10.8 11.4,-6.4 10.6,-1.6 C9.8,2.2 4.6,3.6 -1.6,2.8 C-6.8,2.2 -9.4,0.2 -9.6,-3.8 Z"
            fill="url(#oc-pond-frog)"
          />
          {/* Soft pale-lime underside chin & belly */}
          <path
            d="M-8.8,-2.2 C-6.4,0.6 -0.8,1.8 4.4,0.6 C2.6,3.2 -5.4,3.4 -8.8,-2.2 Z"
            fill="#c4e696"
          />
          {/* Near front arm & cute splayed orange webbed toes gripping front of stone */}
          <path
            d="M-1.2,-2.4 L-3.4,3.8"
            stroke="#72a74b"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M-3.4,3.8 L-6.2,4.4 M-3.4,3.8 L-4.8,6.6 M-3.4,3.8 L-1.6,5.8"
            stroke="#ef9d4c"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          {/* Hind orange webbed foot peeking out on right */}
          <path
            d="M7.6,3.0 L5.8,4.8 M7.6,3.0 L8.8,5.2 M7.6,3.0 L10.2,3.6"
            stroke="#e58f3d"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Two expressive glossy frog eyes perched atop left-facing snout */}
          <circle cx="-7.2" cy="-8.6" r="3.0" fill="#82b858" />
          <circle cx="-7.5" cy="-8.8" r="1.95" fill="#1b2418" />
          <circle cx="-8.1" cy="-9.4" r="0.65" fill="#ffffff" />
          <circle cx="-3.0" cy="-9.2" r="3.2" fill="#8cc260" />
          <circle cx="-3.3" cy="-9.4" r="2.05" fill="#1b2418" />
          <circle cx="-3.9" cy="-10.0" r="0.7" fill="#ffffff" />
        </g>
      </g>

      {/* Tiny bank wildflowers */}
      <g>
        <g transform="translate(8, -48)">
          <circle cx="-1.5" cy="0" r="1.4" fill="#ffffff" />
          <circle cx="1.5" cy="0" r="1.4" fill="#ffffff" />
          <circle cx="0" cy="-1.4" r="1.4" fill="#ffffff" />
          <circle cx="0" cy="1.4" r="1.4" fill="#ffffff" />
          <circle cx="0" cy="0" r="0.9" fill="#f5c942" />
        </g>
        <g transform="translate(27, -45)">
          <circle cx="-1.6" cy="0" r="1.5" fill="#f7da54" />
          <circle cx="1.6" cy="0" r="1.5" fill="#f7da54" />
          <circle cx="0" cy="-1.5" r="1.5" fill="#f7da54" />
          <circle cx="0" cy="1.5" r="1.5" fill="#f7da54" />
          <circle cx="0" cy="0" r="0.85" fill="#de8b18" />
        </g>
        <g transform="translate(26, 47)">
          <circle cx="-1.4" cy="0" r="1.35" fill="#f7da54" />
          <circle cx="1.4" cy="0" r="1.35" fill="#f7da54" />
          <circle cx="0" cy="-1.3" r="1.35" fill="#f7da54" />
          <circle cx="0" cy="1.3" r="1.35" fill="#f7da54" />
          <circle cx="0" cy="0" r="0.8" fill="#d98414" />
        </g>
        <g transform="translate(36, 54)">
          <circle cx="-1.2" cy="0" r="1.1" fill="#ec8fa6" />
          <circle cx="1.2" cy="0" r="1.1" fill="#ec8fa6" />
          <circle cx="0" cy="-1.1" r="1.1" fill="#ec8fa6" />
          <circle cx="0" cy="1.1" r="1.1" fill="#ec8fa6" />
          <circle cx="0" cy="0" r="0.65" fill="#fbe07c" />
        </g>
      </g>
    </g>
  );
}

// ============================================================================
// AppleTreeProp — tall stately 5-tier billowing apple tree with crimson apples
// tucked beneath overhanging leaf boughs, fluted trunk with grass tufts, and
// 3 finely scalloped boxwood-hedge chess topiaries (Rook, Pawn/Shrub, Bishop)
// ============================================================================

export function AppleTreeProp({
  x = 0,
  y = 0,
  reactionTick = 0,
}: {
  x?: number;
  y?: number;
  reactionTick?: number;
}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        <linearGradient id="oc-tree-trunk" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#cfa06a" />
          <stop offset="56%" stopColor="#b2824e" />
          <stop offset="100%" stopColor="#8d6136" />
        </linearGradient>

        <linearGradient
          id="oc-tree-canopy-dark"
          x1="0.2"
          y1="0"
          x2="0.8"
          y2="1"
        >
          <stop offset="0%" stopColor="#669346" />
          <stop offset="100%" stopColor="#4f7934" />
        </linearGradient>
        <linearGradient id="oc-tree-canopy-mid" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#7aa854" />
          <stop offset="100%" stopColor="#618d40" />
        </linearGradient>
        <linearGradient id="oc-tree-canopy-lit" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#89b75f" />
          <stop offset="100%" stopColor="#729f4c" />
        </linearGradient>

        <radialGradient id="oc-tree-apple" cx="34%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#f8554f" />
          <stop offset="56%" stopColor="#d92929" />
          <stop offset="100%" stopColor="#9e1919" />
        </radialGradient>

        <linearGradient id="oc-topiary-hedge" x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#84b35c" />
          <stop offset="55%" stopColor="#6d9b49" />
          <stop offset="100%" stopColor="#568238" />
        </linearGradient>
      </defs>

      {/* 1. Right Topiary: Tall sculpted leafy Bishop / Queen boxwood hedge */}
      <g transform="translate(46, 12) scale(1.06)">
        <ellipse
          cx="1"
          cy="24"
          rx="18"
          ry="9.2"
          fill="rgba(16, 36, 16, 0.25)"
        />
        {/* Lush scalloped flaring hedge base */}
        <path
          d="M-15,17 C-19,14 -19,7 -14,4 C-18,-1 -15,-7 -10,-9 C-13,-15 -11,-23 -7,-27 C-12,-33 -10,-43 -4,-46 C-5,-52 5,-52 4,-46 C10,-43 12,-33 7,-27 C11,-23 13,-15 10,-9 C15,-7 18,-1 14,4 C19,7 19,14 15,17 C13,22 6,23 0,21 C-6,23 -13,22 -15,17 Z"
          fill="url(#oc-topiary-hedge)"
        />
        {/* Shaded lower/right scalloped leaf depth */}
        <path
          d="M4,-45 C10,-41 11,-32 7,-26 C11,-22 13,-14 10,-8 C15,-6 18,0 14,5 C19,8 19,14 15,17 C12,22 5,23 -1,21 C6,18 9,11 7,3 C10,-4 8,-14 4,-22 C6,-29 6,-39 4,-45 Z"
          fill="#558037"
          opacity="0.5"
        />
        {/* Soft sculpted boxwood foliage ridges & underside creases */}
        <path
          d="M-9,-30 C-5,-26 4,-26 8,-30 M-11,-12 C-5,-7 5,-7 11,-12 M-15,6 C-7,12 7,12 15,6"
          fill="none"
          stroke="#558037"
          strokeWidth="1.9"
          strokeLinecap="round"
          opacity="0.5"
        />
        <path
          d="M-8,-39 Q-2,-44 4,-40 M-9,-21 Q-2,-25 5,-21 M-12,-2 Q-3,-7 6,-2 M-13,12 Q-4,8 5,12"
          fill="none"
          stroke="#8ebf64"
          strokeWidth="2.3"
          strokeLinecap="round"
          opacity="0.5"
        />
      </g>

      {/* Apple tree ground shadow */}
      <ellipse cx="-2" cy="24" rx="30" ry="15" fill="rgba(16, 36, 16, 0.26)" />

      {/* Tall fluted warm-tan tree trunk with forked branches & root grass tufts */}
      <path
        d="M-9,22 Q-7,8 -7,-16 L7,-16 Q7,8 9,22 Q3,25 -2,23 Q-6,25 -9,22 Z"
        fill="url(#oc-tree-trunk)"
      />
      <path
        d="M-5,0 Q-14,-8 -19,-18 M5,-4 Q14,-11 16,-24"
        fill="none"
        stroke="#b58550"
        strokeWidth="4.0"
        strokeLinecap="round"
      />
      <path
        d="M-3.2,18 Q-3.4,4 -3.2,-12 M1.6,20 Q2.0,6 1.8,-10 M5.2,17 Q5.4,6 5.2,-8"
        fill="none"
        stroke="#7f542c"
        strokeWidth="1.05"
        strokeLinecap="round"
        opacity="0.52"
      />
      <path
        d="M-14,23 Q-15,13 -9,18 Q-7,10 -3,21 Q0,13 3,23 Q7,15 11,22 Q14,16 15,24 Z"
        fill="#5b8b40"
      />

      {/* Apple peeking beneath lowest left branch + fallen apple with green leaf */}
      <g transform="translate(-17, -4)">
        <ellipse cx="0" cy="0" rx="3.8" ry="3.4" fill="url(#oc-tree-apple)" />
        <circle cx="-1.1" cy="-0.8" r="0.85" fill="#ffc4c4" opacity="0.7" />
      </g>
      <g transform="translate(-20, 11)">
        <ellipse
          cx="0.4"
          cy="3.0"
          rx="4.2"
          ry="2.0"
          fill="rgba(16, 36, 16, 0.28)"
        />
        <ellipse cx="0" cy="0" rx="3.9" ry="3.6" fill="url(#oc-tree-apple)" />
        <path
          d="M0,-3.2 Q0.8,-5.0 1.8,-5.2"
          fill="none"
          stroke="#593318"
          strokeWidth="0.95"
          strokeLinecap="round"
        />
        <path
          d="M1.2,-4.4 Q4.2,-6.0 4.4,-3.2 Q2.4,-2.4 1.2,-4.4 Z"
          fill="#7cb152"
        />
        <circle cx="-1.2" cy="-1.0" r="0.9" fill="#ffd2d2" opacity="0.78" />
      </g>

      {/* Stately 4-tier billowing scalloped apple-tree canopy with clearly visible half-tucked crimson apples */}
      <g
        key={reactionTick > 0 ? `tree-shake-${reactionTick}` : 'tree-idle'}
        className={reactionTick > 0 ? 'puzzle-scenery-tree-shake' : undefined}
      >
        {/* Tier 1 (wide lower bough) */}
        <path
          d="M-26,-11 C-39,-12 -43,-22 -35,-29 C-40,-36 -31,-45 -20,-44 L22,-44 C33,-45 40,-35 34,-27 C40,-19 35,-10 23,-11 C17,-5 7,-5 1,-9 C-7,-5 -19,-6 -26,-11 Z"
          fill="url(#oc-tree-canopy-dark)"
        />
        {/* Tucked lower-left & lower-center apples clearly peeking beneath Tier 2's scalloped hem */}
        <ellipse
          cx="-24"
          cy="-19"
          rx="4.2"
          ry="3.6"
          fill="url(#oc-tree-apple)"
        />
        <ellipse
          cx="-5"
          cy="-21"
          rx="4.6"
          ry="3.8"
          fill="url(#oc-tree-apple)"
        />

        {/* Tier 2 (lush wide mid-lower bough) */}
        <path
          d="M-31,-24 C-41,-27 -42,-37 -32,-43 C-37,-51 -27,-60 -16,-58 L18,-58 C30,-60 39,-50 33,-41 C41,-35 38,-25 28,-23 C22,-19 14,-21 9,-25 C2,-20 -7,-21 -13,-25 C-19,-21 -26,-22 -31,-24 Z"
          fill="url(#oc-tree-canopy-mid)"
        />
        {/* Tucked mid-right & mid-left apples clearly peeking beneath Tier 3's scalloped hem */}
        <ellipse
          cx="19"
          cy="-35"
          rx="4.4"
          ry="3.7"
          fill="url(#oc-tree-apple)"
        />
        <ellipse
          cx="-18"
          cy="-40"
          rx="4.4"
          ry="3.7"
          fill="url(#oc-tree-apple)"
        />

        {/* Tier 3 (upper-mid scalloped bough overlapping those mid apples cleanly) */}
        <path
          d="M-26,-43 C-35,-47 -35,-58 -25,-63 C-28,-71 -18,-79 -8,-76 L10,-76 C21,-79 30,-70 26,-61 C34,-55 32,-44 23,-41 C16,-37 8,-40 3,-44 C-4,-39 -13,-40 -18,-44 C-22,-42 -24,-42 -26,-43 Z"
          fill="url(#oc-tree-canopy-lit)"
        />
        {/* Tucked upper-right apple clearly peeking beneath Tier 4 crown */}
        <ellipse
          cx="11"
          cy="-58"
          rx="4.2"
          ry="3.5"
          fill="url(#oc-tree-apple)"
        />

        {/* Tier 4 (plump rounded sunlit storybook crown) */}
        <path
          d="M-19,-61 C-26,-67 -23,-78 -13,-81 C-11,-90 2,-94 11,-87 C21,-87 26,-76 19,-68 C22,-61 15,-55 8,-58 C2,-54 -7,-54 -12,-58 C-15,-58 -17,-59 -19,-61 Z"
          fill="#89b860"
        />
        {/* Soft sculpted bough highlights & gentle underside leaf crevices */}
        <path
          d="M-26,-31 Q-16,-37 -7,-33 M-20,-50 Q-9,-56 3,-51 M8,-52 Q18,-56 24,-49 M-12,-72 Q-1,-80 10,-74"
          fill="none"
          stroke="#9dca6f"
          strokeWidth="2.0"
          strokeLinecap="round"
          opacity="0.52"
        />
        <path
          d="M-26,-24 Q-17,-19 -9,-23 M4,-24 Q14,-19 23,-23 M-18,-43 Q-8,-38 3,-42 M9,-43 Q17,-39 23,-42"
          fill="none"
          stroke="#517b35"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.42"
        />
      </g>

      {/* Interactive tap reaction: ripe crimson apple detaches & bounces softly into grass */}
      {reactionTick > 0 && (
        <g
          key={`apple-drop-${reactionTick}`}
          className="puzzle-scenery-apple-drop"
          aria-hidden="true"
        >
          <g transform="translate(14, -22)">
            <ellipse
              cx="0"
              cy="0"
              rx="4.2"
              ry="3.8"
              fill="url(#oc-tree-apple)"
            />
            <path
              d="M 0,-3.2 Q 0.9,-5.2 2.0,-5.3"
              fill="none"
              stroke="#593318"
              strokeWidth="1.0"
              strokeLinecap="round"
            />
            <path
              d="M 1.2,-4.4 Q 4.4,-6.0 4.6,-3.0 Q 2.4,-2.2 1.2,-4.4 Z"
              fill="#7cb152"
            />
            <circle
              cx="-1.3"
              cy="-1.1"
              r="0.95"
              fill="#ffd2d2"
              opacity="0.82"
            />
          </g>
        </g>
      )}

      {/* 2. Front-center Topiary: Tall sculpted rounded leafy Pawn / cypress shrub */}
      <g transform="translate(12, 34)">
        <ellipse
          cx="1"
          cy="24"
          rx="17"
          ry="8.8"
          fill="rgba(16, 36, 16, 0.25)"
        />
        <path
          d="M-13,18 C-17,13 -16,5 -13,0 C-16,-6 -14,-14 -10,-19 C-13,-25 -8,-34 0,-34 C8,-34 13,-25 10,-19 C14,-14 16,-6 13,0 C16,5 17,13 13,18 C8,23 -8,23 -13,18 Z"
          fill="url(#oc-topiary-hedge)"
        />
        <path
          d="M2,-33 C9,-31 12,-24 10,-18 C14,-13 16,-5 13,1 C16,6 17,13 13,18 C9,22 2,23 -2,21 C5,18 8,10 6,1 C8,-7 7,-17 3,-24 Z"
          fill="#558037"
          opacity="0.48"
        />
        <path
          d="M-9,-16 C-3,-12 4,-12 9,-16 M-12,2 C-4,7 5,7 12,2"
          fill="none"
          stroke="#558037"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.46"
        />
        <path
          d="M-7,-25 Q-1,-30 5,-26 M-9,-7 Q-2,-12 6,-7 M-10,11 Q-2,6 6,11"
          fill="none"
          stroke="#8ebf64"
          strokeWidth="2.3"
          strokeLinecap="round"
          opacity="0.52"
        />
      </g>

      {/* 3. Front-left Topiary: Crenellated leafy ROOK chess-piece boxwood hedge! */}
      <g transform="translate(-26, 56)">
        <ellipse
          cx="1"
          cy="24"
          rx="18"
          ry="9.0"
          fill="rgba(16, 36, 16, 0.25)"
        />
        <path
          d="M-14,18 C-18,14 -18,6 -13,3 C-15,-5 -14,-14 -11,-20 C-16,-24 -17,-33 -11,-36 C-12,-42 -6,-44 -3,-39 C-1,-43 2,-43 4,-39 C7,-44 13,-42 12,-36 C17,-33 16,-24 11,-20 C14,-14 15,-5 13,3 C18,6 18,14 14,18 C9,23 -9,23 -14,18 Z"
          fill="url(#oc-topiary-hedge)"
        />
        <path
          d="M5,-39 C11,-41 14,-35 12,-29 C16,-26 15,-21 11,-19 C14,-13 15,-4 13,4 C18,7 18,14 14,18 C10,22 3,23 -2,21 C5,18 8,10 6,1 C8,-8 7,-18 4,-25 Z"
          fill="#558037"
          opacity="0.48"
        />
        <path
          d="M-11,-21 C-4,-17 4,-17 11,-21 M-13,4 C-5,9 5,9 13,4"
          fill="none"
          stroke="#558037"
          strokeWidth="1.9"
          strokeLinecap="round"
          opacity="0.48"
        />
        <path
          d="M-10,-32 Q-3,-36 4,-33 M-9,-10 Q-2,-15 5,-10 M-11,12 Q-3,7 6,12"
          fill="none"
          stroke="#8ebf64"
          strokeWidth="2.3"
          strokeLinecap="round"
          opacity="0.52"
        />
      </g>

      {/* Delicate meadow wildflowers */}
      <g>
        <g transform="translate(-2, 68)">
          <circle cx="-1.3" cy="0" r="1.25" fill="#ffffff" />
          <circle cx="1.3" cy="0" r="1.25" fill="#ffffff" />
          <circle cx="0" cy="-1.2" r="1.25" fill="#ffffff" />
          <circle cx="0" cy="1.2" r="1.25" fill="#ffffff" />
          <circle cx="0" cy="0" r="0.8" fill="#f5c942" />
        </g>
        <g transform="translate(36, 48)">
          <circle cx="-1.3" cy="0" r="1.25" fill="#f7da54" />
          <circle cx="1.3" cy="0" r="1.25" fill="#f7da54" />
          <circle cx="0" cy="-1.2" r="1.25" fill="#f7da54" />
          <circle cx="0" cy="1.2" r="1.25" fill="#f7da54" />
          <circle cx="0" cy="0" r="0.75" fill="#dc8616" />
        </g>
        <g transform="translate(26, -10)">
          <circle cx="-1.2" cy="0" r="1.15" fill="#f7da54" />
          <circle cx="1.2" cy="0" r="1.15" fill="#f7da54" />
          <circle cx="0" cy="-1.1" r="1.15" fill="#f7da54" />
          <circle cx="0" cy="1.1" r="1.15" fill="#f7da54" />
          <circle cx="0" cy="0" r="0.7" fill="#dc8616" />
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
  driftClass,
}: {
  x: number;
  y: number;
  scaleX?: number;
  scaleY?: number;
  flip?: boolean;
  opacity?: number;
  driftClass?: string;
}) {
  return (
    <g transform={`translate(${x}, ${y})`} opacity={opacity}>
      <g className={driftClass}>
        <g transform={`scale(${flip ? -scaleX : scaleX}, ${scaleY})`}>
          {/* Soft cool cerulean-slate depth shadow under the cloud mass */}
          <path
            d="M-112,34 Q-122,4 -90,-18 Q-84,-58 -40,-64 Q-10,-94 42,-68 Q84,-74 102,-32 Q128,-12 112,26 Q92,56 44,52 Q0,68 -54,54 Q-94,56 -112,34 Z"
            fill="#8baac2"
            opacity="0.4"
          />
          {/* Cool sky-blue cloud belly contour */}
          <path
            d="M-104,24 Q-114,-6 -82,-24 Q-78,-62 -34,-66 Q-6,-94 42,-68 Q82,-72 94,-30 Q118,-10 100,24 Q82,48 36,46 Q-2,60 -50,48 Q-88,48 -104,24 Z"
            fill="#c2e0ec"
          />
          {/* Warm cream-white billowing crown matching Chess.com's storybook clouds */}
          <path
            d="M-93,15 Q-102,-10 -72,-25 Q-68,-56 -28,-59 Q-2,-82 40,-58 Q74,-60 82,-24 Q102,-8 86,17 Q68,37 30,35 Q-4,47 -44,37 Q-76,37 -93,15 Z"
            fill="#f4f8ec"
          />
          {/* Inner billowing cream-white puff loops */}
          <path
            d="M-58,-28 Q-44,-52 -16,-48 M-4,-62 Q22,-70 42,-50 M52,-46 Q74,-44 80,-20"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4.6"
            strokeLinecap="round"
            opacity="0.78"
          />
          {/* Soft robin's-egg under-puff sculpting arcs */}
          <path
            d="M-64,-8 Q-38,-30 -4,-20 M14,-38 Q46,-44 64,-18 M-70,12 Q-36,26 6,16 M22,14 Q52,20 72,2"
            fill="none"
            stroke="#bfe0ec"
            strokeWidth="5.4"
            strokeLinecap="round"
            opacity="0.92"
          />
        </g>
      </g>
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
          <stop offset="0%" stopColor="#8bb7d5" stopOpacity="0.54" />
          <stop offset="28%" stopColor="#9ec2dc" stopOpacity="0.4" />
          <stop offset="62%" stopColor="#b8d4e6" stopOpacity="0.22" />
          <stop offset="86%" stopColor="#c6deec" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#c6deec" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="oc-clouds-side-mist-l" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a6c8df" stopOpacity="0.52" />
          <stop offset="65%" stopColor="#bcd6e8" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#bcd6e8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="oc-clouds-side-mist-r" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor="#a6c8df" stopOpacity="0.52" />
          <stop offset="65%" stopColor="#bcd6e8" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#bcd6e8" stopOpacity="0" />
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

      {/* Crown billowing cloud bank across the upper sky */}
      <CloudBank
        x={-148}
        y={136}
        scaleX={1.24}
        scaleY={1.08}
        opacity={0.97}
        driftClass="puzzle-cloud-drift"
      />
      <CloudBank
        x={152}
        y={142}
        scaleX={1.24}
        scaleY={1.06}
        flip
        opacity={0.97}
        driftClass="puzzle-cloud-drift-slow"
      />
      <CloudBank
        x={6}
        y={92}
        scaleX={1.16}
        scaleY={0.94}
        opacity={0.96}
        driftClass="puzzle-cloud-drift-slow"
      />

      <CloudBank x={-180} y={292} scaleX={1.22} scaleY={1.12} opacity={0.96} />
      <CloudBank
        x={-158}
        y={442}
        scaleX={1.1}
        scaleY={0.98}
        flip
        opacity={0.95}
        driftClass="puzzle-cloud-drift"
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
      <CloudBank
        x={184}
        y={414}
        scaleX={1.14}
        scaleY={0.98}
        opacity={0.95}
        driftClass="puzzle-cloud-drift-slow"
      />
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
