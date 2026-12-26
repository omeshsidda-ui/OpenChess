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
  'M 26.0 10.8 Q 40 2.4 54.0 10.8 L 67.2 18.6 Q 81.2 27.0 67.2 35.4 L 54.0 43.2 Q 40 51.6 26.0 43.2 L 12.8 35.4 Q -1.2 27.0 12.8 18.6 Z';

const TILE_GLOW_PATH =
  'M 24.9 9.1 Q 40 -0.1 55.1 9.1 L 69.4 17.8 Q 84.5 27.0 69.4 36.2 L 55.1 44.9 Q 40 54.1 24.9 44.9 L 10.6 36.2 Q -4.5 27.0 10.6 17.8 Z';

const TILE_SHADOW_PATH =
  'M 25.0 23.1 Q 40 14.0 55.0 23.1 L 69.2 31.7 Q 84.2 40.8 69.2 49.9 L 55.0 58.5 Q 40 67.6 25.0 58.5 L 10.8 49.9 Q -4.2 40.8 10.8 31.7 Z';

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
      width="88"
      height="76"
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
            strokeWidth="4.6"
            opacity="0.32"
          />
          <path
            d={TILE_GLOW_PATH}
            fill="none"
            stroke="#d9ff7a"
            strokeWidth="2.4"
            opacity="0.95"
          />
        </g>
      )}

      {/* 3D extruded bark / stone side skirt (12px chunky drop) */}
      <path
        d="M 5.8 27.0 L 5.8 39.0 Q 5.8 43.2 12.8 47.4 L 26.0 55.2 Q 33.0 59.4 40.15 59.4 L 40.15 47.1 Q 33.0 47.4 26.0 43.2 L 12.8 35.4 Q 5.8 31.2 5.8 27.0 Z"
        fill={`url(#${uid}-barkL)`}
      />
      <path
        d="M 40.0 47.1 Q 47.0 47.4 54.0 43.2 L 67.2 35.4 Q 74.2 31.2 74.2 27.0 L 74.2 39.0 Q 74.2 43.2 67.2 47.4 L 54.0 55.2 Q 47.0 59.4 40.0 59.4 Z"
        fill={`url(#${uid}-barkR)`}
      />
      <path
        d="M 5.8 39.0 Q 5.8 43.2 12.8 47.4 L 26.0 55.2 Q 33.0 59.4 40.0 59.4 Q 47.0 59.4 54.0 55.2 L 67.2 47.4 Q 74.2 43.2 74.2 39.0"
        fill="none"
        stroke={pal.barkDark}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Skirt texture: organic curved bark grooves OR crisp stone bevel notches */}
      {!pal.isStoneLike ? (
        <g fill="none" strokeLinecap="round">
          {/* Upper collar highlight where cut wood overhangs bark */}
          <path
            d="M 7.8 30.4 Q 9.8 33.0 12.6 34.7 L 28.4 44.1 Q 33.8 47.2 38.6 47.5"
            stroke="rgba(255, 224, 172, 0.24)"
            strokeWidth="1.2"
          />
          <path
            d="M 41.4 47.5 Q 46.2 47.2 51.6 44.1 L 67.4 34.7 Q 70.2 33.0 72.2 30.4"
            stroke="rgba(255, 210, 150, 0.1)"
            strokeWidth="1.1"
          />
          {/* Organic curved bark grooves on sunlit left face */}
          <path
            d="M 9.2 33.0 Q 8.4 37.6 9.4 42.2"
            stroke={pal.barkDark}
            strokeWidth="1.7"
            opacity="0.74"
          />
          <path
            d="M 15.6 37.4 Q 16.5 42.2 15.3 47.0"
            stroke={pal.barkDark}
            strokeWidth="1.8"
            opacity="0.78"
          />
          <path
            d="M 17.4 38.4 Q 18.1 42.4 17.1 46.4"
            stroke="rgba(255, 216, 166, 0.18)"
            strokeWidth="1.1"
          />
          <path
            d="M 22.8 41.8 Q 21.9 46.6 23.1 51.4"
            stroke={pal.barkDark}
            strokeWidth="1.75"
            opacity="0.76"
          />
          <path
            d="M 30.2 46.0 Q 31.1 50.8 29.8 55.4"
            stroke={pal.barkDark}
            strokeWidth="1.75"
            opacity="0.76"
          />
          <path
            d="M 32.0 46.8 Q 32.7 51.0 31.8 55.0"
            stroke="rgba(255, 216, 166, 0.15)"
            strokeWidth="1.05"
          />
          <path
            d="M 36.4 48.1 Q 35.6 52.8 36.6 57.5"
            stroke={pal.barkDark}
            strokeWidth="1.65"
            opacity="0.72"
          />
          {/* Deep bark fissures on shaded right face */}
          <path
            d="M 45.4 47.8 Q 46.3 52.5 45.1 57.2"
            stroke="#1f0e04"
            strokeWidth="1.75"
            opacity="0.74"
          />
          <path
            d="M 53.6 44.0 Q 52.7 48.7 53.9 53.4"
            stroke="#1f0e04"
            strokeWidth="1.75"
            opacity="0.76"
          />
          <path
            d="M 61.6 39.2 Q 62.5 43.9 61.3 48.6"
            stroke="#1f0e04"
            strokeWidth="1.7"
            opacity="0.74"
          />
          <path
            d="M 69.2 34.2 Q 68.4 38.7 69.4 43.2"
            stroke="#1f0e04"
            strokeWidth="1.6"
            opacity="0.7"
          />
        </g>
      ) : (
        <g fill="none" strokeLinecap="round">
          {/* Crisp stone corner chamfers & chiseled skirt facets */}
          <path
            d="M 7.8 30.4 Q 9.8 33.0 12.6 34.7 L 28.4 44.1 Q 33.8 47.2 38.6 47.5"
            stroke="rgba(255, 255, 255, 0.28)"
            strokeWidth="1.2"
          />
          <path
            d="M 41.4 47.5 Q 46.2 47.2 51.6 44.1 L 67.4 34.7 Q 70.2 33.0 72.2 30.4"
            stroke="rgba(0, 0, 0, 0.22)"
            strokeWidth="1.2"
          />
          <path
            d="M 16.4 37.8 L 16.4 47.2"
            stroke="rgba(255, 255, 255, 0.16)"
            strokeWidth="1.2"
          />
          <path
            d="M 28.8 45.2 L 28.8 54.6"
            stroke="rgba(0, 0, 0, 0.2)"
            strokeWidth="1.2"
          />
          <path
            d="M 52.6 44.4 L 52.6 53.8"
            stroke="rgba(0, 0, 0, 0.34)"
            strokeWidth="1.3"
          />
          <path
            d="M 64.2 37.4 L 64.2 46.6"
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
        d="M 10.0 23.6 Q 11.2 21.6 13.0 20.6 L 28.6 11.3 Q 40 4.6 51.4 11.3 L 67.0 20.6 Q 68.8 21.6 70.0 23.6"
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
        d="M 10.4 30.6 Q 11.6 32.4 13.2 33.4 L 28.8 42.7 Q 40 49.2 51.2 42.7 L 66.8 33.4 Q 68.4 32.4 69.6 30.6"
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
            d="M 29.5 14.8 Q 40 8.4 50.6 14.9 L 60.5 20.8 Q 71.0 27.0 60.4 33.3 L 50.5 39.2 Q 40 45.6 29.4 39.1 L 19.6 33.2 Q 9.1 26.9 19.7 20.6 Z"
            strokeWidth="1.75"
            opacity={isDarkChecker ? 0.88 : 0.84}
          />
          {/* Middle organic ring */}
          <path
            d="M 32.6 18.7 Q 40 14.3 47.5 18.8 L 53.9 22.6 Q 61.2 27.0 53.8 31.4 L 47.4 35.3 Q 40 39.7 32.5 35.2 L 26.2 31.3 Q 18.8 27.0 26.3 22.5 Z"
            strokeWidth="1.55"
            opacity={isDarkChecker ? 0.84 : 0.8}
          />
          {/* Inner heartwood ring */}
          <path
            d="M 35.6 22.3 Q 40 19.7 44.4 22.3 L 47.8 24.4 Q 52.2 27.0 47.8 29.6 L 44.4 31.7 Q 40 34.3 35.6 31.7 L 32.2 29.6 Q 27.8 27.0 32.2 24.4 Z"
            strokeWidth="1.4"
            opacity={isDarkChecker ? 0.8 : 0.76}
          />
          {/* Pith core fleck */}
          <ellipse
            cx="40.0"
            cy="27.0"
            rx="3.8"
            ry="2.3"
            strokeWidth="1.25"
            opacity={isDarkChecker ? 0.7 : 0.65}
          />
          {/* Tiny wood-grain checks & rim notch */}
          <path
            d="M 59.8 36.2 Q 55.2 33.8 50.8 32.2"
            strokeWidth="1.25"
            opacity="0.72"
          />
          <path
            d="M 21.8 19.6 Q 25.8 21.5 29.2 23.2"
            strokeWidth="1.15"
            opacity="0.62"
          />
          <path
            d="M 61.6 36.9 Q 59.8 35.6 58.2 36.2"
            stroke={pal.barkDark}
            strokeWidth="1.35"
            opacity="0.72"
          />
        </g>
      ) : (
        <g>
          {/* Bevelled inner stone slab border with subtle corner notches */}
          <path
            d="M 29.6 12.6 Q 40 6.5 50.4 12.6 L 65.4 21.6 Q 74.0 27 65.4 32.4 L 50.4 41.4 Q 40 47.5 29.6 41.4 L 14.6 32.4 Q 6.0 27 14.6 21.6 Z"
            fill="none"
            stroke={ringColor}
            strokeWidth="1.05"
            opacity="0.48"
          />
          {/* Carved diagonal tile seams (dark groove + light bevel edge) */}
          <line
            x1="22.8"
            y1="16.8"
            x2="57.2"
            y2="37.2"
            stroke={ringColor}
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity="0.76"
          />
          <line
            x1="23.4"
            y1="16.2"
            x2="57.8"
            y2="36.6"
            stroke="rgba(255, 255, 255, 0.28)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          <line
            x1="57.2"
            y1="16.8"
            x2="22.8"
            y2="37.2"
            stroke={ringColor}
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity="0.76"
          />
          <line
            x1="57.8"
            y1="17.4"
            x2="23.4"
            y2="37.8"
            stroke="rgba(255, 255, 255, 0.24)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          {/* Subtle corner chip notches */}
          <path
            d="M 38.6 9.8 L 40 11.4 L 41.4 9.8"
            fill="none"
            stroke={ringColor}
            strokeWidth="1"
            opacity="0.6"
          />
          <path
            d="M 10.8 25.4 L 13.0 27.0 L 10.8 28.6"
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
                <circle cx="19.6" cy="34.8" r="2.7" fill="#3d782b" />
                <circle cx="22.8" cy="36.4" r="2.3" fill="#3d782b" />
                <circle cx="25.6" cy="37.2" r="1.8" fill="#4b8c35" />
                <circle cx="19.8" cy="34.2" r="2.0" fill="#5ca340" />
                <circle cx="22.9" cy="35.8" r="1.7" fill="#6fb84e" />
                <circle cx="20.2" cy="33.6" r="1.1" fill="#89cf61" />
              </g>
              {/* Upper-right moss cluster */}
              <g opacity="0.88">
                <circle cx="56.8" cy="19.6" r="2.4" fill="#3d782b" />
                <circle cx="59.4" cy="21.1" r="2.0" fill="#4b8c35" />
                <circle cx="54.2" cy="18.6" r="1.6" fill="#5ca340" />
                <circle cx="57.0" cy="19.0" r="1.6" fill="#6fb84e" />
                <circle cx="59.2" cy="20.5" r="1.1" fill="#89cf61" />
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
  const dim = size === 'sm' ? 32 : size === 'lg' ? 46 : 36;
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
          <linearGradient
            id={`${uid}-top`}
            x1="0.15"
            y1="0.1"
            x2="0.85"
            y2="0.9"
          >
            <stop offset="0%" stopColor={tier.accentLight} />
            <stop
              offset="65%"
              stopColor={tier.accentLight}
              stopOpacity="0.92"
            />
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
