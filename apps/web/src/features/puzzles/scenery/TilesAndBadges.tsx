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
// ActivePathKnightSvg — Plush 3D sculpted version of the iconic OpenChess logo
// Knight (3-tier Staunton pedestal, graceful S-neck with carved mane slashes,
// sleek angled muzzle, recessed almond eye, zero harsh dark cartoon outline)
// ============================================================================

export function ActivePathKnightSvg({
  className = 'puzzle-knight-img',
}: {
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 78"
      width="62"
      height="76"
      aria-hidden="true"
    >
      <defs>
        {/* Soft matte-glossy 3D shading faithful to OpenChess logo Knight */}
        <radialGradient id="oc-path-knight-head" cx="28%" cy="24%" r="76%">
          <stop offset="0%" stopColor="#b9e97e" />
          <stop offset="38%" stopColor="#90cb58" />
          <stop offset="76%" stopColor="#69a33f" />
          <stop offset="100%" stopColor="#4c802b" />
        </radialGradient>
        <linearGradient
          id="oc-path-knight-neck"
          x1="0.1"
          y1="0.15"
          x2="0.92"
          y2="0.85"
        >
          <stop offset="0%" stopColor="#9fd764" />
          <stop offset="48%" stopColor="#7eb94c" />
          <stop offset="86%" stopColor="#5a9234" />
          <stop offset="100%" stopColor="#4c7f2a" />
        </linearGradient>
        <linearGradient
          id="oc-path-knight-base"
          x1="0.06"
          y1="0.15"
          x2="0.94"
          y2="0.85"
        >
          <stop offset="0%" stopColor="#a7de6b" />
          <stop offset="36%" stopColor="#86c252" />
          <stop offset="78%" stopColor="#5e9637" />
          <stop offset="100%" stopColor="#6ea644" />
        </linearGradient>
        <linearGradient
          id="oc-path-knight-collar"
          x1="0.08"
          y1="0.1"
          x2="0.92"
          y2="0.9"
        >
          <stop offset="0%" stopColor="#b7e77c" />
          <stop offset="48%" stopColor="#8cc756" />
          <stop offset="100%" stopColor="#5c9335" />
        </linearGradient>
        <radialGradient id="oc-path-knight-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#442d12" stopOpacity="0.5" />
          <stop offset="62%" stopColor="#573b1a" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#6d4f25" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft warm pedestal shadow resting squarely on Tile 1's wood bullseye */}
      <ellipse
        cx="32.4"
        cy="69.2"
        rx="25.5"
        ry="11.2"
        fill="url(#oc-path-knight-shadow)"
      />

      {/* Tier 1 (bottom): Wide flared Staunton foot plinth */}
      <path
        d="M 10.6 64.2 C 10.6 59.8 20.2 56.6 32.0 56.6 C 43.8 56.6 53.4 59.8 53.4 64.2 L 53.4 66.8 C 53.4 71.2 43.8 74.4 32.0 74.4 C 20.2 74.4 10.6 71.2 10.6 66.8 Z"
        fill="url(#oc-path-knight-base)"
      />
      {/* Bottom foot underside bounce-shadow */}
      <path
        d="M 12.6 68.4 C 18.6 73.2 45.4 73.2 51.4 68.4"
        fill="none"
        stroke="#487928"
        strokeWidth="2.0"
        strokeLinecap="round"
        opacity="0.62"
      />
      {/* Left specular glint on bottom foot rim (signature OpenChess logo highlight) */}
      <path
        d="M 13.8 64.8 C 17.6 67.2 26.8 68.4 35.8 68.2"
        fill="none"
        stroke="#c4ee8b"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.62"
      />

      {/* Crisp recessed groove between foot & bell dome */}
      <path
        d="M 13.2 61.6 C 19.6 65.2 44.4 65.2 50.8 61.6"
        fill="none"
        stroke="#497b28"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.72"
      />

      {/* Tier 2 (middle): Plump curved Staunton bell dome */}
      <path
        d="M 12.8 61.0 C 13.0 55.6 17.2 52.0 20.8 50.6 L 43.2 50.6 C 46.8 52.0 51.0 55.6 51.2 61.0 C 45.6 64.6 18.4 64.6 12.8 61.0 Z"
        fill="url(#oc-path-knight-base)"
      />
      {/* Signature OpenChess logo rounded pale-lime highlight lobe on left bell flank */}
      <path
        d="M 15.8 59.4 C 16.4 55.8 19.4 54.0 22.8 54.4 C 26.2 54.8 28.4 57.0 27.6 59.8 C 26.8 61.4 17.6 61.4 15.8 59.4 Z"
        fill="#c2ec8a"
        opacity="0.58"
      />
      {/* Shaded right bell curve */}
      <path
        d="M 41.2 51.2 C 45.2 52.4 49.4 55.8 49.8 60.4 C 46.8 62.2 42.8 63.0 38.8 63.2 C 42.4 60.2 43.2 55.6 41.2 51.2 Z"
        fill="#4c7e2b"
        opacity="0.45"
      />

      {/* Crisp shadow groove directly beneath collar torus */}
      <path
        d="M 18.6 51.4 C 24.0 54.0 40.0 54.0 45.4 51.4"
        fill="none"
        stroke="#467626"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.75"
      />

      {/* Tier 3 (top pedestal): Rounded collar torus ring */}
      <path
        d="M 17.2 49.0 C 17.2 46.0 23.6 43.8 32.0 43.8 C 40.4 43.8 46.8 46.0 46.8 49.0 C 46.8 51.8 40.4 53.6 32.0 53.6 C 23.6 53.6 17.2 51.8 17.2 49.0 Z"
        fill="url(#oc-path-knight-collar)"
      />
      <path
        d="M 19.6 48.2 C 23.2 49.8 29.8 50.2 35.0 49.8"
        fill="none"
        stroke="#d0f49c"
        strokeWidth="2.0"
        strokeLinecap="round"
        opacity="0.68"
      />

      {/* Iconic OpenChess Logo Knight head, graceful S-neck, pointed ear & blunt-angled muzzle */}
      <path
        d="M 21.8 47.6 C 23.0 40.8 26.8 35.2 32.2 30.8 C 35.6 28.0 36.8 25.0 34.4 23.0 C 31.6 24.4 28.2 27.6 24.6 29.6 C 22.8 30.6 20.6 30.4 19.4 29.0 L 17.0 32.2 C 15.2 34.4 12.6 34.6 10.6 32.8 C 8.4 30.8 7.8 28.2 9.4 25.6 L 16.4 15.4 C 17.6 12.2 19.4 9.6 21.8 8.0 L 23.2 3.8 C 23.6 2.6 25.2 2.4 26.4 3.6 L 31.4 8.6 C 41.8 9.8 49.8 18.6 50.6 31.6 C 51.0 38.2 49.2 44.0 46.6 48.2 C 40.8 50.6 27.2 50.6 21.8 47.6 Z"
        fill="url(#oc-path-knight-head)"
      />

      {/* Right-flank volumetric core shadow along sweeping mane & back of neck */}
      <path
        d="M 32.8 9.2 C 42.4 10.8 49.6 19.2 50.4 31.6 C 50.8 38.0 49.0 43.8 46.4 48.0 C 43.2 49.2 39.6 49.6 36.8 49.6 C 40.8 43.0 43.6 35.4 43.4 27.4 C 43.2 19.2 39.2 12.6 32.8 9.2 Z"
        fill="url(#oc-path-knight-neck)"
        opacity="0.72"
      />
      <path
        d="M 38.8 11.4 C 45.6 15.0 50.0 22.4 50.4 31.8 C 50.8 38.2 49.0 43.8 46.4 48.0 C 44.4 48.8 42.4 49.2 40.6 49.2 C 44.6 42.0 46.4 34.4 45.6 26.2 C 44.8 19.4 42.2 14.4 38.8 11.4 Z"
        fill="#4d822b"
        opacity="0.52"
      />

      {/* Deep concave throat shadow under jaw (signature OpenChess logo contour!) */}
      <path
        d="M 19.4 29.0 C 21.8 29.8 25.4 28.4 29.6 25.0 C 32.4 22.6 34.4 20.6 36.2 18.6 C 38.6 21.2 38.6 25.4 35.8 29.2 C 33.4 32.4 29.8 34.8 26.8 37.8 C 29.2 33.4 32.0 30.2 33.8 27.6 C 35.0 25.8 34.8 24.0 33.2 23.6 C 29.8 25.4 26.0 28.6 22.4 30.4 C 20.8 31.0 19.8 30.4 19.4 29.0 Z"
        fill="#4e822b"
        opacity="0.62"
      />
      {/* Chin shadow along muzzle underside */}
      <path
        d="M 11.4 33.2 C 13.4 34.2 15.6 33.6 17.2 31.4 L 20.0 27.8 C 21.8 28.6 23.8 28.2 26.2 26.8 C 23.6 29.8 20.8 31.0 19.0 29.8 L 17.0 32.4 C 15.4 34.4 13.0 34.6 11.4 33.2 Z"
        fill="#578d33"
        opacity="0.55"
      />

      {/* Signature 4 carved diagonal dark-emerald mane notches along back arch (OpenChess logo!) */}
      <g fill="#467a26" opacity="0.72">
        <path d="M 45.6 17.2 L 42.2 20.8 L 43.2 22.0 L 46.8 18.8 Z" />
        <path d="M 48.2 22.6 L 43.6 27.0 L 44.6 28.4 L 49.2 24.4 Z" />
        <path d="M 49.8 28.6 L 44.2 33.8 L 45.0 35.2 L 50.4 30.6 Z" />
        <path d="M 50.0 35.2 L 44.2 40.4 L 44.8 41.8 L 49.8 37.4 Z" />
      </g>

      {/* Signature bright pale-lime specular highlight down ear, bridge of nose & chest */}
      <path
        d="M 24.4 4.8 C 25.0 7.0 25.4 8.6 24.2 10.6 C 21.6 13.8 19.8 16.6 18.6 19.2 L 12.2 28.2 C 11.0 29.8 10.4 28.6 11.2 26.8 L 17.6 16.4 C 19.0 13.0 20.8 10.4 23.0 8.6 Z"
        fill="#cef39a"
        opacity="0.72"
      />
      {/* Curved chest highlight sweep (signature OpenChess logo highlight!) */}
      <path
        d="M 24.8 46.2 C 26.4 41.2 29.6 36.8 33.8 33.0 C 31.8 38.2 29.8 42.4 28.6 46.4 C 27.2 47.0 25.8 46.8 24.8 46.2 Z"
        fill="#c5ee8e"
        opacity="0.62"
      />

      {/* Signature recessed carved almond eye of the OpenChess logo (zero cartoon black dot) */}
      <path
        d="M 22.4 17.8 C 23.6 14.8 27.2 13.8 29.6 15.2 C 28.4 17.8 25.2 19.0 22.4 17.8 Z"
        fill="#4d822b"
        opacity="0.92"
      />
      <path
        d="M 23.4 17.2 C 24.6 15.4 27.0 14.8 28.6 15.4"
        fill="none"
        stroke="#3e6c21"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Soft pedestal neck-seat seam */}
      <path
        d="M 21.4 47.4 C 26.8 49.8 41.0 49.8 46.6 47.6"
        fill="none"
        stroke="#4b7d2a"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.62"
      />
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
