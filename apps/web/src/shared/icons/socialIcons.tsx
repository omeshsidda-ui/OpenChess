import { useId } from 'react';
import '@/shared/styles/icon-motion.css';
import type { IconProps } from './types';

export type StreakFlameTier =
  'dormant' | 'ember' | 'blaze' | 'radiant' | 'master';

export function getStreakFlameTier(
  streak?: number,
  active?: boolean,
): StreakFlameTier {
  if (typeof streak === 'number' && Number.isFinite(streak)) {
    if (streak <= 0) return 'dormant';
    if (streak <= 2) return 'ember';
    if (streak <= 6) return 'blaze';
    if (streak <= 13) return 'radiant';
    return 'master';
  }
  return active ? 'blaze' : 'dormant';
}

interface FlamePalette {
  outer: readonly [string, string, string];
  inner: readonly [string, string, string];
  rimOpacity: string;
  spark?: string;
}

const STREAK_FLAME_PALETTES: Record<StreakFlameTier, FlamePalette> = {
  dormant: {
    outer: ['#c8c6c0', '#8a8882', '#52504c'],
    inner: ['#faf9f5', '#dfddd7', '#a8a6a0'],
    rimOpacity: '0.45',
  },
  ember: {
    outer: ['#ffc670', '#e66c1c', '#a62f0b'],
    inner: ['#fff8d6', '#ffcf70', '#f07b22'],
    rimOpacity: '0.56',
  },
  blaze: {
    outer: ['#ffd85c', '#f97f1a', '#c9380c'],
    inner: ['#ffffff', '#fff08a', '#ff9d2e'],
    rimOpacity: '0.64',
  },
  radiant: {
    outer: ['#fff5a6', '#ffc226', '#df6608'],
    inner: ['#ffffff', '#fff9c4', '#ffd038'],
    rimOpacity: '0.76',
    spark: '#ffe875',
  },
  master: {
    outer: ['#e3f9ff', '#52c8ff', '#1c5ed9'],
    inner: ['#ffffff', '#d4f6ff', '#6fd7ff'],
    rimOpacity: '0.86',
    spark: '#bdf2ff',
  },
};

/**
 * Evolving 3D streak droplet-flame across 5 milestone tiers:
 * - 0 (`dormant`): brushed silver
 * - 1–2 (`ember`): warm amber-copper
 * - 3–6 (`blaze`): bright orange-gold
 * - 7–13 (`radiant`): radiant sun-gold with rising sparks
 * - 14+ (`master`): incandescent blue-white master flame with plasma wisps
 */
export function StreakFlameIcon({
  active = false,
  streak,
  size = 20,
  className,
}: {
  active?: boolean;
  streak?: number;
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const tier = getStreakFlameTier(streak, active);
  const pal = STREAK_FLAME_PALETTES[tier];
  const isLit = tier !== 'dormant';
  const isIntense = tier === 'radiant' || tier === 'master';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={className}
      data-streak-tier={tier}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${uid}-sf-${tier}-outer`}
          x1="0.2"
          y1="0.04"
          x2="0.82"
          y2="0.98"
        >
          <stop offset="0%" stopColor={pal.outer[0]} />
          <stop offset="48%" stopColor={pal.outer[1]} />
          <stop offset="100%" stopColor={pal.outer[2]} />
        </linearGradient>
        <radialGradient
          id={`${uid}-sf-${tier}-inner`}
          cx="0.45"
          cy="0.65"
          r="0.62"
        >
          <stop offset="0%" stopColor={pal.inner[0]} />
          <stop offset="52%" stopColor={pal.inner[1]} />
          <stop offset="100%" stopColor={pal.inner[2]} />
        </radialGradient>
      </defs>
      {/* Subtle crown aura & rising sparks for radiant (7+) and master (14+) tiers */}
      {pal.spark && (
        <g aria-hidden="true">
          <circle
            className="oc-streak-flame-spark"
            cx="8.4"
            cy="7.6"
            r={tier === 'master' ? '1.65' : '1.35'}
            fill={pal.spark}
          />
          <circle
            className="oc-streak-flame-spark is-delayed"
            cx="24.2"
            cy="8.4"
            r={tier === 'master' ? '1.45' : '1.15'}
            fill={pal.spark}
          />
          {tier === 'master' && (
            <path
              className="oc-streak-flame-spark"
              d="M 16.5 0.8 L 17.6 3.1 L 16.5 4.4 L 15.4 3.1 Z"
              fill="#ffffff"
            />
          )}
        </g>
      )}
      {/* Sculpted outer flame silhouette */}
      <path
        d="M 16.5 2 C 19 7.8 25.6 12.2 25.6 19.6 C 25.6 25.4 21.2 29.8 16 29.8 C 10.8 29.8 6.4 25.4 6.4 19.6 C 6.4 15.2 8.8 11.8 11.4 9.2 C 11.2 12.2 12.5 13.8 13.9 14.1 C 12.6 10.4 13.8 5.8 16.5 2 Z"
        fill={`url(#${uid}-sf-${tier}-outer)`}
      />
      {/* Luminous inner 3D core with subtle GPU micro-flicker when active */}
      <path
        className={
          isLit
            ? `oc-streak-flame-inner${isIntense ? ' is-intense' : ''}`
            : undefined
        }
        d="M 16.2 13.4 C 18.8 17 21.2 19.6 21.2 23 C 21.2 26 18.9 28 16 28 C 13.1 28 10.8 26 10.8 23 C 10.8 20 13 17.4 16.2 13.4 Z"
        fill={`url(#${uid}-sf-${tier}-inner)`}
      />
      {/* Crisp top-left specular rim highlight */}
      <path
        d="M 9.6 21.5 C 8.6 18.8 9.2 15.8 10.6 13.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity={pal.rimOpacity}
      />
    </svg>
  );
}

/** High-resolution 3D magnifying glass with shaded sapphire lens & portrait (Find Friends). */
export function FindFriendsIcon({ size = 72, className }: IconProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${uid}-ring`}
          x1="0.1"
          y1="0.06"
          x2="0.9"
          y2="0.94"
        >
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#cfdce8" />
          <stop offset="100%" stopColor="#899bad" />
        </linearGradient>
        <radialGradient id={`${uid}-lens`} cx="0.34" cy="0.28" r="0.76">
          <stop offset="0%" stopColor="#a8d1f7" />
          <stop offset="52%" stopColor="#6596c7" />
          <stop offset="100%" stopColor="#3c6691" />
        </radialGradient>
        <linearGradient
          id={`${uid}-handle`}
          x1="0.1"
          y1="0.1"
          x2="0.9"
          y2="0.9"
        >
          <stop offset="0%" stopColor="#c2cdd8" />
          <stop offset="55%" stopColor="#8895a3" />
          <stop offset="100%" stopColor="#58636e" />
        </linearGradient>
        <clipPath id={`${uid}-lens-clip`}>
          <circle cx="27.5" cy="27.5" r="15.8" />
        </clipPath>
      </defs>
      {/* Ambient shadow */}
      <ellipse
        cx="32"
        cy="57.5"
        rx="18.5"
        ry="3.6"
        fill="#000000"
        opacity="0.22"
      />
      {/* Handle shadow + metallic grip */}
      <path
        d="M 40.5 40.5 L 54.8 54.8"
        stroke="#3e464f"
        strokeWidth="10.2"
        strokeLinecap="round"
        transform="translate(0, 1.5)"
        opacity="0.55"
      />
      <path
        d="M 40.5 40.5 L 54 54"
        stroke={`url(#${uid}-handle)`}
        strokeWidth="8.2"
        strokeLinecap="round"
      />
      <path
        d="M 42 39.2 L 52.2 49.4"
        stroke="#eef5fc"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.65"
      />
      {/* Outer metallic 3D bezel */}
      <circle cx="27.5" cy="29.8" r="20.6" fill="#6f7e8e" />
      <circle cx="27.5" cy="27.5" r="20.6" fill={`url(#${uid}-ring)`} />
      {/* Glossy outer bezel rim highlight */}
      <path
        d="M 11.8 20 A 18.2 18.2 0 0 1 35 10.2"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.82"
      />
      {/* Sapphire blue glass lens */}
      <circle cx="27.5" cy="27.5" r="16.4" fill="#3e5e80" />
      <circle cx="27.5" cy="27.5" r="15.6" fill={`url(#${uid}-lens)`} />
      {/* Shaded user portrait inside lens */}
      <g clipPath={`url(#${uid}-lens-clip)`}>
        <circle cx="27.5" cy="23.2" r="5.9" fill="#2c4b6e" />
        <path d="M 14 44.5 C 15.5 33.2 39.5 33.2 41 44.5 Z" fill="#2c4b6e" />
        {/* Diagonal glass sheen */}
        <path
          d="M 10.5 22 L 26 6.5 L 34.5 6.5 L 10.5 30.5 Z"
          fill="#ffffff"
          opacity="0.26"
        />
      </g>
    </svg>
  );
}

/**
 * Sculpted 3D hand arching over and gripping an ivory Staunton pawn
 * (Play sidebar, Play Online flyout, Play Hub hero & Friends Challenge card).
 */
export function ChallengeHandPawnIcon({ size = 72, className }: IconProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${uid}-ivory`}
          x1="0.14"
          y1="0.06"
          x2="0.88"
          y2="0.94"
        >
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="52%" stopColor="#efeee2" />
          <stop offset="100%" stopColor="#c4c0b0" />
        </linearGradient>
        <linearGradient
          id={`${uid}-hand`}
          x1="0.12"
          y1="0.05"
          x2="0.88"
          y2="0.95"
        >
          <stop offset="0%" stopColor="#f2cca0" />
          <stop offset="54%" stopColor="#dead7a" />
          <stop offset="100%" stopColor="#ba8452" />
        </linearGradient>
        <clipPath id={`${uid}-head`}>
          <circle cx="42" cy="45.5" r="14.4" />
        </clipPath>
        <clipPath id={`${uid}-body`}>
          <path d="M 34.2 63.8 H 49.8 C 51.8 70.4 55.8 74 60.8 77.6 C 64.2 80 65.8 83.2 65.8 86.4 Q 65.8 89.2 62.2 89.2 H 21.8 Q 18.2 89.2 18.2 86.4 C 18.2 83.2 19.8 80 23.2 77.6 C 28.2 74 32.2 70.4 34.2 63.8 Z" />
        </clipPath>
        <clipPath id={`${uid}-hand-clip`}>
          <path d="M 91 21.5 C 79 16.2 64.5 13 51.5 14.5 C 39.5 16 29.5 22 24.5 29 C 21.2 33.6 19.5 39 18.2 44.2 C 17.7 46.2 19.2 47.4 22.5 47.4 C 25.5 47.4 27.5 46.6 28.6 44.2 C 30.2 40.5 32.2 36.2 35.2 34 C 39.2 31.2 46 30.2 55.5 30.6 C 60.8 30.8 64.2 33.8 64.2 37.8 C 64.2 40.5 61.5 43.2 56.8 46.4 L 50.8 50.6 C 47.2 53.2 46.8 57.8 49.8 60 C 52.2 61.8 55.8 61.4 59.5 59.6 L 87 46.2 C 89.8 44.8 91 42.8 91 39.5 Z" />
        </clipPath>
      </defs>

      {/* Subtle grounded contact shadow */}
      <ellipse
        cx="42"
        cy="91.5"
        rx="26"
        ry="4.5"
        fill="#000000"
        opacity="0.22"
      />

      {/* === SCULPTED IVORY STAUNTON PAWN === */}
      <g clipPath={`url(#${uid}-body)`}>
        <rect
          x="16"
          y="62"
          width="52"
          height="30"
          fill={`url(#${uid}-ivory)`}
        />
        <path
          d="M 38 64 H 52 L 67 80 V 91 H 53 C 51 80 46 72 38 64 Z"
          fill="#b8b4a4"
          opacity="0.65"
        />
        <path
          d="M 20 88.5 C 20.5 82 23.5 78 28.5 75 C 32 73 34.4 69.5 36 64.5"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.88"
        />
      </g>
      <path
        d="M 34.2 63.8 H 49.8 C 51.8 70.4 55.8 74 60.8 77.6 C 64.2 80 65.8 83.2 65.8 86.4 Q 65.8 89.2 62.2 89.2 H 21.8 Q 18.2 89.2 18.2 86.4 C 18.2 83.2 19.8 80 23.2 77.6 C 28.2 74 32.2 70.4 34.2 63.8 Z"
        fill="none"
        stroke="#706658"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Pawn collar lip */}
      <path
        d="M 32.2 56 H 51.8 L 56.8 60 Q 57.5 61 57 62.6 L 55.6 64.6 H 28.4 L 27 62.6 Q 26.5 61 27.2 60 Z"
        fill={`url(#${uid}-ivory)`}
        stroke="#706658"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Pawn spherical head */}
      <g clipPath={`url(#${uid}-head)`}>
        <circle cx="42" cy="45.5" r="14.6" fill={`url(#${uid}-ivory)`} />
        <path
          d="M 49.5 31.5 C 53.5 36.2 54 44.5 50 51.5 C 47.2 56 42.8 58.2 38.5 59.5 H 58 V 30 Z"
          fill="#b8b4a4"
          opacity="0.58"
        />
        <ellipse
          cx="35.8"
          cy="39.5"
          rx="4.6"
          ry="3.2"
          transform="rotate(-30 35.8 39.5)"
          fill="#ffffff"
          opacity="0.88"
        />
      </g>
      <circle
        cx="42"
        cy="45.5"
        r="14.4"
        fill="none"
        stroke="#706658"
        strokeWidth="1.5"
      />

      {/* === SCULPTED HAND ARCHING OVER PAWN === */}
      <g clipPath={`url(#${uid}-hand-clip)`}>
        <rect x="16" y="12" width="78" height="54" fill={`url(#${uid}-hand)`} />
        {/* Inner palm arch shadow */}
        <path
          d="M 24.5 47.4 C 26.5 41 29.8 33 36 29.2 C 42.5 25.4 53.5 24 62 25.5 C 67.5 26.5 69.8 31.5 68.5 38.2 L 62.5 43.2 C 62 35.2 58.2 31.8 51 31.5 C 42.5 31.2 35.5 34 31.5 41 L 28.2 47.4 Z"
          fill="#b88352"
          opacity="0.65"
        />
        {/* Underside thumb shadow */}
        <path
          d="M 48 58.5 C 52.5 59.2 57.5 57.2 63.5 54 L 83.5 44 C 87.2 42 89.2 38.8 90.5 32.5 L 92 48 L 51 64 Z"
          fill="#ad7746"
          opacity="0.68"
        />
        {/* Upper knuckle rim light */}
        <path
          d="M 29 27 C 37 19.5 49 16.5 63 17.5"
          fill="none"
          stroke="#ffe5c4"
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.72"
        />
      </g>
      <path
        d="M 91 21.5 C 79 16.2 64.5 13 51.5 14.5 C 39.5 16 29.5 22 24.5 29 C 21.2 33.6 19.5 39 18.2 44.2 C 17.7 46.2 19.2 47.4 22.5 47.4 C 25.5 47.4 27.5 46.6 28.6 44.2 C 30.2 40.5 32.2 36.2 35.2 34 C 39.2 31.2 46 30.2 55.5 30.6 C 60.8 30.8 64.2 33.8 64.2 37.8 C 64.2 40.5 61.5 43.2 56.8 46.4 L 50.8 50.6 C 47.2 53.2 46.8 57.8 49.8 60 C 52.2 61.8 55.8 61.4 59.5 59.6 L 87 46.2 C 89.8 44.8 91 42.8 91 39.5 Z"
        fill="none"
        stroke="#855a31"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Warm sculpted 3D handshake emblem (Play a Friend buttons & cards). */
export function HandshakeFriendIcon({ size = 24, className }: IconProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-left`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#f5cfb0" />
          <stop offset="55%" stopColor="#d9a579" />
          <stop offset="100%" stopColor="#ad7549" />
        </linearGradient>
        <linearGradient id={`${uid}-right`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#c78e63" />
          <stop offset="55%" stopColor="#9e6942" />
          <stop offset="100%" stopColor="#734728" />
        </linearGradient>
      </defs>
      {/* Ambient contact shadow */}
      <ellipse
        cx="32"
        cy="54.5"
        rx="22"
        ry="3.8"
        fill="#000000"
        opacity="0.2"
      />
      {/* Right cuff & forearm entering from top-right */}
      <path d="M 46 14 L 59 24 L 49 38 L 36 27 Z" fill={`url(#${uid}-right)`} />
      {/* Right palm & clasping fingers */}
      <path
        d="M 38 19 C 33 17 27 19 23 24 L 15 33 C 13 35.5 14 39 17 40.5 L 33 49.5 C 37 51.5 41.5 50 44.5 46.5 L 52 37 C 54 34 53 30 50 28 Z"
        fill={`url(#${uid}-right)`}
      />
      {/* Left forearm & clasping hand entering from top-left */}
      <path
        d="M 5 24 L 18 14 L 35 24 C 38.5 26 42 29.5 46 33.5 C 48.2 35.8 47.5 39.2 44.5 40.2 C 46 42.2 44.8 45.2 41.8 45.8 C 42.5 48 40.5 50.5 37.5 50 C 35 49.5 32 48 28.5 45.8 L 15 37 Z"
        fill={`url(#${uid}-left)`}
      />
      {/* Crisp thumb & knuckle highlights */}
      <path
        d="M 18 20 L 31 27.5"
        stroke="#ffebd6"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Interlocked finger crease lines */}
      <g
        stroke="#7d4f2e"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.55"
      >
        <line x1="36.5" y1="36.5" x2="43.5" y2="40" />
        <line x1="33.5" y1="41" x2="40.5" y2="44.8" />
        <line x1="30.5" y1="45" x2="36.5" y2="48.2" />
      </g>
      {/* Left fingers curled underneath */}
      <g fill={`url(#${uid}-left)`}>
        <ellipse
          cx="18.5"
          cy="40.5"
          rx="3.4"
          ry="5"
          transform="rotate(34 18.5 40.5)"
        />
        <ellipse
          cx="22.8"
          cy="43.5"
          rx="3.4"
          ry="5"
          transform="rotate(34 22.8 43.5)"
        />
        <ellipse
          cx="27.2"
          cy="46.2"
          rx="3.2"
          ry="4.6"
          transform="rotate(34 27.2 46.2)"
        />
      </g>
    </svg>
  );
}

/** Crisp 3D beveled emerald QR code matrix (Share Profile). */
export function ShareQrIcon({ size = 72, className }: IconProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-qr`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#ade66e" />
          <stop offset="52%" stopColor="#7bb840" />
          <stop offset="100%" stopColor="#528a22" />
        </linearGradient>
      </defs>
      {/* Extruded 3D bottom lip */}
      <g transform="translate(0, 2.6)" fill="#3b6317" opacity="0.62">
        <path
          fillRule="evenodd"
          d="M 10 10 H 28 V 28 H 10 Z M 15 15 V 23 H 23 V 15 Z"
        />
        <path
          fillRule="evenodd"
          d="M 36 10 H 54 V 28 H 36 Z M 41 15 V 23 H 49 V 15 Z"
        />
        <path
          fillRule="evenodd"
          d="M 10 36 H 28 V 54 H 10 Z M 15 41 V 49 H 23 V 41 Z"
        />
        <rect x="36" y="36" width="7.5" height="7.5" rx="1.8" />
        <rect x="46.5" y="36" width="7.5" height="7.5" rx="1.8" />
        <rect x="41.5" y="46.5" width="7.5" height="7.5" rx="1.8" />
        <rect x="50.5" y="46.5" width="3.5" height="7.5" rx="1.4" />
      </g>
      {/* Main beveled emerald QR modules */}
      <g fill={`url(#${uid}-qr)`}>
        <path
          fillRule="evenodd"
          d="M 10 10 H 28 V 28 H 10 Z M 15 15 V 23 H 23 V 15 Z"
        />
        <rect x="17" y="17" width="4" height="4" rx="1" />
        <path
          fillRule="evenodd"
          d="M 36 10 H 54 V 28 H 36 Z M 41 15 V 23 H 49 V 15 Z"
        />
        <rect x="43" y="17" width="4" height="4" rx="1" />
        <path
          fillRule="evenodd"
          d="M 10 36 H 28 V 54 H 10 Z M 15 41 V 49 H 23 V 41 Z"
        />
        <rect x="17" y="43" width="4" height="4" rx="1" />
        <rect x="36" y="36" width="7.5" height="7.5" rx="1.8" />
        <rect x="46.5" y="36" width="7.5" height="7.5" rx="1.8" />
        <rect x="41.5" y="46.5" width="7.5" height="7.5" rx="1.8" />
        <rect x="50.5" y="46.5" width="3.5" height="7.5" rx="1.4" />
      </g>
      {/* Subtle top-left specular glints on finder squares */}
      <g
        stroke="#e0ffb8"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.65"
      >
        <line x1="12" y1="11.8" x2="24" y2="11.8" />
        <line x1="38" y1="11.8" x2="50" y2="11.8" />
        <line x1="12" y1="37.8" x2="24" y2="37.8" />
      </g>
    </svg>
  );
}

const ISOMETRIC_PUZZLE_TOP =
  'M 17.6 5.4 Q 19 4.4 20.4 5.3 L 23.6 7.4 C 24.4 7.9 24.8 7.5 24.6 6.7 C 24.3 5.2 26.0 4.1 27.9 4.9 C 29.8 5.7 30.2 7.8 28.8 9.0 C 28.0 9.6 28.1 10.3 28.9 10.9 L 33.4 13.9 Q 35.0 15.0 33.4 16.1 L 20.6 24.3 Q 19.0 25.3 17.4 24.3 L 4.6 16.1 Q 3.0 15.0 4.6 13.9 L 9.4 10.7 C 10.1 10.3 10.6 10.5 10.5 11.2 C 10.3 12.4 11.6 13.3 13.2 12.7 C 14.8 12.1 15.2 10.5 14.3 9.4 C 13.8 8.8 14.0 8.1 14.7 7.6 Z';

export type PuzzleTierId =
  | 'wood'
  | 'stone'
  | 'bronze'
  | 'silver'
  | 'crystal'
  | 'elite'
  | 'champion'
  | 'legend';

export interface PuzzleTierBadgePalette {
  topLight: string;
  topMid: string;
  topEdge: string;
  sideColor: string;
}

export const PUZZLE_TIER_BADGE_PALETTES: Record<
  PuzzleTierId,
  PuzzleTierBadgePalette
> = {
  wood: {
    topLight: '#f0c784',
    topMid: '#cf9650',
    topEdge: '#9c632b',
    sideColor: '#734219',
  },
  stone: {
    topLight: '#dce2e8',
    topMid: '#aeb7c2',
    topEdge: '#7b8591',
    sideColor: '#565f69',
  },
  bronze: {
    topLight: '#f4bc88',
    topMid: '#d98e52',
    topEdge: '#a8602c',
    sideColor: '#743d17',
  },
  silver: {
    topLight: '#eef5fc',
    topMid: '#c4d2e0',
    topEdge: '#8a9aad',
    sideColor: '#5c6b7c',
  },
  crystal: {
    topLight: '#b8f0ff',
    topMid: '#66cef2',
    topEdge: '#2b8fb8',
    sideColor: '#195f7d',
  },
  elite: {
    topLight: '#dccaff',
    topMid: '#ab86f5',
    topEdge: '#6d48b8',
    sideColor: '#482985',
  },
  champion: {
    topLight: '#ffe794',
    topMid: '#f5be48',
    topEdge: '#c77d1a',
    sideColor: '#854e0b',
  },
  legend: {
    topLight: '#ffb3c4',
    topMid: '#f46484',
    topEdge: '#b8324f',
    sideColor: '#7a1930',
  },
};

/**
 * Isometric 3D interlocking wooden/tiered puzzle-piece tier badge
 * (single source of truth for Home Hero cards & Puzzles tier badges).
 */
export function WoodTierPuzzleBadge({
  level,
  size = 32,
  className,
  topLight = '#f0c784',
  topMid = '#cf9650',
  topEdge = '#9c632b',
  sideColor = '#734219',
  tierId,
}: {
  level?: number;
  size?: number;
  className?: string;
  topLight?: string;
  topMid?: string;
  topEdge?: string;
  sideColor?: string;
  tierId?: PuzzleTierId;
}) {
  const uid = useId().replace(/:/g, '');
  const resolved = tierId ? PUZZLE_TIER_BADGE_PALETTES[tierId] : null;
  const light = resolved?.topLight ?? topLight;
  const mid = resolved?.topMid ?? topMid;
  const edge = resolved?.topEdge ?? topEdge;
  const side = resolved?.sideColor ?? sideColor;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 38 36"
      className={className}
      data-tier-badge={tierId ?? 'wood'}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${uid}-top`}
          x1="0.12"
          y1="0.06"
          x2="0.88"
          y2="0.94"
        >
          <stop offset="0%" stopColor={light} />
          <stop offset="54%" stopColor={mid} />
          <stop offset="100%" stopColor={edge} />
        </linearGradient>
      </defs>

      {/* Grounded contact shadow */}
      <path
        d={ISOMETRIC_PUZZLE_TOP}
        fill="rgba(16, 10, 4, 0.36)"
        transform="translate(0, 6.2)"
      />

      {/* Tab side thickness */}
      <path
        d="M 29.7 7.2 L 29.7 11.2 C 29.4 12.2 28.6 12.9 28.0 13.2 L 28.0 9.4 Z"
        fill={side}
      />
      <path
        d="M 29.7 7.2 L 29.7 11.2 C 29.4 12.2 28.6 12.9 28.0 13.2 L 28.0 9.4 Z"
        fill="rgba(18, 9, 3, 0.42)"
      />

      {/* Extruded left bevel skirt */}
      <path
        d="M 3.8 14.8 L 3.8 19.8 Q 3.8 21.0 5.0 21.8 L 17.4 29.7 Q 18.2 30.2 19.0 30.2 L 19.0 24.9 L 4.6 16.1 Q 3.9 15.5 3.8 14.8 Z"
        fill={side}
      />
      <path
        d="M 3.8 14.8 L 3.8 19.8 Q 3.8 21.0 5.0 21.8 L 17.4 29.7 Q 18.2 30.2 19.0 30.2 L 19.0 24.9 L 4.6 16.1 Q 3.9 15.5 3.8 14.8 Z"
        fill="rgba(18, 9, 3, 0.24)"
      />

      {/* Extruded right bevel skirt (deeper shadow) */}
      <path
        d="M 19.0 24.9 L 33.4 16.1 Q 34.1 15.5 34.2 14.8 L 34.2 19.8 Q 34.2 21.0 33.0 21.8 L 20.6 29.7 Q 19.8 30.2 19.0 30.2 Z"
        fill={side}
      />
      <path
        d="M 19.0 24.9 L 33.4 16.1 Q 34.1 15.5 34.2 14.8 L 34.2 19.8 Q 34.2 21.0 33.0 21.8 L 20.6 29.7 Q 19.8 30.2 19.0 30.2 Z"
        fill="rgba(18, 9, 3, 0.48)"
      />

      {/* Sculpted top interlocking puzzle face */}
      <path
        d={ISOMETRIC_PUZZLE_TOP}
        fill={`url(#${uid}-top)`}
        stroke={side}
        strokeWidth="1.15"
        strokeLinejoin="round"
      />

      {/* Subtle carved wood-grain chamfer */}
      <path
        d="M 7.8 14.8 L 19 7.6 L 30.2 14.8"
        fill="none"
        stroke="rgba(255, 250, 232, 0.62)"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 8.6 15.2 L 19 21.8 L 29.4 15.2"
        fill="none"
        stroke="rgba(24, 12, 4, 0.2)"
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
          fontFamily="var(--font-ui, system-ui, -apple-system, sans-serif)"
        >
          {level}
        </text>
      )}
    </svg>
  );
}

/** Live 8-tier isometric puzzle badge for Home Hero cards and Puzzles views. */
export function PuzzleTierBadge({
  tierId = 'wood',
  level,
  size = 32,
  className,
}: {
  tierId?: PuzzleTierId;
  level?: number;
  size?: number;
  className?: string;
}) {
  return (
    <WoodTierPuzzleBadge
      tierId={tierId}
      level={level}
      size={size}
      className={className}
    />
  );
}
