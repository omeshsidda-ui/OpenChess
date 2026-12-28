import type { CSSProperties } from 'react';
import type { PuzzleTier } from '@/features/puzzles/puzzles';

export interface TileAccentPalette {
  lightTop: string;
  lightEdge: string;
  lightRing: string;
  darkTop: string;
  darkEdge: string;
  darkRing: string;
  barkRimTop: string;
  barkRimMid: string;
  barkRidgeL: string;
  barkRidgeR: string;
  barkCrevice: string;
  bark: string;
  barkDark: string;
  isStoneLike?: boolean;
}

export const TILE_ACCENTS: Record<PuzzleTier['id'], TileAccentPalette> = {
  wood: {
    lightTop: '#f8e39c',
    lightEdge: '#e6c574',
    lightRing: '#dab765',
    darkTop: '#cd9e63',
    darkEdge: '#b18047',
    darkRing: '#9d6e3a',
    barkRimTop: '#876249',
    barkRimMid: '#6f4d38',
    barkRidgeL: '#856047',
    barkRidgeR: '#6e4d38',
    barkCrevice: '#43271a',
    bark: '#674632',
    barkDark: '#4a2e20',
  },
  stone: {
    lightTop: '#e0e4e7',
    lightEdge: '#c5cbd0',
    lightRing: '#9fa7ae',
    darkTop: '#a2aab1',
    darkEdge: '#858e96',
    darkRing: '#667078',
    barkRimTop: '#7c858c',
    barkRimMid: '#646d74',
    barkRidgeL: '#788188',
    barkRidgeR: '#5e676e',
    barkCrevice: '#3c444a',
    bark: '#5c646b',
    barkDark: '#40484e',
    isStoneLike: true,
  },
  bronze: {
    lightTop: '#efb987',
    lightEdge: '#d99961',
    lightRing: '#b8763e',
    darkTop: '#ba7340',
    darkEdge: '#99582a',
    darkRing: '#78401a',
    barkRimTop: '#7f4924',
    barkRimMid: '#633516',
    barkRidgeL: '#794521',
    barkRidgeR: '#5e3214',
    barkCrevice: '#3b1c08',
    bark: '#633516',
    barkDark: '#44210b',
  },
  silver: {
    lightTop: '#eef4fa',
    lightEdge: '#cdd8e4',
    lightRing: '#a3b2c2',
    darkTop: '#a8b6c7',
    darkEdge: '#8695a8',
    darkRing: '#68778a',
    barkRimTop: '#788696',
    barkRimMid: '#5b6878',
    barkRidgeL: '#707e8e',
    barkRidgeR: '#556270',
    barkCrevice: '#343e4a',
    bark: '#556270',
    barkDark: '#3b4552',
    isStoneLike: true,
  },
  crystal: {
    lightTop: '#b4ecfc',
    lightEdge: '#7dd4f2',
    lightRing: '#49b4db',
    darkTop: '#4aa6cc',
    darkEdge: '#2e84aa',
    darkRing: '#1d6485',
    barkRimTop: '#2b708e',
    barkRimMid: '#1a5570',
    barkRidgeL: '#256785',
    barkRidgeR: '#164c66',
    barkCrevice: '#0d3142',
    bark: '#19546e',
    barkDark: '#0f394d',
  },
  elite: {
    lightTop: '#d8c7fc',
    lightEdge: '#b79cf0',
    lightRing: '#8f6fd4',
    darkTop: '#8866cf',
    darkEdge: '#6847b0',
    darkRing: '#4f3091',
    barkRimTop: '#5b3999',
    barkRimMid: '#422578',
    barkRidgeL: '#53328e',
    barkRidgeR: '#3c216e',
    barkCrevice: '#231045',
    bark: '#3f2473',
    barkDark: '#291450',
  },
  champion: {
    lightTop: '#fce8a2',
    lightEdge: '#efc764',
    lightRing: '#cf972b',
    darkTop: '#d18e26',
    darkEdge: '#ae6d12',
    darkRing: '#885109',
    barkRimTop: '#8c560d',
    barkRimMid: '#683d06',
    barkRidgeL: '#814e0a',
    barkRidgeR: '#613805',
    barkCrevice: '#3b2102',
    bark: '#663c05',
    barkDark: '#452702',
  },
  legend: {
    lightTop: '#ffc0cf',
    lightEdge: '#f28ca4',
    lightRing: '#d45976',
    darkTop: '#cf4260',
    darkEdge: '#a82844',
    darkRing: '#821930',
    barkRimTop: '#8a1e36',
    barkRimMid: '#661325',
    barkRidgeL: '#7e1a31',
    barkRidgeR: '#5d1122',
    barkCrevice: '#390712',
    bark: '#631224',
    barkDark: '#420916',
  },
};

// Smooth rounded squircle-diamond generator aligned to 40.24° meadow grid
function roundedIsoDiamond(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fillet = 0.28,
): string {
  const dx = rx * fillet;
  const dy = ry * fillet;
  const n = (v: number) => v.toFixed(1);
  return [
    `M ${n(cx - dx)} ${n(cy - ry + dy)}`,
    `Q ${n(cx)} ${n(cy - ry)} ${n(cx + dx)} ${n(cy - ry + dy)}`,
    `L ${n(cx + rx - dx)} ${n(cy - dy)}`,
    `Q ${n(cx + rx)} ${n(cy)} ${n(cx + rx - dx)} ${n(cy + dy)}`,
    `L ${n(cx + dx)} ${n(cy + ry - dy)}`,
    `Q ${n(cx)} ${n(cy + ry)} ${n(cx - dx)} ${n(cy + ry - dy)}`,
    `L ${n(cx - rx + dx)} ${n(cy + dy)}`,
    `Q ${n(cx - rx)} ${n(cy)} ${n(cx - rx + dx)} ${n(cy - dy)} Z`,
  ].join(' ');
}

// Measured 1:1 from Chess.com iOS 400% macro cross-section:
// Full bark-to-bark width ~72px, top height ~58px, plump ~4.2px outer bark collar
// wrapping ALL 4 edges with soft bevel (zero dark ink outline), inner cut wood ~63x50px,
// chunky ~11.4px smoothly scalloped organic bark skirt.
const CX = 44;
const CY = 33;
const RX_OUTER = 41.2;
const RY_OUTER = 33.4;
const RX_CAMBIUM = 36.8;
const RY_CAMBIUM = 29.7;
const RX_WOOD = 35.4;
const RY_WOOD = 28.5;
const BARK_DROP = 11.4;

const TILE_OUTER_RIM_PATH = roundedIsoDiamond(CX, CY, RX_OUTER, RY_OUTER, 0.34);
const TILE_CAMBIUM_PATH = roundedIsoDiamond(
  CX,
  CY,
  RX_CAMBIUM,
  RY_CAMBIUM,
  0.33,
);
const TILE_WOOD_TOP_PATH = roundedIsoDiamond(CX, CY, RX_WOOD, RY_WOOD, 0.33);
const TILE_SHADOW_OUTER = roundedIsoDiamond(
  CX + 0.4,
  CY + BARK_DROP + 3.0,
  RX_OUTER + 2.4,
  RY_OUTER + 1.8,
  0.35,
);
const TILE_SHADOW_INNER = roundedIsoDiamond(
  CX + 0.3,
  CY + BARK_DROP + 1.6,
  RX_OUTER + 0.6,
  RY_OUTER + 0.4,
  0.34,
);
const TILE_RING_0 = roundedIsoDiamond(
  CX,
  CY,
  RX_WOOD * 0.92,
  RY_WOOD * 0.92,
  0.33,
);
const TILE_RING_1 = roundedIsoDiamond(
  CX,
  CY,
  RX_WOOD * 0.78,
  RY_WOOD * 0.78,
  0.35,
);
const TILE_RING_2 = roundedIsoDiamond(
  CX,
  CY,
  RX_WOOD * 0.61,
  RY_WOOD * 0.61,
  0.37,
);
const TILE_RING_3 = roundedIsoDiamond(
  CX,
  CY,
  RX_WOOD * 0.44,
  RY_WOOD * 0.44,
  0.4,
);
const TILE_RING_4 = roundedIsoDiamond(
  CX,
  CY,
  RX_WOOD * 0.26,
  RY_WOOD * 0.26,
  0.44,
);
const TILE_STONE_INSET = roundedIsoDiamond(
  CX,
  CY,
  RX_WOOD * 0.84,
  RY_WOOD * 0.84,
  0.26,
);

// Chunky 11.4px smoothly scalloped organic bark skirt (wavy log lobes, soft rounded bottom edge)
const SKIRT_FULL_PATH =
  'M 8.0 33.0 L 8.0 43.2 C 8.4 47.0 11.4 50.2 14.4 52.0 C 16.4 53.4 17.6 53.0 19.0 54.4 C 21.0 56.6 22.8 58.8 25.0 60.2 C 26.8 61.4 28.0 61.2 29.6 62.6 C 31.8 64.6 33.8 66.8 36.2 68.0 C 38.2 69.0 39.4 68.8 40.8 69.8 C 42.2 70.8 45.8 70.8 47.2 69.8 C 48.6 68.8 49.8 69.0 51.8 68.0 C 54.2 66.8 56.2 64.6 58.4 62.6 C 60.0 61.2 61.2 61.4 63.0 60.2 C 65.2 58.8 67.0 56.6 69.0 54.4 C 70.4 53.0 71.6 53.4 73.6 52.0 C 76.6 50.2 79.6 47.0 80.0 43.2 L 80.0 33.0 Q 79.2 37.2 74.0 41.2 L 54.6 56.2 Q 49.2 60.2 44.0 60.2 Q 38.8 60.2 33.4 56.2 L 14.0 41.2 Q 8.8 37.2 8.0 33.0 Z';

// Sculpted Chess.com-style organic wooden stepping stone (or carved stone block)
export function IsometricTileSvg({
  tierId,
  isDarkChecker,
  isCurrent,
  isCompleted,
  isPreview = false,
  label,
}: {
  tierId: PuzzleTier['id'];
  isDarkChecker: boolean;
  isCurrent?: boolean;
  isCompleted?: boolean;
  isPreview?: boolean;
  label?: number;
}) {
  const pal = TILE_ACCENTS[tierId];
  const topCenter = isDarkChecker ? pal.darkTop : pal.lightTop;
  const topEdge = isDarkChecker ? pal.darkEdge : pal.lightEdge;
  const ringColor = isDarkChecker ? pal.darkRing : pal.lightRing;
  const cambiumColor = pal.isStoneLike
    ? pal.barkRimMid
    : isDarkChecker
      ? '#94693f'
      : '#b9905c';
  const uid = `oc-tile-${tierId}-${isDarkChecker ? 'd' : 'l'}`;

  return (
    <svg
      className="puzzle-stone-svg"
      viewBox="0 0 88 80"
      width="88"
      height="80"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-wood`} cx="44%" cy="38%" r="68%">
          <stop offset="0%" stopColor={topCenter} />
          <stop offset="66%" stopColor={topCenter} />
          <stop offset="100%" stopColor={topEdge} />
        </radialGradient>
        <linearGradient
          id={`${uid}-rim`}
          x1="0.12"
          y1="0.04"
          x2="0.88"
          y2="0.96"
        >
          <stop offset="0%" stopColor={pal.barkRimTop} />
          <stop offset="50%" stopColor={pal.barkRimMid} />
          <stop offset="100%" stopColor={pal.barkDark} />
        </linearGradient>
        <linearGradient id={`${uid}-skirt`} x1="0" y1="0.2" x2="1" y2="0.35">
          <stop offset="0%" stopColor={pal.bark} />
          <stop offset="46%" stopColor={pal.barkDark} />
          <stop offset="54%" stopColor={pal.barkDark} />
          <stop offset="100%" stopColor={pal.barkCrevice} />
        </linearGradient>
        <linearGradient id={`${uid}-skirt-v`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1008" stopOpacity="0" />
          <stop offset="52%" stopColor="#1e1008" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#1e1008" stopOpacity="0.46" />
        </linearGradient>
      </defs>

      {/* Soft two-step grounded contact shadow on meadow grass (no SVG blur filter) */}
      <path d={TILE_SHADOW_OUTER} fill="rgba(12, 26, 10, 0.14)" />
      <path d={TILE_SHADOW_INNER} fill="rgba(12, 26, 10, 0.25)" />

      {/* 3D chunky scalloped bark / stone side skirt */}
      <path d={SKIRT_FULL_PATH} fill={`url(#${uid}-skirt)`} />

      {/* Soft sculpted 3D organic bark lobes & tapered flutes (no cartoon black borders) */}
      {!pal.isStoneLike ? (
        <g>
          {/* Left-front sunlit soft bark lobes flowing seamlessly from the collar */}
          <path
            d="M 9.6 38.4 C 12.2 40.4 14.8 42.4 16.6 44.0 C 17.0 47.8 16.4 51.0 14.6 52.0 C 12.0 50.2 9.8 47.4 9.2 43.8 Z"
            fill={pal.barkRidgeL}
            opacity="0.72"
          />
          <path
            d="M 19.6 45.8 C 22.4 48.0 24.8 50.0 26.8 51.6 C 27.2 55.8 26.6 59.0 24.8 60.0 C 22.2 58.4 20.0 56.0 19.2 52.4 Z"
            fill={pal.barkRidgeL}
            opacity="0.76"
          />
          <path
            d="M 30.0 54.0 C 32.8 56.0 35.4 57.8 37.6 59.0 C 38.0 63.4 37.2 66.8 35.4 67.8 C 32.6 66.2 30.2 63.8 29.6 60.2 Z"
            fill={pal.barkRidgeL}
            opacity="0.78"
          />
          {/* Plump lit central apex bark lobe catching top-left light */}
          <path
            d="M 40.6 59.8 Q 44.0 60.8 47.4 59.8 C 47.8 64.4 47.0 69.2 44.0 70.4 C 41.0 69.2 40.2 64.4 40.6 59.8 Z"
            fill={pal.barkRidgeL}
            opacity="0.82"
          />
          {/* Right-front shaded soft bark lobes */}
          <path
            d="M 50.4 59.0 C 52.6 57.8 55.2 56.0 58.0 54.0 L 58.4 60.2 C 57.8 63.8 55.4 66.2 52.6 67.8 C 50.8 66.8 50.0 63.4 50.4 59.0 Z"
            fill={pal.barkRidgeR}
            opacity="0.68"
          />
          <path
            d="M 61.2 51.6 C 63.2 50.0 65.6 48.0 68.4 45.8 L 68.8 52.4 C 68.0 56.0 65.8 58.4 63.2 60.0 C 61.4 59.0 60.8 55.8 61.2 51.6 Z"
            fill={pal.barkRidgeR}
            opacity="0.65"
          />
          <path
            d="M 71.4 44.0 C 73.2 42.4 75.8 40.4 78.4 38.4 L 78.8 43.8 C 78.2 47.4 76.0 50.2 73.4 52.0 C 71.6 51.0 71.0 47.8 71.4 44.0 Z"
            fill={pal.barkRidgeR}
            opacity="0.62"
          />
          {/* Subtle organic tapered crevices rising softly from bottom scallops */}
          <path
            d="M 16.4 52.4 C 17.2 48.6 17.6 45.8 18.2 44.8 C 18.8 46.0 19.2 49.4 19.8 54.6 C 18.6 53.6 17.4 53.2 16.4 52.4 Z M 26.6 60.4 C 27.4 56.6 27.8 53.8 28.4 52.8 C 29.0 54.0 29.4 57.4 30.0 62.6 C 28.8 61.6 27.6 61.2 26.6 60.4 Z M 37.2 68.2 C 38.0 64.0 38.6 61.2 39.2 60.2 C 39.8 61.4 40.2 65.0 40.8 69.8 C 39.4 69.0 38.4 68.8 37.2 68.2 Z M 47.2 69.8 C 47.8 65.0 48.2 61.4 48.8 60.2 C 49.4 61.2 50.0 64.0 50.8 68.2 C 49.6 68.8 48.6 69.0 47.2 69.8 Z M 58.0 62.6 C 58.6 57.4 59.0 54.0 59.6 52.8 C 60.2 53.8 60.6 56.6 61.4 60.4 C 60.4 61.2 59.2 61.6 58.0 62.6 Z M 68.2 54.6 C 68.8 49.4 69.2 46.0 69.8 44.8 C 70.4 45.8 70.8 48.6 71.6 52.4 C 70.6 53.2 69.4 53.6 68.2 54.6 Z"
            fill={pal.barkCrevice}
            opacity="0.62"
          />
          {/* Continuous vertical ambient occlusion fading gently toward the grass */}
          <path d={SKIRT_FULL_PATH} fill={`url(#${uid}-skirt-v)`} />
        </g>
      ) : (
        <g fill="none" strokeLinecap="round">
          <path
            d="M 21.0 46.2 L 21.0 55.6 M 33.0 55.8 L 33.0 65.2 M 55.0 55.8 L 55.0 65.2 M 67.0 46.2 L 67.0 55.6"
            stroke="rgba(0, 0, 0, 0.22)"
            strokeWidth="1.2"
          />
          <path d={SKIRT_FULL_PATH} fill={`url(#${uid}-skirt-v)`} />
        </g>
      )}

      {/* Plump 4.2px outer bark collar wrapping ALL 4 edges — ZERO harsh dark outline */}
      <path
        d={TILE_OUTER_RIM_PATH}
        fill={`url(#${uid}-rim)`}
        stroke={
          isCompleted
            ? '#84c252'
            : pal.isStoneLike
              ? 'rgba(48, 56, 62, 0.28)'
              : 'none'
        }
        strokeWidth={isCompleted ? '1.6' : pal.isStoneLike ? '0.9' : '0'}
      />
      {/* Warm upper-left sunlit bevel along outer bark rim */}
      <path
        d="M 13.8 27.6 L 34.4 10.6 Q 44.0 3.0 53.6 10.6 L 74.2 27.6"
        fill="none"
        stroke={
          pal.isStoneLike
            ? 'rgba(255, 255, 255, 0.36)'
            : 'rgba(238, 202, 162, 0.32)'
        }
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Soft warm inner cambium transition ring (blends bark collar smoothly into cut wood) */}
      <path d={TILE_CAMBIUM_PATH} fill={cambiumColor} opacity="0.72" />

      {/* Plump cut-wood top face nestled smoothly inside the bark collar */}
      <path d={TILE_WOOD_TOP_PATH} fill={`url(#${uid}-wood)`} />

      {/* Gentle sunlit inner edge highlight */}
      <path
        d="M 16.0 29.0 L 35.4 13.2 Q 44.0 6.6 52.6 13.2 L 72.0 29.0"
        fill="none"
        stroke={
          pal.isStoneLike
            ? 'rgba(255, 255, 255, 0.5)'
            : isDarkChecker
              ? 'rgba(255, 232, 192, 0.24)'
              : 'rgba(255, 252, 232, 0.52)'
        }
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* Soft organic concentric wood growth rings OR carved stone facets */}
      {!pal.isStoneLike ? (
        <g fill="none" stroke={ringColor} strokeLinecap="round">
          <path d={TILE_RING_0} strokeWidth="1.4" opacity="0.34" />
          <path d={TILE_RING_1} strokeWidth="1.95" opacity="0.64" />
          <path d={TILE_RING_2} strokeWidth="1.8" opacity="0.62" />
          <path d={TILE_RING_3} strokeWidth="1.6" opacity="0.58" />
          <path d={TILE_RING_4} strokeWidth="1.4" opacity="0.5" />
        </g>
      ) : (
        <g>
          <path
            d={TILE_STONE_INSET}
            fill="none"
            stroke={ringColor}
            strokeWidth="1.1"
            opacity="0.52"
          />
          <line
            x1="27.5"
            y1="20.5"
            x2="60.5"
            y2="45.5"
            stroke={ringColor}
            strokeWidth="1.25"
            strokeLinecap="round"
            opacity="0.65"
          />
          <line
            x1="60.5"
            y1="20.5"
            x2="27.5"
            y2="45.5"
            stroke={ringColor}
            strokeWidth="1.25"
            strokeLinecap="round"
            opacity="0.65"
          />
          {isPreview && (
            <g>
              <g opacity="0.88">
                <circle cx="24.4" cy="40.8" r="2.6" fill="#417a2f" />
                <circle cx="27.6" cy="42.5" r="2.2" fill="#417a2f" />
                <circle cx="30.2" cy="43.2" r="1.7" fill="#528e3a" />
                <circle cx="24.6" cy="40.2" r="1.9" fill="#63a446" />
                <circle cx="27.7" cy="41.9" r="1.6" fill="#77bc55" />
              </g>
              <g opacity="0.86">
                <circle cx="60.6" cy="24.2" r="2.3" fill="#417a2f" />
                <circle cx="63.0" cy="25.8" r="1.9" fill="#528e3a" />
                <circle cx="58.2" cy="23.2" r="1.5" fill="#63a446" />
                <circle cx="60.8" cy="23.6" r="1.5" fill="#77bc55" />
              </g>
            </g>
          )}
        </g>
      )}

      {/* Razor-sharp vector numeral with warm cocoa rounded outline */}
      {label !== undefined && !isCurrent && (
        <g>
          {!isPreview && (
            <text
              x={CX}
              y={CY + 7.9}
              textAnchor="middle"
              fill="#3e2414"
              stroke="#3e2414"
              strokeWidth="4.6"
              strokeLinejoin="round"
              paintOrder="stroke"
              opacity="0.28"
              fontSize="20.5"
              fontWeight="900"
              fontFamily="var(--font-ui)"
            >
              {label}
            </text>
          )}
          <text
            x={CX}
            y={CY + 6.7}
            textAnchor="middle"
            fill={isPreview ? 'rgba(54, 62, 68, 0.72)' : '#ffffff'}
            stroke={isPreview ? 'rgba(255, 255, 255, 0.45)' : '#5a3923'}
            strokeWidth={isPreview ? '1.8' : '4.4'}
            strokeLinejoin="round"
            paintOrder="stroke"
            fontSize={isPreview ? '17.5' : '20.5'}
            fontWeight="900"
            fontFamily="var(--font-ui)"
          >
            {label}
          </text>
        </g>
      )}
    </svg>
  );
}

// ============================================================================
// ActivePathKnightSvg — Soft 3D Blender-finish pistachio-emerald OpenChess
// Knight (zero dark comic ink outline, plush Chess.com toy-piece lighting)
// ============================================================================

export function ActivePathKnightSvg({
  className = 'puzzle-knight-img',
}: {
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 76"
      width="62"
      height="74"
      aria-hidden="true"
    >
      <defs>
        {/* Soft matte-glossy 3D volume gradients matching Chess.com's green path piece */}
        <radialGradient id="oc-path-knight-head" cx="30%" cy="26%" r="74%">
          <stop offset="0%" stopColor="#b5df86" />
          <stop offset="40%" stopColor="#89ba5b" />
          <stop offset="80%" stopColor="#65943f" />
          <stop offset="100%" stopColor="#4c782d" />
        </radialGradient>
        <linearGradient
          id="oc-path-knight-base"
          x1="0.08"
          y1="0.08"
          x2="0.92"
          y2="0.92"
        >
          <stop offset="0%" stopColor="#9cc86c" />
          <stop offset="44%" stopColor="#77a94b" />
          <stop offset="82%" stopColor="#568434" />
          <stop offset="100%" stopColor="#689843" />
        </linearGradient>
        <linearGradient id="oc-path-knight-mane" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6d9d45" />
          <stop offset="100%" stopColor="#477129" />
        </linearGradient>
        <radialGradient id="oc-path-knight-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#452f14" stopOpacity="0.48" />
          <stop offset="62%" stopColor="#583d1b" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#6e5026" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft grounded pedestal shadow directly on the warm light wood bullseye */}
      <ellipse
        cx="32"
        cy="67.2"
        rx="24.5"
        ry="11.4"
        fill="url(#oc-path-knight-shadow)"
      />

      {/* Plump 3D sculpted circular Staunton pedestal base (no harsh dark ink stroke) */}
      <path
        d="M 12.6 57.4 C 12.6 52.0 21.3 48.0 32 48.0 C 42.7 48.0 51.4 52.0 51.4 57.4 L 51.4 62.6 C 51.4 68.0 42.7 72.0 32 72.0 C 21.3 72.0 12.6 68.0 12.6 62.6 Z"
        fill="url(#oc-path-knight-base)"
      />
      {/* Lower pedestal ambient shadow rim */}
      <path
        d="M 15.6 64.6 C 21.0 69.4 43.0 69.4 48.4 64.6"
        fill="none"
        stroke="#467028"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.58"
      />
      {/* Soft top collar bevel of base */}
      <ellipse cx="32" cy="56.0" rx="18.2" ry="7.6" fill="#90be62" />
      <ellipse
        cx="32"
        cy="55.4"
        rx="14.6"
        ry="5.8"
        fill="#689841"
        opacity="0.54"
      />
      <path
        d="M 17.0 54.8 Q 26 50.2 38.2 51.6"
        fill="none"
        stroke="#c0e593"
        strokeWidth="1.9"
        strokeLinecap="round"
        opacity="0.68"
      />

      {/* Soft sculpted back mane crest */}
      <path
        d="M 33.2 10.6 C 43.0 13.4 48.8 22.4 49.0 34.8 C 49.2 43.8 46.2 51.0 43.2 56.0 L 35.0 56.0 C 38.2 48.0 40.4 39.0 39.2 30.0 C 38.2 22.4 35.4 16.0 31.0 12.2 Z"
        fill="url(#oc-path-knight-mane)"
      />

      {/* Far ear peeking smoothly behind near ear */}
      <path
        d="M 29.4 12.6 L 33.0 7.6 C 34.0 6.5 35.6 7.6 35.2 9.4 L 33.6 14.0 Z"
        fill="#6e9e46"
      />

      {/* Main plush 3D sculpted Knight head, muzzle, chest & neck (zero cartoon stroke) */}
      <path
        d="M 21.4 55.8 C 21.4 48.0 24.2 41.6 29.8 35.6 C 26.2 35.2 22.8 36.6 18.6 39.4 C 15.8 41.2 12.6 39.6 12.0 36.6 C 11.4 33.8 13.0 31.0 15.6 28.4 L 23.6 20.0 C 24.0 17.2 25.0 13.8 26.8 10.4 C 28.0 8.4 30.4 8.8 31.2 11.2 L 32.0 13.4 C 39.6 14.8 45.4 21.8 46.0 32.4 C 46.6 42.0 43.6 49.8 41.6 56.0 C 37.8 58.6 25.6 58.6 21.4 55.8 Z"
        fill="url(#oc-path-knight-head)"
      />

      {/* Soft core shadow along lower jaw & right neck flank for true 3D roundness */}
      <path
        d="M 38.2 16.6 C 43.4 21.2 45.8 28.4 45.6 36.8 C 45.4 44.2 43.4 50.4 41.6 56.0 C 39.0 57.4 36.2 58.0 34.0 57.8 C 37.6 50.2 39.8 41.4 39.6 32.4 C 39.4 25.2 37.6 19.8 35.2 15.6 Z"
        fill="#4a772b"
        opacity="0.48"
      />
      <path
        d="M 16.6 38.4 C 20.6 35.8 25.2 34.4 29.8 35.6 C 27.6 38.0 25.8 40.6 24.4 43.4 C 24.8 39.8 25.6 38.2 27.0 36.8 C 23.6 36.8 20.4 38.2 16.6 39.6 Z"
        fill="#48742a"
        opacity="0.5"
      />

      {/* Plush matte-glossy top-left specular highlight along forehead, muzzle & chest */}
      <path
        d="M 15.0 34.0 C 16.8 30.0 21.4 25.0 25.6 20.6 C 26.6 17.4 27.6 14.4 28.8 12.2"
        fill="none"
        stroke="#c8eb9d"
        strokeWidth="2.9"
        strokeLinecap="round"
        opacity="0.7"
      />
      <ellipse
        cx="21.0"
        cy="30.2"
        rx="4.4"
        ry="2.3"
        transform="rotate(-38 21.0 30.2)"
        fill="#d0f0a8"
        opacity="0.42"
      />
      <path
        d="M 24.8 53.2 C 25.4 46.4 28.0 40.4 32.4 35.6"
        fill="none"
        stroke="#b5df86"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.52"
      />

      {/* Subtle sculpted eye & nostril indentations (soft shaded, not harsh black) */}
      <ellipse
        cx="24.2"
        cy="25.2"
        rx="2.1"
        ry="2.2"
        fill="#3a6121"
        opacity="0.86"
      />
      <circle cx="23.6" cy="24.5" r="0.75" fill="#ddf4be" />
      <circle cx="15.8" cy="35.4" r="1.15" fill="#467029" opacity="0.65" />
    </svg>
  );
}

// ============================================================================
// TierBadge — Rich 3D cel-shaded isometric jigsaw puzzle piece with wood bevel
// ============================================================================

const BADGE_TOP_PATH =
  'M 17.6 5.4 Q 19 4.4 20.4 5.3 L 23.6 7.4 C 24.4 7.9 24.8 7.5 24.6 6.7 C 24.3 5.2 26.0 4.1 27.9 4.9 C 29.8 5.7 30.2 7.8 28.8 9.0 C 28.0 9.6 28.1 10.3 28.9 10.9 L 33.4 13.9 Q 35.0 15.0 33.4 16.1 L 20.6 24.3 Q 19.0 25.3 17.4 24.3 L 4.6 16.1 Q 3.0 15.0 4.6 13.9 L 9.4 10.7 C 10.1 10.3 10.6 10.5 10.5 11.2 C 10.3 12.4 11.6 13.3 13.2 12.7 C 14.8 12.1 15.2 10.5 14.3 9.4 C 13.8 8.8 14.0 8.1 14.7 7.6 Z';

export function TierBadge({
  tier,
  level,
  size = 'md',
}: {
  tier: PuzzleTier;
  level?: number;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dim = size === 'sm' ? 32 : size === 'lg' ? 46 : 36;
  const uid = `oc-badge-${tier.id}-${size}`;
  const isWood = tier.id === 'wood';
  const topLight = isWood ? '#ecc27d' : tier.accentLight;
  const topMid = isWood ? '#cf9a55' : tier.accentLight;
  const topEdge = isWood ? '#9c6731' : tier.accent;
  const sideColor = isWood ? '#784820' : tier.accent;

  return (
    <span
      className={`puzzle-tier-badge tier-${tier.id} size-${size}`}
      style={
        {
          '--tier-accent': tier.accent,
          '--tier-light': tier.accentLight,
        } as CSSProperties
      }
      title={`${tier.name} Tier${level ? ` · Level ${level}` : ''}`}
    >
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 38 36"
        aria-hidden="true"
        className="puzzle-tier-emblem"
      >
        <defs>
          <linearGradient
            id={`${uid}-top`}
            x1="0.12"
            y1="0.08"
            x2="0.88"
            y2="0.92"
          >
            <stop offset="0%" stopColor={topLight} />
            <stop offset="56%" stopColor={topMid} />
            <stop offset="100%" stopColor={topEdge} />
          </linearGradient>
        </defs>

        <path
          d={BADGE_TOP_PATH}
          fill="rgba(16, 10, 4, 0.42)"
          transform="translate(0, 6.2)"
        />

        <path
          d="M 29.7 7.2 L 29.7 11.2 C 29.4 12.2 28.6 12.9 28.0 13.2 L 28.0 9.4 Z"
          fill={sideColor}
        />
        <path
          d="M 29.7 7.2 L 29.7 11.2 C 29.4 12.2 28.6 12.9 28.0 13.2 L 28.0 9.4 Z"
          fill="rgba(18, 9, 3, 0.46)"
        />

        <path
          d="M 3.8 14.8 L 3.8 19.8 Q 3.8 21.0 5.0 21.8 L 17.4 29.7 Q 18.2 30.2 19.0 30.2 L 19.0 24.9 L 4.6 16.1 Q 3.9 15.5 3.8 14.8 Z"
          fill={sideColor}
        />
        <path
          d="M 3.8 14.8 L 3.8 19.8 Q 3.8 21.0 5.0 21.8 L 17.4 29.7 Q 18.2 30.2 19.0 30.2 L 19.0 24.9 L 4.6 16.1 Q 3.9 15.5 3.8 14.8 Z"
          fill="rgba(18, 9, 3, 0.28)"
        />

        <path
          d="M 19.0 24.9 L 33.4 16.1 Q 34.1 15.5 34.2 14.8 L 34.2 19.8 Q 34.2 21.0 33.0 21.8 L 20.6 29.7 Q 19.8 30.2 19.0 30.2 Z"
          fill={sideColor}
        />
        <path
          d="M 19.0 24.9 L 33.4 16.1 Q 34.1 15.5 34.2 14.8 L 34.2 19.8 Q 34.2 21.0 33.0 21.8 L 20.6 29.7 Q 19.8 30.2 19.0 30.2 Z"
          fill="rgba(18, 9, 3, 0.52)"
        />

        <path
          d={BADGE_TOP_PATH}
          fill={`url(#${uid}-top)`}
          stroke={sideColor}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />

        <path
          d="M 19 7.6 L 30.2 14.8 L 19 22.0 L 7.8 14.8 Z"
          fill={topEdge}
          opacity="0.2"
        />
        <path
          d="M 7.8 14.8 L 19 7.6 L 30.2 14.8"
          fill="none"
          stroke="rgba(255, 250, 232, 0.56)"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 8.6 15.2 L 19 21.8 L 29.4 15.2"
          fill="none"
          stroke="rgba(24, 12, 4, 0.22)"
          strokeWidth="0.95"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {level !== undefined && (
          <text
            x="19"
            y="18.8"
            textAnchor="middle"
            fill="#ffffff"
            stroke="#2a1608"
            strokeWidth="3"
            strokeLinejoin="round"
            paintOrder="stroke"
            fontSize="12.5"
            fontWeight="900"
            fontFamily="var(--font-ui)"
          >
            {level}
          </text>
        )}
      </svg>
    </span>
  );
}
