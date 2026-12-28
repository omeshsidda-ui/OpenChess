import type { CSSProperties } from 'react';
import type { PuzzleTier } from '@/features/puzzles/puzzles';

export interface TileAccentPalette {
  lightTop: string;
  lightEdge: string;
  lightRing: string;
  darkTop: string;
  darkEdge: string;
  darkRing: string;
  bark: string;
  barkDark: string;
  isStoneLike?: boolean;
}

export const TILE_ACCENTS: Record<PuzzleTier['id'], TileAccentPalette> = {
  wood: {
    lightTop: '#f6de99',
    lightEdge: '#e6bf70',
    lightRing: '#c49145',
    darkTop: '#c79a61',
    darkEdge: '#ab7e46',
    darkRing: '#85592b',
    bark: '#664835',
    barkDark: '#472f20',
  },
  stone: {
    lightTop: '#dfe3e6',
    lightEdge: '#c2c8cd',
    lightRing: '#9fa7ae',
    darkTop: '#9ea6ad',
    darkEdge: '#7f8890',
    darkRing: '#626b73',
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
    bark: '#631224',
    barkDark: '#420916',
  },
};

// True 40.24° isometric rounded-diamond generator (ry / rx = 44 / 52 = 0.84615)
// Guarantees every stepping-stone facet sits 100% parallel to the meadow diamond grid.
function roundedIsoDiamond(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fillet = 0.23,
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

const CX = 42;
const CY = 32;
const RX = 36.8;
const RY = 31.14; // 36.8 * (44 / 52)
const BARK_DROP = 15.6;

const TILE_TOP_PATH = roundedIsoDiamond(CX, CY, RX, RY, 0.27);
const TILE_SHADOW_PATH = roundedIsoDiamond(
  CX + 0.5,
  CY + BARK_DROP + 3.0,
  RX + 1.8,
  RY + 1.5,
  0.29,
);
const TILE_RING_OUTER = roundedIsoDiamond(CX, CY, RX * 0.81, RY * 0.81, 0.28);
const TILE_RING_MID = roundedIsoDiamond(CX, CY, RX * 0.61, RY * 0.61, 0.3);
const TILE_RING_INNER = roundedIsoDiamond(CX, CY, RX * 0.41, RY * 0.41, 0.32);
const TILE_STONE_INSET = roundedIsoDiamond(CX, CY, RX * 0.84, RY * 0.84, 0.24);

// Left and right extruded 3D bark skirts matching the exact 40.24° lower diamond contour
const LEFT_SKIRT_PATH =
  'M 9.8 32.0 L 9.8 47.6 Q 9.8 51.4 14.3 55.2 L 32.1 70.3 Q 37.2 74.6 42.2 74.6 L 42.2 59.0 Q 37.2 59.0 32.1 54.7 L 14.3 39.6 Q 9.8 35.8 9.8 32.0 Z';
const RIGHT_SKIRT_PATH =
  'M 42.0 59.0 Q 46.8 59.0 51.9 54.7 L 69.7 39.6 Q 74.2 35.8 74.2 32.0 L 74.2 47.6 Q 74.2 51.4 69.7 55.2 L 51.9 70.3 Q 46.8 74.6 42.0 74.6 Z';
const BOTTOM_RIM_PATH =
  'M 9.8 47.6 Q 9.8 51.4 14.3 55.2 L 32.1 70.3 Q 37.2 74.6 42.0 74.6 Q 46.8 74.6 51.9 70.3 L 69.7 55.2 Q 74.2 51.4 74.2 47.6';

// 40.24° isometric wood-slice stepping stone (or carved stone block for Stone/Silver)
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
  const topCenter = isCurrent
    ? '#faf0b4'
    : isDarkChecker
      ? pal.darkTop
      : pal.lightTop;
  const topEdge = isCurrent
    ? '#ebd082'
    : isDarkChecker
      ? pal.darkEdge
      : pal.lightEdge;
  const ringColor = isDarkChecker ? pal.darkRing : pal.lightRing;
  const uid = `oc-tile-${tierId}-${isDarkChecker ? 'd' : 'l'}${isCurrent ? '-cur' : ''}`;

  const strokeColor = isCompleted
    ? '#82bf4d'
    : pal.isStoneLike
      ? ringColor
      : pal.bark;

  return (
    <svg
      className="puzzle-stone-svg"
      viewBox="0 0 84 82"
      width="84"
      height="82"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-top`} cx="44%" cy="40%" r="64%">
          <stop offset="0%" stopColor={topCenter} />
          <stop offset="68%" stopColor={topCenter} stopOpacity="0.97" />
          <stop offset="100%" stopColor={topEdge} />
        </radialGradient>
        <linearGradient id={`${uid}-barkL`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.bark} />
          <stop offset="100%" stopColor={pal.barkDark} />
        </linearGradient>
        <linearGradient id={`${uid}-barkR`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={pal.barkDark} />
          <stop offset="100%" stopColor="#26160d" />
        </linearGradient>
      </defs>

      {/* Soft grounded isometric drop shadow on the grass */}
      <path d={TILE_SHADOW_PATH} fill="rgba(12, 24, 10, 0.28)" />
      <path
        d={TILE_SHADOW_PATH}
        fill="rgba(12, 24, 10, 0.2)"
        transform="translate(0, -1.8)"
      />

      {/* 3D extruded bark / stone side skirt */}
      <path d={LEFT_SKIRT_PATH} fill={`url(#${uid}-barkL)`} />
      <path d={RIGHT_SKIRT_PATH} fill={`url(#${uid}-barkR)`} />
      <path
        d={BOTTOM_RIM_PATH}
        fill="none"
        stroke={pal.barkDark}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.82"
      />

      {/* Skirt texture: organic bark fissures OR crisp chiseled stone facets */}
      {!pal.isStoneLike ? (
        <g fill="none" strokeLinecap="round">
          {/* Subtle collar bevel under cut wood overhang */}
          <path
            d="M 12.2 35.8 L 34.4 54.6 Q 38.2 57.6 41.2 58.0"
            stroke="rgba(255, 226, 180, 0.2)"
            strokeWidth="1.2"
          />
          <path
            d="M 42.8 58.0 Q 45.8 57.6 49.6 54.6 L 71.8 35.8"
            stroke="rgba(255, 210, 155, 0.09)"
            strokeWidth="1.1"
          />
          {/* Left sunlit bark grooves */}
          <path
            d="M 14.5 39.2 Q 13.7 45.4 14.8 51.6"
            stroke={pal.barkDark}
            strokeWidth="1.75"
            opacity="0.72"
          />
          <path
            d="M 20.6 44.4 Q 21.5 50.8 20.2 57.0"
            stroke={pal.barkDark}
            strokeWidth="1.8"
            opacity="0.76"
          />
          <path
            d="M 22.6 46.0 Q 23.2 51.2 22.3 56.6"
            stroke="rgba(255, 216, 168, 0.16)"
            strokeWidth="1.1"
          />
          <path
            d="M 27.6 50.4 Q 26.8 56.8 27.9 63.0"
            stroke={pal.barkDark}
            strokeWidth="1.75"
            opacity="0.74"
          />
          <path
            d="M 34.4 56.0 Q 35.2 62.4 34.1 68.4"
            stroke={pal.barkDark}
            strokeWidth="1.8"
            opacity="0.76"
          />
          <path
            d="M 36.2 57.2 Q 36.8 62.6 36.0 68.0"
            stroke="rgba(255, 216, 168, 0.14)"
            strokeWidth="1.05"
          />
          <path
            d="M 39.5 58.6 Q 38.9 64.8 39.7 71.0"
            stroke={pal.barkDark}
            strokeWidth="1.65"
            opacity="0.7"
          />
          {/* Right shaded bark fissures */}
          <path
            d="M 46.5 57.8 Q 47.3 64.0 46.2 70.2"
            stroke="#24130a"
            strokeWidth="1.8"
            opacity="0.72"
          />
          <path
            d="M 54.0 52.8 Q 53.1 59.0 54.3 65.2"
            stroke="#24130a"
            strokeWidth="1.8"
            opacity="0.74"
          />
          <path
            d="M 61.6 46.6 Q 62.4 52.8 61.2 59.0"
            stroke="#24130a"
            strokeWidth="1.75"
            opacity="0.72"
          />
          <path
            d="M 68.8 40.4 Q 68.0 46.2 69.0 52.0"
            stroke="#24130a"
            strokeWidth="1.65"
            opacity="0.68"
          />
        </g>
      ) : (
        <g fill="none" strokeLinecap="round">
          <path
            d="M 12.2 35.8 L 34.4 54.6 Q 38.2 57.6 41.2 58.0"
            stroke="rgba(255, 255, 255, 0.28)"
            strokeWidth="1.2"
          />
          <path
            d="M 42.8 58.0 Q 45.8 57.6 49.6 54.6 L 71.8 35.8"
            stroke="rgba(0, 0, 0, 0.22)"
            strokeWidth="1.2"
          />
          <path
            d="M 21.0 44.8 L 21.0 56.8"
            stroke="rgba(255, 255, 255, 0.16)"
            strokeWidth="1.2"
          />
          <path
            d="M 32.4 54.4 L 32.4 66.4"
            stroke="rgba(0, 0, 0, 0.2)"
            strokeWidth="1.2"
          />
          <path
            d="M 53.8 53.0 L 53.8 65.0"
            stroke="rgba(0, 0, 0, 0.3)"
            strokeWidth="1.25"
          />
          <path
            d="M 64.6 43.8 L 64.6 55.6"
            stroke="rgba(255, 255, 255, 0.12)"
            strokeWidth="1.1"
          />
        </g>
      )}

      {/* Top 40.24° isometric diamond face */}
      <path
        d={TILE_TOP_PATH}
        fill={`url(#${uid}-top)`}
        stroke={strokeColor}
        strokeWidth={isCompleted ? '1.9' : '1.45'}
      />

      {/* Crisp upper-edge sunlit bevel & subtle lower lip */}
      <path
        d="M 14.0 27.4 L 34.2 10.2 Q 42.0 3.8 49.8 10.2 L 70.0 27.4"
        fill="none"
        stroke={
          pal.isStoneLike
            ? 'rgba(255, 255, 255, 0.56)'
            : isDarkChecker
              ? 'rgba(255, 238, 204, 0.34)'
              : 'rgba(255, 252, 234, 0.58)'
        }
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M 14.4 36.6 L 34.4 53.6 Q 42.0 59.8 49.6 53.6 L 69.6 36.6"
        fill="none"
        stroke="rgba(34, 18, 8, 0.16)"
        strokeWidth="1.15"
        strokeLinecap="round"
      />

      {/* Concentric organic wood growth rings OR bevelled stone slab carvings */}
      {!pal.isStoneLike ? (
        <g fill="none" stroke={ringColor} strokeLinecap="round">
          <path
            d={TILE_RING_OUTER}
            strokeWidth="1.7"
            opacity={isDarkChecker ? 0.84 : 0.78}
          />
          <path
            d={TILE_RING_MID}
            strokeWidth="1.5"
            opacity={isDarkChecker ? 0.8 : 0.74}
          />
          <path
            d={TILE_RING_INNER}
            strokeWidth="1.35"
            opacity={isDarkChecker ? 0.74 : 0.68}
          />
          <ellipse
            cx={CX}
            cy={CY}
            rx="4.4"
            ry="3.4"
            strokeWidth="1.2"
            opacity={isDarkChecker ? 0.65 : 0.6}
          />
          {/* Subtle wood-grain hairline checks */}
          <path
            d="M 61.5 41.5 Q 57.0 38.8 52.8 37.2"
            strokeWidth="1.2"
            opacity="0.65"
          />
          <path
            d="M 22.8 23.0 Q 27.0 25.0 30.6 26.8"
            strokeWidth="1.1"
            opacity="0.55"
          />
          {/* Tiny bark rim notch */}
          <path
            d="M 63.4 42.6 Q 61.5 41.2 59.8 41.8"
            stroke={pal.barkDark}
            strokeWidth="1.3"
            opacity="0.68"
          />
        </g>
      ) : (
        <g>
          <path
            d={TILE_STONE_INSET}
            fill="none"
            stroke={ringColor}
            strokeWidth="1.05"
            opacity="0.5"
          />
          <line
            x1="24.5"
            y1="19.0"
            x2="59.5"
            y2="45.0"
            stroke={ringColor}
            strokeWidth="1.25"
            strokeLinecap="round"
            opacity="0.7"
          />
          <line
            x1="25.2"
            y1="18.3"
            x2="60.2"
            y2="44.3"
            stroke="rgba(255, 255, 255, 0.28)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          <line
            x1="59.5"
            y1="19.0"
            x2="24.5"
            y2="45.0"
            stroke={ringColor}
            strokeWidth="1.25"
            strokeLinecap="round"
            opacity="0.7"
          />
          <line
            x1="60.2"
            y1="19.7"
            x2="25.2"
            y2="45.7"
            stroke="rgba(255, 255, 255, 0.22)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          {isPreview && (
            <g>
              <g opacity="0.88">
                <circle cx="22.4" cy="40.6" r="2.7" fill="#417a2f" />
                <circle cx="25.8" cy="42.4" r="2.3" fill="#417a2f" />
                <circle cx="28.6" cy="43.2" r="1.8" fill="#528e3a" />
                <circle cx="22.6" cy="40.0" r="2.0" fill="#63a446" />
                <circle cx="25.9" cy="41.8" r="1.7" fill="#77bc55" />
              </g>
              <g opacity="0.86">
                <circle cx="59.0" cy="23.4" r="2.4" fill="#417a2f" />
                <circle cx="61.6" cy="25.0" r="2.0" fill="#528e3a" />
                <circle cx="56.4" cy="22.4" r="1.6" fill="#63a446" />
                <circle cx="59.2" cy="22.8" r="1.6" fill="#77bc55" />
              </g>
            </g>
          )}
        </g>
      )}
    </svg>
  );
}

// ============================================================================
// ActivePathKnightSvg — Plush cel-shaded 3D emerald OpenChess Knight piece
// sitting cleanly grounded on the active stepping-stone tile (zero CSS filter)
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
      width="56"
      height="67"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="oc-path-knight-body"
          x1="0.12"
          y1="0.06"
          x2="0.88"
          y2="0.96"
        >
          <stop offset="0%" stopColor="#a9e266" />
          <stop offset="36%" stopColor="#77ba42" />
          <stop offset="76%" stopColor="#4f8b27" />
          <stop offset="100%" stopColor="#346317" />
        </linearGradient>
        <linearGradient
          id="oc-path-knight-base"
          x1="0.1"
          y1="0"
          x2="0.9"
          y2="1"
        >
          <stop offset="0%" stopColor="#8ed153" />
          <stop offset="50%" stopColor="#5e9d31" />
          <stop offset="100%" stopColor="#356518" />
        </linearGradient>
        <linearGradient id="oc-path-knight-mane" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5a982e" />
          <stop offset="100%" stopColor="#2c5712" />
        </linearGradient>
      </defs>

      {/* Soft grounded pedestal shadow directly on the wood tile face */}
      <ellipse
        cx="32"
        cy="66.5"
        rx="21"
        ry="9.5"
        fill="rgba(42, 24, 10, 0.36)"
      />
      <ellipse
        cx="32"
        cy="65.2"
        rx="17.5"
        ry="7.6"
        fill="rgba(26, 15, 6, 0.24)"
      />

      {/* Sculpted 3D circular pedestal base */}
      <path
        d="M 14.5 58.2 C 14.5 53.6 22.3 50.2 32 50.2 C 41.7 50.2 49.5 53.6 49.5 58.2 L 49.5 62.6 C 49.5 67.4 41.7 71.0 32 71.0 C 22.3 71.0 14.5 67.4 14.5 62.6 Z"
        fill="url(#oc-path-knight-base)"
        stroke="#2c5712"
        strokeWidth="1.4"
      />
      {/* Upper base bevel collar */}
      <ellipse
        cx="32"
        cy="56.4"
        rx="16.4"
        ry="6.6"
        fill="#82c44a"
        stroke="#366919"
        strokeWidth="1.2"
      />
      <path
        d="M 18.2 55.6 Q 26 51.8 36 52.6"
        fill="none"
        stroke="#c4f288"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Knight sculpted mane back crest */}
      <path
        d="M 33.5 11.2 C 42.5 13.8 48.2 22.4 48.6 34.4 C 48.8 43.2 46.2 50.6 43.2 55.8 L 35.5 55.8 C 38.4 48.0 40.4 39.2 39.2 30.2 C 38.2 22.6 35.4 16.4 31.2 12.6 Z"
        fill="url(#oc-path-knight-mane)"
      />

      {/* Knight main sculpted head, muzzle, chest & neck */}
      <path
        d="M 22.0 55.8 C 21.8 48.2 24.4 41.8 29.8 35.8 C 26.2 35.4 22.8 36.8 18.8 39.6 C 16.0 41.4 12.8 39.8 12.2 36.8 C 11.6 34.2 13.2 31.4 15.8 28.8 L 23.6 20.6 C 24.0 17.8 25.0 14.4 26.8 11.0 C 28.0 9.0 30.2 9.4 31.0 11.6 L 31.8 13.8 C 39.2 15.0 45.0 21.8 45.6 32.2 C 46.2 41.6 43.4 49.4 41.4 55.8 C 37.8 58.0 26.2 58.2 22.0 55.8 Z"
        fill="url(#oc-path-knight-body)"
        stroke="#2c5712"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Far ear peeking behind near ear */}
      <path
        d="M 29.5 12.6 L 32.8 7.8 C 33.8 6.8 35.2 7.8 34.8 9.6 L 33.4 14.0 Z"
        fill="#5f9f32"
        stroke="#2c5712"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />

      {/* Glossy sunlit shoulder, forehead & muzzle rim highlights */}
      <path
        d="M 15.6 34.4 C 17.2 30.6 21.6 25.8 25.6 21.6 C 26.6 18.4 27.6 15.4 28.8 13.2"
        fill="none"
        stroke="#cef69a"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path
        d="M 25.2 53.0 C 25.8 46.4 28.2 40.6 32.4 35.8"
        fill="none"
        stroke="#bdf080"
        strokeWidth="2.0"
        strokeLinecap="round"
        opacity="0.52"
      />

      {/* Expressive glossy eye & subtle nostril/jaw contour */}
      <ellipse cx="24.2" cy="25.6" rx="2.3" ry="2.5" fill="#23480e" />
      <circle cx="23.5" cy="24.8" r="0.85" fill="#e8ffcc" />
      <circle cx="16.2" cy="35.6" r="1.25" fill="#326015" opacity="0.8" />
      <path
        d="M 18.0 37.4 Q 23.6 34.2 30.0 33.8"
        fill="none"
        stroke="#366718"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />

      {/* Sculpted curved mane ridges */}
      <path
        d="M 35.6 17.8 C 39.8 21.2 42.2 27.2 42.4 34.6 M 37.2 24.4 C 40.4 28.2 41.8 34.0 41.2 41.2"
        fill="none"
        stroke="#356618"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.45"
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

        {/* Ground drop shadow */}
        <path
          d={BADGE_TOP_PATH}
          fill="rgba(16, 10, 4, 0.42)"
          transform="translate(0, 6.2)"
        />

        {/* 3D thickness under protruding top-right puzzle knob */}
        <path
          d="M 29.7 7.2 L 29.7 11.2 C 29.4 12.2 28.6 12.9 28.0 13.2 L 28.0 9.4 Z"
          fill={sideColor}
        />
        <path
          d="M 29.7 7.2 L 29.7 11.2 C 29.4 12.2 28.6 12.9 28.0 13.2 L 28.0 9.4 Z"
          fill="rgba(18, 9, 3, 0.46)"
        />

        {/* 3D extruded left & right skirt */}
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

        {/* Isometric jigsaw-puzzle top face */}
        <path
          d={BADGE_TOP_PATH}
          fill={`url(#${uid}-top)`}
          stroke={sideColor}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />

        {/* Inner specular bevel & recessed wood/stone grain */}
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

        {/* Centered bold dark-outlined numeral */}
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
