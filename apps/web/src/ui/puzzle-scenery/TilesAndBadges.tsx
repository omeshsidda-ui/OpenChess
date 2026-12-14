import type { CSSProperties } from 'react';
import type { PuzzleTier } from '../../puzzles';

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
    lightTop: '#f4dc9e',
    lightEdge: '#e5bd72',
    lightRing: '#c8934e',
    darkTop: '#bc854f',
    darkEdge: '#9e6937',
    darkRing: '#7e4d24',
    bark: '#633a1c',
    barkDark: '#472610',
  },
  stone: {
    lightTop: '#dce3e8',
    lightEdge: '#bcc6ce',
    lightRing: '#9ba6b0',
    darkTop: '#96a1aa',
    darkEdge: '#76818b',
    darkRing: '#5c666f',
    bark: '#566068',
    barkDark: '#3c454c',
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

const TILE_TOP_PATH =
  'M 36.8 9.2 Q 40 7.2 43.2 9.2 L 72.2 26.2 Q 75.2 28 72.2 29.8 L 43.2 46.8 Q 40 48.8 36.8 46.8 L 7.8 29.8 Q 4.8 28 7.8 26.2 Z';

const TILE_GLOW_PATH =
  'M 36.4 7.3 Q 40 5.1 43.6 7.3 L 74.2 25.3 Q 77.6 27.6 74.2 30.2 L 43.6 48.4 Q 40 50.6 36.4 48.4 L 5.8 30.2 Q 2.4 27.6 5.8 25.3 Z';

const TILE_SHADOW_PATH =
  'M 36.4 21.8 Q 40 19.6 43.6 21.8 L 74.4 39.8 Q 77.6 41.8 74.4 43.8 L 43.6 62.2 Q 40 64.4 36.4 62.2 L 5.6 43.8 Q 2.4 41.8 5.6 39.8 Z';

// Isometric diamond wood-slice stump (or carved stone block for Stone/Silver)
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
  const topCenter = isDarkChecker ? pal.darkTop : pal.lightTop;
  const topEdge = isDarkChecker ? pal.darkEdge : pal.lightEdge;
  const ringColor = isDarkChecker ? pal.darkRing : pal.lightRing;
  const uid = `oc-tile-${tierId}-${isDarkChecker ? 'd' : 'l'}`;

  const strokeColor = isCurrent
    ? '#fff5bd'
    : isCompleted
      ? '#8cd452'
      : pal.isStoneLike
        ? ringColor
        : pal.bark;

  return (
    <svg
      className="puzzle-stone-svg"
      viewBox="0 0 80 68"
      width="74"
      height="63"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-top`} cx="45%" cy="42%" r="62%">
          <stop offset="0%" stopColor={topCenter} />
          <stop offset="68%" stopColor={topCenter} stopOpacity="0.96" />
          <stop offset="100%" stopColor={topEdge} />
        </radialGradient>
        <linearGradient id={`${uid}-barkL`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.bark} />
          <stop offset="100%" stopColor={pal.barkDark} stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id={`${uid}-barkR`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={pal.barkDark} />
          <stop offset="100%" stopColor="#1b0d04" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      {/* Soft ground drop shadow */}
      <path d={TILE_SHADOW_PATH} fill="rgba(8, 14, 5, 0.28)" />
      <path
        d={TILE_SHADOW_PATH}
        fill="rgba(8, 14, 5, 0.22)"
        transform="translate(0, -1.6)"
      />

      {/* Active luminous soft green-gold glow rim */}
      {isCurrent && (
        <g>
          <path
            d={TILE_GLOW_PATH}
            fill="none"
            stroke="#d9ff7a"
            strokeWidth="5.6"
            opacity="0.3"
          />
          <path
            d={TILE_GLOW_PATH}
            fill="none"
            stroke="#d9ff7a"
            strokeWidth="2.5"
            opacity="0.95"
          />
        </g>
      )}

      {/* 3D extruded bark / stone side skirt */}
      <path
        d="M 5.8 28.2 L 5.8 38.8 Q 5.8 40.4 7.8 41.6 L 36.8 58.6 Q 38.4 59.6 40 59.7 L 40 48.3 L 7.8 29.8 Q 6.1 28.9 5.8 28.2 Z"
        fill={`url(#${uid}-barkL)`}
      />
      <path
        d="M 40 48.3 L 72.2 29.8 Q 73.9 28.9 74.2 28.2 L 74.2 38.8 Q 74.2 40.4 72.2 41.6 L 43.2 58.6 Q 41.6 59.6 40 59.7 Z"
        fill={`url(#${uid}-barkR)`}
      />

      {/* Skirt texture: organic curved bark grooves OR crisp stone bevel notches */}
      {!pal.isStoneLike ? (
        <g fill="none" strokeLinecap="round">
          {/* Upper collar highlight where cut wood overhangs bark */}
          <path
            d="M 7.2 30.8 L 38.5 49.2"
            stroke="rgba(255, 224, 172, 0.24)"
            strokeWidth="1.2"
          />
          <path
            d="M 41.5 49.2 L 72.6 30.8"
            stroke="rgba(255, 210, 150, 0.1)"
            strokeWidth="1.1"
          />
          {/* Organic curved bark grooves on sunlit left face */}
          <path
            d="M 11.4 33.4 Q 10.6 37.8 11.6 41.8"
            stroke={pal.barkDark}
            strokeWidth="1.5"
            opacity="0.72"
          />
          <path
            d="M 18.8 37.6 Q 19.6 42.2 18.4 46.2"
            stroke={pal.barkDark}
            strokeWidth="1.6"
            opacity="0.76"
          />
          <path
            d="M 20.4 38.6 Q 21.1 42.4 20.2 45.8"
            stroke="rgba(255, 216, 166, 0.16)"
            strokeWidth="1"
          />
          <path
            d="M 27.2 42.6 Q 26.4 47.0 27.6 51.2"
            stroke={pal.barkDark}
            strokeWidth="1.5"
            opacity="0.74"
          />
          <path
            d="M 34.4 46.8 Q 35.1 51.4 34.0 55.4"
            stroke={pal.barkDark}
            strokeWidth="1.5"
            opacity="0.72"
          />
          {/* Deep bark fissures on shaded right face */}
          <path
            d="M 47.6 45.8 Q 48.4 50.2 47.2 54.4"
            stroke="#1f0e04"
            strokeWidth="1.5"
            opacity="0.72"
          />
          <path
            d="M 55.8 40.8 Q 54.9 45.2 56.0 49.2"
            stroke="#1f0e04"
            strokeWidth="1.5"
            opacity="0.74"
          />
          <path
            d="M 64.6 35.6 Q 65.4 39.8 64.2 44.0"
            stroke="#1f0e04"
            strokeWidth="1.4"
            opacity="0.7"
          />
        </g>
      ) : (
        <g fill="none" strokeLinecap="round">
          {/* Crisp stone corner chamfers & chiseled skirt facets */}
          <path
            d="M 7.2 30.8 L 38.8 49.2"
            stroke="rgba(255, 255, 255, 0.28)"
            strokeWidth="1.2"
          />
          <path
            d="M 41.2 49.2 L 72.8 30.8"
            stroke="rgba(0, 0, 0, 0.22)"
            strokeWidth="1.2"
          />
          <path
            d="M 18.2 37.4 L 18.2 45.4"
            stroke="rgba(255, 255, 255, 0.16)"
            strokeWidth="1.2"
          />
          <path
            d="M 29.4 44.0 L 29.4 51.8"
            stroke="rgba(0, 0, 0, 0.2)"
            strokeWidth="1.2"
          />
          <path
            d="M 52.6 42.8 L 52.6 50.6"
            stroke="rgba(0, 0, 0, 0.34)"
            strokeWidth="1.3"
          />
          <path
            d="M 63.2 36.6 L 63.2 44.0"
            stroke="rgba(255, 255, 255, 0.12)"
            strokeWidth="1.1"
          />
        </g>
      )}

      {/* Top isometric face */}
      <path
        d={TILE_TOP_PATH}
        fill={`url(#${uid}-top)`}
        stroke={strokeColor}
        strokeWidth={isCurrent ? '2.1' : '1.45'}
      />

      {/* Top-edge specular highlight & subtle lower bevel */}
      <path
        d="M 9.6 26.8 L 37.2 10.6 Q 40 8.9 42.8 10.6 L 70.4 26.8"
        fill="none"
        stroke={
          pal.isStoneLike
            ? 'rgba(255, 255, 255, 0.56)'
            : isDarkChecker
              ? 'rgba(255, 236, 200, 0.34)'
              : 'rgba(255, 250, 230, 0.52)'
        }
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M 10.4 29.4 L 37.2 45.2 Q 40 46.8 42.8 45.2 L 69.6 29.4"
        fill="none"
        stroke="rgba(30, 14, 4, 0.14)"
        strokeWidth="1.1"
        strokeLinecap="round"
      />

      {/* Organic curved wood growth rings OR bevelled stone slab details */}
      {!pal.isStoneLike ? (
        <g fill="none" stroke={ringColor} strokeLinecap="round">
          {/* Outer organic ring */}
          <path
            d="M 40 12.2 C 50.5 12.4 64.2 20.2 65.4 27.6 C 66.5 34.4 51.8 43.2 40.4 43.6 C 29.2 43.9 14.8 35.6 14.4 28.2 C 14.0 21.0 28.6 12.0 40 12.2 Z"
            strokeWidth="1.35"
            opacity="0.72"
          />
          {/* Middle organic ring */}
          <path
            d="M 40.3 17.4 C 48.2 17.6 56.6 22.8 57.1 27.9 C 57.6 32.8 48.6 38.4 39.8 38.6 C 31.2 38.8 22.8 33.4 22.6 28.1 C 22.4 22.8 31.8 17.2 40.3 17.4 Z"
            strokeWidth="1.2"
            opacity="0.7"
          />
          {/* Inner heartwood ring */}
          <path
            d="M 40.2 22.3 C 44.8 22.4 49.4 25.0 49.6 28.0 C 49.8 30.8 44.9 33.6 40.0 33.7 C 35.2 33.8 30.6 31.0 30.5 28.0 C 30.4 25.1 35.4 22.2 40.2 22.3 Z"
            strokeWidth="1.15"
            opacity="0.68"
          />
          {/* Pith core fleck */}
          <ellipse
            cx="40.1"
            cy="28"
            rx="3.4"
            ry="2.1"
            strokeWidth="1"
            opacity="0.52"
          />
          {/* Tiny wood-grain checks & rim notch */}
          <path
            d="M 58.6 35.4 Q 54.4 33.8 50.8 32.8"
            strokeWidth="1.15"
            opacity="0.72"
          />
          <path
            d="M 22.8 21.6 Q 26.4 23.0 29.0 24.3"
            strokeWidth="1"
            opacity="0.58"
          />
          <path
            d="M 60.2 36.2 Q 58.6 35.0 57.2 35.6"
            stroke={pal.barkDark}
            strokeWidth="1.25"
            opacity="0.65"
          />
        </g>
      ) : (
        <g>
          {/* Bevelled inner stone slab border with subtle corner notches */}
          <path
            d="M 37.6 12.6 L 42.4 12.6 L 65.2 26.2 L 65.2 29.8 L 42.4 43.4 L 37.6 43.4 L 14.8 29.8 L 14.8 26.2 Z"
            fill="none"
            stroke={ringColor}
            strokeWidth="1.05"
            opacity="0.48"
          />
          {/* Carved diagonal tile seams (dark groove + light bevel edge) */}
          <line
            x1="22.8"
            y1="17.8"
            x2="57.2"
            y2="38.2"
            stroke={ringColor}
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity="0.76"
          />
          <line
            x1="23.4"
            y1="17.2"
            x2="57.8"
            y2="37.6"
            stroke="rgba(255, 255, 255, 0.28)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          <line
            x1="57.2"
            y1="17.8"
            x2="22.8"
            y2="38.2"
            stroke={ringColor}
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity="0.76"
          />
          <line
            x1="57.8"
            y1="18.4"
            x2="23.4"
            y2="38.8"
            stroke="rgba(255, 255, 255, 0.24)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          {/* Subtle corner chip notches */}
          <path
            d="M 38.6 10.6 L 40 12.2 L 41.4 10.6"
            fill="none"
            stroke={ringColor}
            strokeWidth="1"
            opacity="0.6"
          />
          <path
            d="M 11.4 26.4 L 13.6 28.0 L 11.4 29.6"
            fill="none"
            stroke={ringColor}
            strokeWidth="1"
            opacity="0.55"
          />

          {/* Lush layered moss tufts on preview stone blocks */}
          {isPreview && (
            <g>
              {/* Lower-left moss cluster */}
              <g opacity="0.9">
                <circle cx="19.6" cy="35.6" r="2.7" fill="#3d782b" />
                <circle cx="22.8" cy="37.2" r="2.3" fill="#3d782b" />
                <circle cx="25.6" cy="38.0" r="1.8" fill="#4b8c35" />
                <circle cx="19.8" cy="35.0" r="2.0" fill="#5ca340" />
                <circle cx="22.9" cy="36.6" r="1.7" fill="#6fb84e" />
                <circle cx="20.2" cy="34.4" r="1.1" fill="#89cf61" />
              </g>
              {/* Upper-right moss cluster */}
              <g opacity="0.88">
                <circle cx="56.8" cy="20.4" r="2.4" fill="#3d782b" />
                <circle cx="59.4" cy="21.9" r="2.0" fill="#4b8c35" />
                <circle cx="54.2" cy="19.4" r="1.6" fill="#5ca340" />
                <circle cx="57.0" cy="19.8" r="1.6" fill="#6fb84e" />
                <circle cx="59.2" cy="21.3" r="1.1" fill="#89cf61" />
              </g>
            </g>
          )}
        </g>
      )}
    </svg>
  );
}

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
  const dim = size === 'sm' ? 28 : size === 'lg' ? 42 : 34;
  const uid = `oc-badge-${tier.id}`;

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
          <linearGradient id={`${uid}-top`} x1="0.15" y1="0.1" x2="0.85" y2="0.9">
            <stop offset="0%" stopColor={tier.accentLight} />
            <stop offset="65%" stopColor={tier.accentLight} stopOpacity="0.92" />
            <stop offset="100%" stopColor={tier.accent} />
          </linearGradient>
        </defs>

        {/* Ground drop shadow */}
        <path
          d={BADGE_TOP_PATH}
          fill="rgba(22, 11, 4, 0.42)"
          transform="translate(0, 6.2)"
        />

        {/* 3D thickness under protruding top-right puzzle knob */}
        <path
          d="M 29.7 7.2 L 29.7 10.8 C 29.4 11.8 28.6 12.5 28.0 12.8 L 28.0 9.4 Z"
          fill={tier.accent}
        />
        <path
          d="M 29.7 7.2 L 29.7 10.8 C 29.4 11.8 28.6 12.5 28.0 12.8 L 28.0 9.4 Z"
          fill="rgba(18, 9, 3, 0.52)"
        />

        {/* 3D extruded left & right skirt */}
        <path
          d="M 3.8 14.8 L 3.8 19.4 Q 3.8 20.6 5.0 21.4 L 17.4 29.3 Q 18.2 29.8 19.0 29.8 L 19.0 24.9 L 4.6 16.1 Q 3.9 15.5 3.8 14.8 Z"
          fill={tier.accent}
        />
        <path
          d="M 3.8 14.8 L 3.8 19.4 Q 3.8 20.6 5.0 21.4 L 17.4 29.3 Q 18.2 29.8 19.0 29.8 L 19.0 24.9 L 4.6 16.1 Q 3.9 15.5 3.8 14.8 Z"
          fill="rgba(18, 9, 3, 0.36)"
        />

        <path
          d="M 19.0 24.9 L 33.4 16.1 Q 34.1 15.5 34.2 14.8 L 34.2 19.4 Q 34.2 20.6 33.0 21.4 L 20.6 29.3 Q 19.8 29.8 19.0 29.8 Z"
          fill={tier.accent}
        />
        <path
          d="M 19.0 24.9 L 33.4 16.1 Q 34.1 15.5 34.2 14.8 L 34.2 19.4 Q 34.2 20.6 33.0 21.4 L 20.6 29.3 Q 19.8 29.8 19.0 29.8 Z"
          fill="rgba(18, 9, 3, 0.56)"
        />

        {/* Isometric jigsaw-puzzle top face */}
        <path
          d={BADGE_TOP_PATH}
          fill={`url(#${uid}-top)`}
          stroke={tier.accent}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />

        {/* Inner specular bevel & recessed emblem diamond */}
        <path
          d="M 19 7.6 L 30.2 14.8 L 19 22.0 L 7.8 14.8 Z"
          fill={tier.accent}
          opacity="0.22"
        />
        <path
          d="M 7.8 14.8 L 19 7.6 L 30.2 14.8"
          fill="none"
          stroke="rgba(255, 255, 255, 0.48)"
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 8.6 15.2 L 19 21.8 L 29.4 15.2"
          fill="none"
          stroke="rgba(20, 10, 3, 0.2)"
          strokeWidth="0.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Centered bold dark-outlined numeral */}
        {level !== undefined && (
          <text
            x="19"
            y="18.6"
            textAnchor="middle"
            fill="#ffffff"
            stroke="#241206"
            strokeWidth="2.8"
            strokeLinejoin="round"
            paintOrder="stroke"
            fontSize="12"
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
