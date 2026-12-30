import { useId } from 'react';
import type { IconProps } from './types';

/** Crisp neutral chess-pawn avatar tile (Chess.com default player avatar). */
export function NeutralPawnAvatar({
  size = 34,
  radius = 6,
  className,
}: {
  size?: number;
  radius?: number;
  className?: string;
}) {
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
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#efede8" />
          <stop offset="100%" stopColor="#dad7cf" />
        </linearGradient>
        <linearGradient id={`${uid}-pawn`} x1="0.2" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#bebbb5" />
          <stop offset="55%" stopColor="#9d9a94" />
          <stop offset="100%" stopColor="#7c7974" />
        </linearGradient>
      </defs>
      <rect
        x="0.75"
        y="0.75"
        width="62.5"
        height="62.5"
        rx={Math.round((radius / size) * 64)}
        fill={`url(#${uid}-bg)`}
        stroke="rgba(41, 40, 37, 0.14)"
        strokeWidth="1.5"
      />
      {/* Soft pawn shadow */}
      <ellipse
        cx="32"
        cy="55.5"
        rx="17"
        ry="3.2"
        fill="#000000"
        opacity="0.12"
      />
      {/* Pawn base */}
      <path
        d="M 15.5 54.5 C 15.5 48.2 21 44.5 25 43.2 L 39 43.2 C 43 44.5 48.5 48.2 48.5 54.5 Z"
        fill={`url(#${uid}-pawn)`}
      />
      {/* Pawn trunk */}
      <path
        d="M 23.5 44.2 C 25.5 38 26.8 33 27 29.2 H 37 C 37.2 33 38.5 38 40.5 44.2 Z"
        fill={`url(#${uid}-pawn)`}
      />
      {/* Collar ring */}
      <rect x="22" y="27.2" width="20" height="4.4" rx="2.2" fill="#9a9791" />
      {/* Spherical pawn head */}
      <circle cx="32" cy="18.8" r="9.6" fill={`url(#${uid}-pawn)`} />
      {/* Specular head highlight */}
      <ellipse
        cx="28.8"
        cy="15.5"
        rx="3.2"
        ry="2.2"
        transform="rotate(-25 28.8 15.5)"
        fill="#e5e3de"
        opacity="0.68"
      />
    </svg>
  );
}

/** Sculpted Chess.com-style header streak flame (glossy silver droplet at 0, bright orange when active). */
export function StreakFlameIcon({
  active = false,
  size = 20,
  className,
}: {
  active?: boolean;
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-outer`} x1="0.3" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stopColor={active ? '#ffb84d' : '#a8a6a1'} />
          <stop offset="55%" stopColor={active ? '#f0741f' : '#73716c'} />
          <stop offset="100%" stopColor={active ? '#c94c10' : '#4a4946'} />
        </linearGradient>
        <linearGradient id={`${uid}-inner`} x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor={active ? '#fff5a6' : '#f2f0ec'} />
          <stop offset="100%" stopColor={active ? '#ffbd3d' : '#b8b6b0'} />
        </linearGradient>
      </defs>
      <path
        d="M 16.5 2.2 C 18.8 8 25.2 12.2 25.2 19.4 C 25.2 25 21 29.4 16 29.4 C 11 29.4 6.8 25 6.8 19.4 C 6.8 15.4 9 12 11.4 9.5 C 11.2 12.5 12.5 14 13.8 14.3 C 12.6 10.6 13.8 6 16.5 2.2 Z"
        fill={`url(#${uid}-outer)`}
      />
      <path
        d="M 16.2 14.2 C 18.5 17.5 20.8 19.8 20.8 22.8 C 20.8 25.7 18.7 27.6 16 27.6 C 13.3 27.6 11.2 25.7 11.2 22.8 C 11.2 20.2 13.2 17.8 16.2 14.2 Z"
        fill={`url(#${uid}-inner)`}
      />
    </svg>
  );
}

/** High-resolution 3D magnifying glass with shaded blue lens & user silhouette (Find Friends). */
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
        <linearGradient id={`${uid}-ring`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f3f7fb" />
          <stop offset="55%" stopColor="#c7d4e2" />
          <stop offset="100%" stopColor="#8d9eae" />
        </linearGradient>
        <linearGradient id={`${uid}-lens`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#8ab5df" />
          <stop offset="55%" stopColor="#638eb9" />
          <stop offset="100%" stopColor="#436991" />
        </linearGradient>
        <linearGradient id={`${uid}-handle`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#aeb8c2" />
          <stop offset="100%" stopColor="#6c757e" />
        </linearGradient>
        <clipPath id={`${uid}-lens-clip`}>
          <circle cx="27.5" cy="27.5" r="15.8" />
        </clipPath>
      </defs>
      {/* Ambient shadow */}
      <ellipse
        cx="32"
        cy="57.5"
        rx="18"
        ry="3.6"
        fill="#000000"
        opacity="0.22"
      />
      {/* Handle */}
      <path
        d="M 40.5 40.5 L 54.5 54.5"
        stroke="#4f565d"
        strokeWidth="9.5"
        strokeLinecap="round"
      />
      <path
        d="M 40.5 40.5 L 53.8 53.8"
        stroke={`url(#${uid}-handle)`}
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      {/* Outer metallic bezel */}
      <circle cx="27.5" cy="29" r="20.5" fill="#7c8a98" />
      <circle cx="27.5" cy="27.5" r="20.5" fill={`url(#${uid}-ring)`} />
      {/* Blue glass lens */}
      <circle cx="27.5" cy="27.5" r="15.8" fill={`url(#${uid}-lens)`} />
      {/* Shaded user portrait inside lens */}
      <g clipPath={`url(#${uid}-lens-clip)`}>
        <circle cx="27.5" cy="23.5" r="5.8" fill="#325070" />
        <path d="M 14.5 44 C 15.8 33.5 39.2 33.5 40.5 44 Z" fill="#325070" />
        {/* Diagonal glass sheen */}
        <path
          d="M 11 22 L 26 7 L 34 7 L 11 30 Z"
          fill="#ffffff"
          opacity="0.22"
        />
      </g>
      <circle
        cx="27.5"
        cy="27.5"
        r="15.8"
        fill="none"
        stroke="#3e5d7d"
        strokeWidth="1.2"
        opacity="0.45"
      />
    </svg>
  );
}

/**
 * Crisp flat-cel-shaded hand arching over and gripping a white Staunton pawn
 * (Friends Challenge card & Play page hero — matches Chess.com's iconic Play emblem).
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
        <clipPath id={`${uid}-head`}>
          <circle cx="42" cy="45.5" r="14.2" />
        </clipPath>
        <clipPath id={`${uid}-body`}>
          <path d="M 34.5 64 H 49.5 C 51.5 70.5 55.5 74 60.5 77.5 C 63.8 79.8 65.5 83 65.5 86.2 Q 65.5 89 62 89 H 22 Q 18.5 89 18.5 86.2 C 18.5 83 20.2 79.8 23.5 77.5 C 28.5 74 32.5 70.5 34.5 64 Z" />
        </clipPath>
        <clipPath id={`${uid}-collar`}>
          <path d="M 32.5 56 H 51.5 L 56.5 60 Q 57.2 61 56.8 62.5 L 55.5 64.5 H 28.5 L 27.2 62.5 Q 26.8 61 27.5 60 Z" />
        </clipPath>
        <clipPath id={`${uid}-hand`}>
          <path d="M 91 21.5 C 79 16.2 64.5 13 51.5 14.5 C 39.5 16 29.5 22 24.5 29 C 21.2 33.6 19.5 39 18.2 44.2 C 17.7 46.2 19.2 47.4 22.5 47.4 C 25.5 47.4 27.5 46.6 28.6 44.2 C 30.2 40.5 32.2 36.2 35.2 34 C 39.2 31.2 46 30.2 55.5 30.6 C 60.8 30.8 64.2 33.8 64.2 37.8 C 64.2 40.5 61.5 43.2 56.8 46.4 L 50.8 50.6 C 47.2 53.2 46.8 57.8 49.8 60 C 52.2 61.8 55.8 61.4 59.5 59.6 L 87 46.2 C 89.8 44.8 91 42.8 91 39.5 Z" />
        </clipPath>
      </defs>

      {/* === PAWN === */}
      {/* Pawn tapered body + flat-bottomed Staunton base */}
      <g clipPath={`url(#${uid}-body)`}>
        <rect x="16" y="63" width="52" height="28" fill="#eeede2" />
        {/* Right/neck cast shadow */}
        <path
          d="M 36 64 H 52 L 66 79 V 90 H 54 C 52 80 46 72 36 64 Z"
          fill="#cac7b8"
        />
        {/* Crisp white left shoulder highlight */}
        <path
          d="M 18 89 C 18.5 82 22 77.5 27.5 74.5 C 31.2 72.5 33.8 69.2 35.5 64 H 32 C 30.2 69 27 72.8 22 76.2 C 18.5 78.6 17 82.5 17 89 Z"
          fill="#ffffff"
        />
      </g>
      <path
        d="M 34.5 64 H 49.5 C 51.5 70.5 55.5 74 60.5 77.5 C 63.8 79.8 65.5 83 65.5 86.2 Q 65.5 89 62 89 H 22 Q 18.5 89 18.5 86.2 C 18.5 83 20.2 79.8 23.5 77.5 C 28.5 74 32.5 70.5 34.5 64 Z"
        fill="none"
        stroke="#5c5042"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />

      {/* Pawn collar lip */}
      <g clipPath={`url(#${uid}-collar)`}>
        <rect x="26" y="55" width="32" height="11" fill="#eeede2" />
        <path d="M 45 55 H 58 V 66 H 50 Z" fill="#c7c4b5" />
        <path d="M 27 60.5 H 35 L 33 56 H 27 Z" fill="#ffffff" />
      </g>
      <path
        d="M 32.5 56 H 51.5 L 56.5 60 Q 57.2 61 56.8 62.5 L 55.5 64.5 H 28.5 L 27.2 62.5 Q 26.8 61 27.5 60 Z"
        fill="none"
        stroke="#5c5042"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Pawn spherical head */}
      <g clipPath={`url(#${uid}-head)`}>
        <circle cx="42" cy="45.5" r="14.5" fill="#f1f0e6" />
        {/* Right-side crescent cel shadow */}
        <path
          d="M 49 32 C 53 36.5 53.5 44.5 49.5 51.5 C 46.8 56 42.5 58.2 38.5 59.5 H 58 V 31 Z"
          fill="#cac7b8"
        />
        {/* Crisp white left rim highlight */}
        <path
          d="M 38 31.5 C 31.5 33.2 28.2 39.2 28.5 46 C 28.8 51.2 31.5 55.5 35.5 57.8 C 32.5 53.8 31.2 48.5 32 42.8 C 32.8 37.5 35.2 33.8 38 31.5 Z"
          fill="#ffffff"
          opacity="0.9"
        />
      </g>
      <circle
        cx="42"
        cy="45.5"
        r="14.2"
        fill="none"
        stroke="#5c5042"
        strokeWidth="2.1"
      />

      {/* === HAND ARCHING OVER PAWN === */}
      <g clipPath={`url(#${uid}-hand)`}>
        {/* Warm sand-beige main hand fill */}
        <rect x="16" y="12" width="78" height="54" fill="#e2b98a" />
        {/* Inner palm arch & finger shadow */}
        <path
          d="M 24.5 47.4 C 26.5 41 29.8 33 36 29.2 C 42.5 25.4 53.5 24 62 25.5 C 67.5 26.5 69.8 31.5 68.5 38.2 L 62.5 43.2 C 62 35.2 58.2 31.8 51 31.5 C 42.5 31.2 35.5 34 31.5 41 L 28.2 47.4 Z"
          fill="#c49566"
        />
        {/* Underside thumb & heel-of-hand cel shadow */}
        <path
          d="M 48 58.5 C 52.5 59.2 57.5 57.2 63.5 54 L 83.5 44 C 87.2 42 89.2 38.8 90.5 32.5 L 92 48 L 51 64 Z"
          fill="#c49566"
        />
      </g>
      <path
        d="M 91 21.5 C 79 16.2 64.5 13 51.5 14.5 C 39.5 16 29.5 22 24.5 29 C 21.2 33.6 19.5 39 18.2 44.2 C 17.7 46.2 19.2 47.4 22.5 47.4 C 25.5 47.4 27.5 46.6 28.6 44.2 C 30.2 40.5 32.2 36.2 35.2 34 C 39.2 31.2 46 30.2 55.5 30.6 C 60.8 30.8 64.2 33.8 64.2 37.8 C 64.2 40.5 61.5 43.2 56.8 46.4 L 50.8 50.6 C 47.2 53.2 46.8 57.8 49.8 60 C 52.2 61.8 55.8 61.4 59.5 59.6 L 87 46.2 C 89.8 44.8 91 42.8 91 39.5 Z"
        fill="none"
        stroke="#7d532b"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Crisp 3D beveled green QR code matrix (Share Profile). */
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
        <linearGradient id={`${uid}-qr`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#9ad261" />
          <stop offset="55%" stopColor="#7bb344" />
          <stop offset="100%" stopColor="#5c8e2b" />
        </linearGradient>
      </defs>
      {/* Subtle 3D drop */}
      <g transform="translate(0, 2)" fill="#446d1e" opacity="0.45">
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
        <rect x="36" y="36" width="7.5" height="7.5" rx="1.6" />
        <rect x="46.5" y="36" width="7.5" height="7.5" rx="1.6" />
        <rect x="41.5" y="46.5" width="7.5" height="7.5" rx="1.6" />
        <rect x="50.5" y="46.5" width="3.5" height="7.5" rx="1.4" />
      </g>
      {/* Main beveled green QR shapes */}
      <g fill={`url(#${uid}-qr)`}>
        <path
          fillRule="evenodd"
          d="M 10 10 H 28 V 28 H 10 Z M 15 15 V 23 H 23 V 15 Z"
        />
        <rect x="17.2" y="17.2" width="3.6" height="3.6" rx="0.9" />
        <path
          fillRule="evenodd"
          d="M 36 10 H 54 V 28 H 36 Z M 41 15 V 23 H 49 V 15 Z"
        />
        <rect x="43.2" y="17.2" width="3.6" height="3.6" rx="0.9" />
        <path
          fillRule="evenodd"
          d="M 10 36 H 28 V 54 H 10 Z M 15 41 V 49 H 23 V 41 Z"
        />
        <rect x="17.2" y="43.2" width="3.6" height="3.6" rx="0.9" />
        <rect x="36" y="36" width="7.5" height="7.5" rx="1.6" />
        <rect x="46.5" y="36" width="7.5" height="7.5" rx="1.6" />
        <rect x="41.5" y="46.5" width="7.5" height="7.5" rx="1.6" />
        <rect x="50.5" y="46.5" width="3.5" height="7.5" rx="1.4" />
      </g>
    </svg>
  );
}

/** Isometric 3D wooden puzzle-piece tier badge for the Puzzles Hero card. */
export function WoodTierPuzzleBadge({
  level,
  size = 32,
  className,
}: {
  level: number;
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e8ae6a" />
          <stop offset="55%" stopColor="#c5813c" />
          <stop offset="100%" stopColor="#94561e" />
        </linearGradient>
      </defs>
      {/* 3D extruded dark wood base */}
      <g transform="translate(0, 3.2)">
        <path
          d="M 20 5 L 34 12.5 L 34 25.5 L 20 33 L 6 25.5 L 6 12.5 Z"
          fill="#633510"
        />
      </g>
      {/* Top beveled wood puzzle diamond */}
      <path
        d="M 20 5 L 34 12.5 L 34 25.5 L 20 33 L 6 25.5 L 6 12.5 Z"
        fill={`url(#${uid}-wood)`}
        stroke="#f5cd96"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Inner wood grain lines */}
      <path
        d="M 12 16 L 24 10 M 14 24 L 29 16"
        stroke="#f7d7a8"
        strokeWidth="1"
        opacity="0.28"
      />
      <text
        x="20"
        y="24"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="14"
        fontWeight="900"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {level}
      </text>
    </svg>
  );
}
