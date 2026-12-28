import { useId } from 'react';
import type { IconProps } from './timeControlIcons';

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
        width="64"
        height="64"
        rx={Math.round((radius / size) * 64)}
        fill={`url(#${uid}-bg)`}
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

/** High-resolution 3D hand gripping a crisp white chess pawn (Friends Challenge & Play Page Hero). */
export function ChallengeHandPawnIcon({ size = 72, className }: IconProps) {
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
        <linearGradient id={`${uid}-pawn`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#efede7" />
          <stop offset="100%" stopColor="#cbc7be" />
        </linearGradient>
        <linearGradient id={`${uid}-skin`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#f4cfa9" />
          <stop offset="58%" stopColor="#dfa979" />
          <stop offset="100%" stopColor="#bc8455" />
        </linearGradient>
      </defs>
      {/* Soft shadow under pawn */}
      <ellipse cx="29.5" cy="56" rx="17" ry="4" fill="#000000" opacity="0.22" />
      {/* Pawn beveled base */}
      <ellipse
        cx="29.5"
        cy="53.2"
        rx="15.5"
        ry="4.8"
        fill="#d5d2ca"
        stroke="#6f6c66"
        strokeWidth="1.4"
      />
      {/* Pawn tapered body */}
      <path
        d="M 17 51.8 C 18.2 42 21.8 35.8 24.5 31 H 34.5 C 37.2 35.8 40.8 42 42 51.8 Z"
        fill={`url(#${uid}-pawn)`}
        stroke="#6f6c66"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Pawn collar ring */}
      <ellipse
        cx="29.5"
        cy="31"
        rx="7.8"
        ry="2.6"
        fill="#e5e2da"
        stroke="#6f6c66"
        strokeWidth="1.3"
      />
      {/* Pawn head */}
      <circle
        cx="29.5"
        cy="24.2"
        r="7.8"
        fill={`url(#${uid}-pawn)`}
        stroke="#6f6c66"
        strokeWidth="1.5"
      />
      {/* Sculpted hand gripping pawn from top-right */}
      <path
        d="M 55.5 14.5 C 48.5 9.2 35.2 9.2 26.8 15.2 L 18 22.8 C 16 24.8 17.2 28.4 20.5 28 L 28.8 25.5 C 31.2 24.8 33.4 25.8 34 28.5 C 34.8 31.8 38.2 34.2 42.5 33 C 46.8 31.8 51.2 26.5 56.5 20.5 Z"
        fill={`url(#${uid}-skin)`}
        stroke="#8c5f3b"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Thumb curve highlight */}
      <path
        d="M 24 22.5 C 29.5 16.8 40.5 14.8 48 16.5"
        fill="none"
        stroke="#fbe1c4"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.65"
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
