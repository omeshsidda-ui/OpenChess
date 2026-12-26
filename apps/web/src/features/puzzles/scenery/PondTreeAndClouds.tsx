import type { PuzzleTier } from '@/features/puzzles/puzzles';

export const ISO_STEP_X = 52;
export const ISO_STEP_Y = 46;
export const ISO_TILE_W = ISO_STEP_X * 2; // 104
export const ISO_TILE_H = ISO_STEP_Y * 2; // 92
export const CANVAS_HEIGHT = 1835;
export const PATH_ORIGIN_Y = 1720;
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
  border: string;
  scrimTop: string;
  scrimBottom: string;
}

const TIER_GROUND_DARK: Record<PuzzleTier['id'], GroundPalette> = {
  wood: {
    light: '#33622f',
    dark: '#2a5427',
    border: '#1c3b1a',
    scrimTop: 'rgba(42, 58, 36, 0.84)',
    scrimBottom: '#2a3a24',
  },
  stone: {
    light: '#96a3ab',
    dark: '#86949c',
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
    light: '#407539',
    dark: '#366831',
    border: '#244a1f',
    scrimTop: 'rgba(26, 52, 24, 0.72)',
    scrimBottom: 'rgba(22, 44, 20, 0.88)',
  },
  stone: {
    light: '#96a3ab',
    dark: '#86949c',
    border: '#66747d',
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
  const yLv20 = PATH_ORIGIN_Y - 19 * ISO_STEP_Y; // 846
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

        {/* Soft misty sky wash over the upper Stone preview zone */}
        <linearGradient id="oc-ground-mist-wash" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={isLight ? '#dff1f7' : '#bfd6e3'}
            stopOpacity={isLight ? 0.54 : 0.36}
          />
          <stop
            offset="42%"
            stopColor={isLight ? '#d8edf5' : '#b7cfdd'}
            stopOpacity={isLight ? 0.3 : 0.2}
          />
          <stop
            offset="78%"
            stopColor={isLight ? '#d4e9f2' : '#aec7d6'}
            stopOpacity={isLight ? 0.1 : 0.06}
          />
          <stop
            offset="100%"
            stopColor={isLight ? '#d4e9f2' : '#aec7d6'}
            stopOpacity="0"
          />
        </linearGradient>

        <clipPath id="oc-ground-stone-clip">
          <polygon
            points={`${-halfW},0 ${halfW},0 ${halfW},${yRight} ${-halfW},${yLeft}`}
          />
        </clipPath>
      </defs>

      {/* Active tier seamless 45° isometric diamond grass */}
      <rect
        x={-halfW}
        y={0}
        width={SVG_WIDTH}
        height={CANVAS_HEIGHT}
        fill="url(#oc-ground-current-checker)"
      />

      {/* Next-tier isometric diamond zone above the diagonal edge */}
      <polygon
        points={`${-halfW},0 ${halfW},0 ${halfW},${yRight} ${-halfW},${yLeft}`}
        fill="url(#oc-ground-next-checker)"
      />

      {/* Soft misty sky gradient wash over the Stone zone */}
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
            isLight ? 'rgba(226, 242, 248, 0.24)' : 'rgba(182, 208, 222, 0.16)'
          }
          strokeWidth="16"
        />
      </g>

      {/* Natural soft shadow transition along the diagonal Lv 20 -> Stone border */}
      <line
        x1={-halfW}
        y1={yLeft + 3}
        x2={halfW}
        y2={yRight + 3}
        stroke={currentPal.border}
        strokeWidth="7"
        opacity="0.22"
      />
      <line
        x1={-halfW}
        y1={yLeft + 1}
        x2={halfW}
        y2={yRight + 1}
        stroke={currentPal.border}
        strokeWidth="3"
        opacity="0.48"
      />
      <line
        x1={-halfW}
        y1={yLeft - 1}
        x2={halfW}
        y2={yRight - 1}
        stroke={nextPal.border}
        strokeWidth="1.5"
        opacity="0.28"
      />
    </svg>
  );
}

export function LilyPondProp({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        {/* Grassy mossy shoreline rim */}
        <radialGradient id="oc-pond-bank" cx="46%" cy="44%" r="60%">
          <stop offset="0%" stopColor="#589b3f" />
          <stop offset="68%" stopColor="#458231" />
          <stop offset="100%" stopColor="#2e5e21" />
        </radialGradient>

        {/* Deep cerulean-to-sapphire pond water */}
        <radialGradient id="oc-pond-water" cx="44%" cy="42%" r="58%">
          <stop offset="0%" stopColor="#35befc" />
          <stop offset="48%" stopColor="#1993e6" />
          <stop offset="84%" stopColor="#0f6ec2" />
          <stop offset="100%" stopColor="#0b5399" />
        </radialGradient>

        {/* Subtle inner turquoise glow */}
        <radialGradient id="oc-pond-shimmer" cx="42%" cy="40%" r="50%">
          <stop offset="0%" stopColor="#8ce6ff" stopOpacity="0.46" />
          <stop offset="65%" stopColor="#38c4ff" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#1993e6" stopOpacity="0" />
        </radialGradient>

        {/* Sunlit lily pad gradient */}
        <linearGradient id="oc-pond-pad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#84d65c" />
          <stop offset="65%" stopColor="#5fb53c" />
          <stop offset="100%" stopColor="#438f28" />
        </linearGradient>

        {/* 3D bevelled white stone block faces */}
        <linearGradient id="oc-pond-stone-top" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e3ecf2" />
        </linearGradient>

        {/* Bright green frog body shading */}
        <radialGradient id="oc-pond-frog" cx="40%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#86e354" />
          <stop offset="55%" stopColor="#58bd38" />
          <stop offset="100%" stopColor="#378c20" />
        </radialGradient>
      </defs>

      {/* Soft ambient shoreline shadow */}
      <ellipse cx="2" cy="6" rx="61" ry="41" fill="rgba(16, 36, 14, 0.28)" />

      {/* Grassy mossy shoreline bank */}
      <path
        d="M-57,4 Q-62,-24 -25,-37 Q19,-49 48,-24 Q67,0 48,26 Q14,45 -27,35 Q-53,26 -57,4 Z"
        fill="url(#oc-pond-bank)"
      />
      {/* Mossy rim highlight patches */}
      <path
        d="M-48,-12 Q-30,-32 -4,-34 Q-22,-25 -42,-8 Z"
        fill="#72b853"
        opacity="0.5"
      />
      <path
        d="M36,24 Q14,38 -14,32 Q12,32 32,20 Z"
        fill="#27521c"
        opacity="0.4"
      />

      {/* Deep cerulean-to-sapphire water */}
      <path
        d="M-47,4 Q-53,-19 -20,-29 Q17,-39 41,-19 Q57,0 41,21 Q12,37 -23,27 Q-45,21 -47,4 Z"
        fill="url(#oc-pond-water)"
        stroke="#276e37"
        strokeWidth="2.4"
      />
      {/* Inner water depth & shimmer wash */}
      <path
        d="M-36,2 Q-39,-14 -15,-21 Q12,-27 29,-13 Q40,0 26,16 Q6,27 -18,20 Q-33,15 -36,2 Z"
        fill="url(#oc-pond-shimmer)"
      />

      {/* Gentle shimmer ripples */}
      <path
        d="M-28,-11 Q-14,-16 -3,-10"
        fill="none"
        stroke="#b3ecff"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.78"
      />
      <path
        d="M-9,13 Q5,17 18,11"
        fill="none"
        stroke="#9ce4ff"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.68"
      />
      <path
        d="M12,-4 Q22,-7 29,-2"
        fill="none"
        stroke="#b3ecff"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Lily pad 1 (large, bottom-right) */}
      <g transform="translate(18, 12) rotate(-8)">
        <ellipse cx="0" cy="2" rx="14.5" ry="9.2" fill="rgba(7, 45, 84, 0.3)" />
        <path
          d="M 0,0 L 13.5,-3.2 A 14.5 9.2 0 1 0 12.8,3.6 Z"
          fill="url(#oc-pond-pad)"
          stroke="#357321"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M0,0 L-10,-2 M0,0 L-6,6 M0,0 L-5,-6 M0,0 L4,7"
          stroke="#9ee676"
          strokeWidth="0.95"
          strokeLinecap="round"
          opacity="0.82"
        />
      </g>

      {/* Lily pad 2 (medium, center-left) */}
      <g transform="translate(-14, 3) rotate(12)">
        <ellipse
          cx="0"
          cy="1.8"
          rx="10.8"
          ry="7"
          fill="rgba(7, 45, 84, 0.28)"
        />
        <path
          d="M 0,0 L -9.8,-2.4 A 10.8 7 0 1 1 -9.2,2.8 Z"
          fill="url(#oc-pond-pad)"
          stroke="#357321"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
        <path
          d="M0,0 L7,-2 M0,0 L5,4 M0,0 L2,-5"
          stroke="#9ee676"
          strokeWidth="0.85"
          strokeLinecap="round"
          opacity="0.8"
        />
      </g>

      {/* Lily pad 3 (small, lower-left) */}
      <g transform="translate(-7, 19) rotate(-14)">
        <ellipse
          cx="0"
          cy="1.4"
          rx="7.6"
          ry="4.9"
          fill="rgba(7, 45, 84, 0.25)"
        />
        <path
          d="M 0,0 L 6.9,-1.8 A 7.6 4.9 0 1 0 6.4,2.1 Z"
          fill="url(#oc-pond-pad)"
          stroke="#357321"
          strokeWidth="0.95"
          strokeLinejoin="round"
        />
        <path
          d="M0,0 L-5,-1 M0,0 L-2,3"
          stroke="#9ee676"
          strokeWidth="0.75"
          strokeLinecap="round"
          opacity="0.78"
        />
      </g>

      {/* Vibrant layered pink lotus blossom 1 (main, top-center) */}
      <g transform="translate(5, -17)">
        <ellipse
          cx="0"
          cy="3.5"
          rx="8.5"
          ry="4.5"
          fill="rgba(7, 45, 84, 0.28)"
        />
        {/* Outer dark-pink petals */}
        <path d="M-7,1 Q-10,-5 -3,-6 Q0,-2 0,2 Z" fill="#e82e63" />
        <path d="M7,1 Q10,-5 3,-6 Q0,-2 0,2 Z" fill="#e82e63" />
        <path d="M-5,3 Q-8,7 -1,6 Q0,3 0,2 Z" fill="#d92356" />
        <path d="M5,3 Q8,7 1,6 Q0,3 0,2 Z" fill="#d92356" />
        {/* Mid bright-pink petals */}
        <path d="M-5,0 Q-6,-7 0,-8 Q6,-7 5,0 Q0,3 -5,0 Z" fill="#ff5486" />
        <path d="M-4,1 Q-1,-5 0,-7 Q1,-5 4,1 Z" fill="#ff7da3" />
        {/* Inner petals & golden center */}
        <circle
          cx="0"
          cy="0.2"
          r="2.7"
          fill="#ffd94a"
          stroke="#f0a818"
          strokeWidth="0.6"
        />
        <circle cx="-0.7" cy="-0.4" r="0.9" fill="#fff2a6" />
      </g>

      {/* Vibrant layered pink lotus blossom 2 (smaller, left) */}
      <g transform="translate(-21, -13)">
        <ellipse cx="0" cy="2.6" rx="6" ry="3.2" fill="rgba(7, 45, 84, 0.24)" />
        <path d="M-5,0.5 Q-7,-4 -2,-4.5 Q0,-1 0,1.5 Z" fill="#eb3468" />
        <path d="M5,0.5 Q7,-4 2,-4.5 Q0,-1 0,1.5 Z" fill="#eb3468" />
        <path
          d="M-3.5,0 Q-4,-5.5 0,-6 Q4,-5.5 3.5,0 Q0,2.2 -3.5,0 Z"
          fill="#ff6b96"
        />
        <circle cx="0" cy="-0.2" r="1.9" fill="#ffe05c" />
      </g>

      {/* Swaying shoreline reeds */}
      <g>
        <path d="M-49,11 Q-59,-4 -53,-18 Q-46,-4 -44,11 Z" fill="#5da63f" />
        <path d="M-43,17 Q-54,6 -50,-7 Q-41,4 -38,17 Z" fill="#6eb84e" />
        <path d="M-38,21 Q-46,12 -43,1 Q-36,10 -34,20 Z" fill="#4c8c32" />
        <path d="M16,-30 Q22,-45 29,-40 Q25,-28 20,-26 Z" fill="#5da63f" />
        <path d="M11,-31 Q14,-43 20,-42 Q18,-30 15,-28 Z" fill="#70ba50" />
      </g>

      {/* Smooth shore pebbles */}
      <g>
        <ellipse
          cx="43"
          cy="22"
          rx="10.5"
          ry="7.2"
          fill="rgba(16, 36, 14, 0.25)"
        />
        <ellipse
          cx="42"
          cy="20.5"
          rx="10"
          ry="6.8"
          fill="#9eaab3"
          stroke="#647078"
          strokeWidth="1.15"
        />
        <ellipse
          cx="39.5"
          cy="18.5"
          rx="5.5"
          ry="2.8"
          fill="#c3cdd4"
          opacity="0.7"
        />

        <ellipse
          cx="52"
          cy="-1"
          rx="5.8"
          ry="4.1"
          fill="rgba(16, 36, 14, 0.22)"
        />
        <ellipse
          cx="51"
          cy="-2"
          rx="5.5"
          ry="3.8"
          fill="#b7c2ca"
          stroke="#6d7880"
          strokeWidth="1"
        />
        <ellipse
          cx="49.5"
          cy="-3.2"
          rx="2.6"
          ry="1.3"
          fill="#dce3e8"
          opacity="0.75"
        />

        <ellipse
          cx="-32"
          cy="28"
          rx="4.4"
          ry="3"
          fill="#9ba7b0"
          stroke="#647078"
          strokeWidth="0.9"
        />
      </g>

      {/* 3D bevelled white stone block + cute bright-green frog */}
      <g transform="translate(36, -17)">
        {/* Cast shadow under stone block */}
        <polygon points="-15,7 0,-2 15,7 0,16" fill="rgba(14, 34, 14, 0.28)" />
        {/* Left & right 3D bevelled stone side faces */}
        <polygon
          points="-14,3 0,11 0,15 -14,7"
          fill="#c4d0d8"
          stroke="#8a98a2"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <polygon
          points="14,3 0,11 0,15 14,7"
          fill="#9aa9b4"
          stroke="#798791"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        {/* Top isometric stone diamond face */}
        <polygon
          points="-14,3 0,-5 14,3 0,11"
          fill="url(#oc-pond-stone-top)"
          stroke="#9aa8b2"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* Frog shadow on stone */}
        <ellipse
          cx="0"
          cy="2.2"
          rx="8.5"
          ry="4"
          fill="rgba(60, 78, 92, 0.24)"
        />

        {/* Frog tucked hind legs */}
        <path
          d="M-6.5,1.2 Q-11.5,3.5 -6.2,5.6"
          fill="none"
          stroke="#3e8f24"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M6.5,1.2 Q11.5,3.5 6.2,5.6"
          fill="none"
          stroke="#3e8f24"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Cute plump frog body */}
        <ellipse
          cx="0"
          cy="-2.8"
          rx="8.6"
          ry="6.6"
          fill="url(#oc-pond-frog)"
          stroke="#33731c"
          strokeWidth="1.05"
        />
        {/* Soft lime-cream belly */}
        <ellipse cx="0" cy="-0.4" rx="5.4" ry="3.4" fill="#b4f08c" />

        {/* Front feet */}
        <path
          d="M-3.5,2.5 L-4.5,5.2 M3.5,2.5 L4.5,5.2"
          stroke="#48a32b"
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* Bulging eyes with catchlights */}
        <circle
          cx="-4"
          cy="-8.8"
          r="3.2"
          fill="#6dd145"
          stroke="#33731c"
          strokeWidth="0.95"
        />
        <circle
          cx="4"
          cy="-8.8"
          r="3.2"
          fill="#6dd145"
          stroke="#33731c"
          strokeWidth="0.95"
        />
        <circle cx="-4" cy="-8.8" r="1.9" fill="#ffffff" />
        <circle cx="4" cy="-8.8" r="1.9" fill="#ffffff" />
        <circle cx="-3.8" cy="-8.8" r="1.25" fill="#182216" />
        <circle cx="3.8" cy="-8.8" r="1.25" fill="#182216" />
        <circle cx="-4.3" cy="-9.4" r="0.45" fill="#ffffff" />
        <circle cx="3.3" cy="-9.4" r="0.45" fill="#ffffff" />

        {/* Cute smile & rosy cheek spots */}
        <circle cx="-5.4" cy="-4.3" r="1.15" fill="#ff94a8" opacity="0.65" />
        <circle cx="5.4" cy="-4.3" r="1.15" fill="#ff94a8" opacity="0.65" />
        <path
          d="M-3,-4.4 Q0,-2.8 3,-4.4"
          fill="none"
          stroke="#275c15"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
      </g>

      {/* Tiny bank wildflowers */}
      <g>
        <circle cx="28" cy="-35" r="2.2" fill="#ffe45e" />
        <circle cx="28" cy="-35" r="0.8" fill="#f29f18" />
        <circle cx="-40" cy="27" r="2.1" fill="#ffffff" />
        <circle cx="-40" cy="27" r="0.75" fill="#ffd94a" />
        <circle cx="22" cy="35" r="1.9" fill="#ff96b0" />
      </g>
    </g>
  );
}

export function AppleTreeProp({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <defs>
        {/* Textured tree trunk shading */}
        <linearGradient id="oc-tree-trunk" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9c6740" />
          <stop offset="52%" stopColor="#85522f" />
          <stop offset="100%" stopColor="#61391c" />
        </linearGradient>

        {/* Foliage clusters from deep forest shadow to sunlit crown */}
        <radialGradient id="oc-tree-leaf-deep" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#589c3d" />
          <stop offset="68%" stopColor="#3f7c2b" />
          <stop offset="100%" stopColor="#2e5e1f" />
        </radialGradient>

        <radialGradient id="oc-tree-leaf-mid" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#72bd52" />
          <stop offset="65%" stopColor="#549a3a" />
          <stop offset="100%" stopColor="#3b7528" />
        </radialGradient>

        <radialGradient id="oc-tree-leaf-bright" cx="36%" cy="30%" r="66%">
          <stop offset="0%" stopColor="#8bd463" />
          <stop offset="58%" stopColor="#68b349" />
          <stop offset="100%" stopColor="#488731" />
        </radialGradient>

        {/* Glossy red apple */}
        <radialGradient id="oc-tree-apple" cx="34%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#ff6b6b" />
          <stop offset="48%" stopColor="#e62929" />
          <stop offset="100%" stopColor="#9e1414" />
        </radialGradient>

        {/* Sculpted cypress shrub gradient */}
        <linearGradient id="oc-tree-shrub" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#73bd54" />
          <stop offset="55%" stopColor="#53963a" />
          <stop offset="100%" stopColor="#396e25" />
        </linearGradient>
      </defs>

      {/* 3 Sculpted cypress shrubs flanking the tree */}
      <g transform="translate(-28, 49)">
        <ellipse
          cx="1"
          cy="14"
          rx="16.5"
          ry="7.2"
          fill="rgba(16, 36, 14, 0.26)"
        />
        <ellipse cx="0" cy="-5" rx="14" ry="21" fill="url(#oc-tree-shrub)" />
        <ellipse cx="2" cy="-12" rx="10.5" ry="15" fill="#5da642" />
        <circle cx="-1.5" cy="-22" r="8.2" fill="#71bd53" />
        <path
          d="M-7,-24 Q-2,-30 4,-25"
          fill="none"
          stroke="#9be077"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.65"
        />
      </g>

      <g transform="translate(37, 13)">
        <ellipse
          cx="1"
          cy="16"
          rx="15.5"
          ry="7"
          fill="rgba(16, 36, 14, 0.25)"
        />
        <ellipse cx="0" cy="-9" rx="13" ry="25" fill="url(#oc-tree-shrub)" />
        <ellipse cx="2" cy="-16" rx="9.2" ry="17" fill="#5da642" />
        <circle cx="0" cy="-29" r="7.5" fill="#73bf55" />
        <path
          d="M-4,-32 Q0,-36 5,-32"
          fill="none"
          stroke="#9be077"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.65"
        />
      </g>

      <g transform="translate(9, 37)">
        <ellipse
          cx="1"
          cy="12"
          rx="14.5"
          ry="6.6"
          fill="rgba(16, 36, 14, 0.22)"
        />
        <ellipse
          cx="0"
          cy="-5"
          rx="12.5"
          ry="16.5"
          fill="url(#oc-tree-shrub)"
        />
        <circle cx="-2" cy="-14" r="8.5" fill="#6ab54c" />
        <path
          d="M-7,-17 Q-2,-22 3,-18"
          fill="none"
          stroke="#9be077"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.6"
        />
      </g>

      {/* Apple tree ground shadow */}
      <ellipse cx="1" cy="24" rx="35" ry="15.5" fill="rgba(16, 36, 14, 0.3)" />

      {/* Textured brown trunk, flared roots & branches */}
      <path
        d="M-15,24 Q-8,20 -7,8 Q-6,-4 -8,-18 L8,-18 Q6,-3 8,10 Q10,20 17,24 Q6,27 0,25 Q-7,27 -15,24 Z"
        fill="url(#oc-tree-trunk)"
      />
      {/* Bark texture grooves */}
      <path
        d="M-4,18 Q-3,5 -4,-6 M2,20 Q3,8 2,-4 M-7,21 Q-4,17 -2,13"
        fill="none"
        stroke="#522e16"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Forked branches */}
      <path
        d="M-4,-6 L-19,-23 M3,-10 L19,-25 M0,-14 L-1,-28"
        stroke="#704424"
        strokeWidth="4.6"
        strokeLinecap="round"
      />

      {/* Rich multi-layered billowing foliage canopy (7 shaded clusters + sunlit rim highlights) */}
      <circle cx="-24" cy="-27" r="19" fill="url(#oc-tree-leaf-deep)" />
      <circle cx="24" cy="-25" r="18.5" fill="url(#oc-tree-leaf-deep)" />
      <circle cx="-18" cy="-42" r="18" fill="url(#oc-tree-leaf-mid)" />
      <circle cx="19" cy="-41" r="17.5" fill="url(#oc-tree-leaf-mid)" />
      <circle cx="0" cy="-26" r="21.5" fill="url(#oc-tree-leaf-mid)" />
      <circle cx="-10" cy="-49" r="19.5" fill="url(#oc-tree-leaf-bright)" />
      <circle cx="11" cy="-47" r="18" fill="url(#oc-tree-leaf-bright)" />
      <circle cx="0" cy="-56" r="16.5" fill="url(#oc-tree-leaf-bright)" />

      {/* Sunlit upper rim highlights on foliage puffs */}
      <path
        d="M-36,-33 Q-28,-44 -15,-41 M-21,-57 Q-10,-68 3,-63 M4,-64 Q18,-66 25,-52 M-13,-24 Q0,-32 14,-25"
        fill="none"
        stroke="#a3e87d"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.45"
      />

      {/* Glossy red apples in the canopy with tiny green leaf stems & specular shine */}
      {[
        { ax: -19, ay: -37, r: 4.1 },
        { ax: 15, ay: -30, r: 4.1 },
        { ax: 4, ay: -49, r: 3.9 },
        { ax: -6, ay: -21, r: 3.7 },
        { ax: 21, ay: -41, r: 3.5 },
      ].map((apple, idx) => (
        <g key={idx} transform={`translate(${apple.ax}, ${apple.ay})`}>
          <circle cx="0.6" cy="1.1" r={apple.r} fill="rgba(20, 48, 16, 0.35)" />
          <circle cx="0" cy="0" r={apple.r} fill="url(#oc-tree-apple)" />
          {/* Tiny brown stem + green leaf */}
          <path
            d={`M0,${-apple.r + 0.6} Q0.6,${-apple.r - 2} 1.6,${-apple.r - 2.4}`}
            fill="none"
            stroke="#593318"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <path
            d={`M0.4,${-apple.r - 0.8} Q3.5,${-apple.r - 3} 4.2,${-apple.r - 0.5} Q2,${-apple.r + 0.5} 0.4,${-apple.r - 0.8} Z`}
            fill="#6cc24a"
          />
          {/* Specular shine */}
          <ellipse
            cx={-apple.r * 0.32}
            cy={-apple.r * 0.32}
            rx={apple.r * 0.28}
            ry={apple.r * 0.18}
            transform={`rotate(-25 ${-apple.r * 0.32} ${-apple.r * 0.32})`}
            fill="#ffd6d6"
            opacity="0.88"
          />
        </g>
      ))}

      {/* 1 Fallen apple resting in the grass near the roots */}
      <g transform="translate(-16, 23)">
        <ellipse
          cx="0.5"
          cy="2.6"
          rx="4.2"
          ry="2"
          fill="rgba(16, 36, 14, 0.32)"
        />
        <circle cx="0" cy="0" r="3.6" fill="url(#oc-tree-apple)" />
        <path
          d="M0,-3 Q0.8,-5 1.8,-5.2"
          fill="none"
          stroke="#593318"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <path
          d="M0.4,-3.8 Q3,-5.4 3.6,-3.4 Q1.8,-2.8 0.4,-3.8 Z"
          fill="#6cc24a"
        />
        <circle cx="-1.2" cy="-1.2" r="0.95" fill="#ffd6d6" opacity="0.85" />
      </g>

      {/* Tiny grass wildflowers */}
      <g>
        <circle cx="-4" cy="48" r="2.2" fill="#ffffff" />
        <circle cx="-4" cy="48" r="0.8" fill="#ffd94a" />
        <circle cx="25" cy="45" r="2.3" fill="#ffe15c" />
        <circle cx="-38" cy="14" r="1.9" fill="#ff9ab3" />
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
      {/* Soft misty base shadow underneath the cloud bank */}
      <path
        d="M-112,32 Q-122,4 -90,-18 Q-84,-58 -40,-64 Q-10,-94 42,-68 Q84,-74 102,-32 Q128,-12 112,26 Q92,54 44,50 Q0,66 -54,52 Q-94,54 -112,32 Z"
        fill="#b8dce8"
        opacity="0.34"
      />
      {/* Ice-blue outer shadow silhouette */}
      <path
        d="M-104,24 Q-114,-6 -82,-24 Q-78,-62 -34,-66 Q-6,-94 42,-68 Q82,-72 94,-30 Q118,-10 100,24 Q82,48 36,46 Q-2,60 -50,48 Q-88,48 -104,24 Z"
        fill="#cbe7f0"
      />
      {/* Warm cream-white main billowing cloud body */}
      <path
        d="M-93,16 Q-102,-10 -72,-25 Q-68,-56 -28,-59 Q-2,-82 40,-58 Q74,-60 82,-24 Q102,-8 86,17 Q68,38 30,36 Q-4,48 -44,38 Q-76,38 -93,16 Z"
        fill="#f4faec"
      />
      {/* Sunlit cream-white upper puff highlights */}
      <path
        d="M-58,-28 Q-44,-52 -16,-48 M-4,-62 Q22,-70 42,-50 M52,-46 Q74,-44 80,-20"
        fill="none"
        stroke="#ffffff"
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Layered ice-blue puff arcs for plush depth */}
      <path
        d="M-64,-8 Q-38,-30 -4,-20 M14,-38 Q46,-44 64,-18 M-70,12 Q-36,26 6,16 M22,14 Q52,20 72,2"
        fill="none"
        stroke="#cbe7f0"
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
        {/* Soft atmospheric horizon mist gradient across the top Stone preview zone (y = 0..800) */}
        <linearGradient id="oc-clouds-horizon-mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#eff8fa" stopOpacity="0.88" />
          <stop offset="22%" stopColor="#e2f2f7" stopOpacity="0.62" />
          <stop offset="56%" stopColor="#d6ecf4" stopOpacity="0.28" />
          <stop offset="84%" stopColor="#cbe7f0" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#cbe7f0" stopOpacity="0" />
        </linearGradient>

        {/* Lateral mist vignette framing the central corridor */}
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

      {/* Atmospheric horizon mist across the top Stone preview zone (y = 0..800) */}
      <rect
        x={-halfW}
        y={0}
        width={SVG_WIDTH}
        height={800}
        fill="url(#oc-clouds-horizon-mist)"
      />
      <rect
        x={-halfW}
        y={0}
        width={280}
        height={760}
        fill="url(#oc-clouds-side-mist-l)"
      />
      <rect
        x={halfW - 280}
        y={0}
        width={280}
        height={760}
        fill="url(#oc-clouds-side-mist-r)"
      />

      {/* Upper sky billowing cloud banks above locked Stone tiles 10..12 */}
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

      {/* Left-edge billowing cloud banks framing the central corridor */}
      <CloudBank x={-180} y={292} scaleX={1.22} scaleY={1.12} opacity={0.96} />
      <CloudBank
        x={-162}
        y={448}
        scaleX={1.08}
        scaleY={0.96}
        flip
        opacity={0.94}
      />
      <CloudBank x={-190} y={598} scaleX={1.14} scaleY={1.0} opacity={0.95} />
      <CloudBank
        x={-155}
        y={718}
        scaleX={0.88}
        scaleY={0.78}
        flip
        opacity={0.88}
      />

      {/* Right-edge billowing cloud banks framing the central corridor */}
      <CloudBank
        x={182}
        y={274}
        scaleX={1.2}
        scaleY={1.1}
        flip
        opacity={0.96}
      />
      <CloudBank x={188} y={422} scaleX={1.12} scaleY={0.98} opacity={0.94} />
      <CloudBank
        x={165}
        y={564}
        scaleX={1.12}
        scaleY={1.0}
        flip
        opacity={0.94}
      />
      <CloudBank x={176} y={692} scaleX={0.84} scaleY={0.74} opacity={0.84} />
    </svg>
  );
}
