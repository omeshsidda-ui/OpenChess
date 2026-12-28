import { useId } from 'react';

export type RatingIconKind =
  | 'rapid'
  | 'bullet'
  | 'blitz'
  | 'correspondence'
  | 'classical'
  | 'puzzle'
  | 'all-stats';

/**
 * Self-contained isometric woodland diorama for the signed-in Mobile Home Puzzles Hero.
 * Kept inside features/home so Home never downloads the lazy puzzles chunk.
 */
export function PuzzlesWoodlandScene({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      className={className}
      viewBox="0 0 292 141"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e311a" />
          <stop offset="55%" stopColor="#182a17" />
          <stop offset="100%" stopColor="#0f1b10" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx="78%" cy="32%" r="55%">
          <stop offset="0%" stopColor="#85be58" stopOpacity="0.46" />
          <stop offset="55%" stopColor="#4c7a30" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#182a17" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-woodTop`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d9aa68" />
          <stop offset="100%" stopColor="#b07a3d" />
        </linearGradient>
        <linearGradient id={`${uid}-woodBark`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6c4120" />
          <stop offset="100%" stopColor="#3f2310" />
        </linearGradient>
        <linearGradient id={`${uid}-leafTop`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6ca144" />
          <stop offset="100%" stopColor="#3c6626" />
        </linearGradient>
        <linearGradient id={`${uid}-pawn`} x1="0.2" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#9cd366" />
          <stop offset="48%" stopColor="#72ab42" />
          <stop offset="100%" stopColor="#4a7926" />
        </linearGradient>
        <linearGradient id={`${uid}-scrim`} x1="0" y1="0" x2="0.72" y2="0.15">
          <stop offset="0%" stopColor="#0f1a0f" stopOpacity="0.62" />
          <stop offset="55%" stopColor="#0f1a0f" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#0f1a0f" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="292" height="141" fill={`url(#${uid}-bg)`} />
      <rect width="292" height="141" fill={`url(#${uid}-glow)`} />

      {/* Subtle isometric meadow path */}
      <g opacity="0.28">
        <path
          d="M 102 18 L 156 -10 L 210 18 L 156 46 Z"
          fill="#4a7334"
          stroke="#6d9c4b"
          strokeWidth="1"
        />
        <path
          d="M 156 46 L 210 18 L 264 46 L 210 74 Z"
          fill="#3a5e28"
          stroke="#5c8a3d"
          strokeWidth="1"
        />
        <path
          d="M 210 74 L 264 46 L 318 74 L 264 102 Z"
          fill="#4a7334"
          stroke="#6d9c4b"
          strokeWidth="1"
        />
      </g>

      {/* Stylized woodland tree canopy on mid-left */}
      <g transform="translate(52, 24)" opacity="0.78">
        <rect x="28" y="42" width="12" height="36" rx="4" fill="#5e3e24" />
        <ellipse cx="34" cy="36" rx="31" ry="24" fill="#2c4e21" />
        <ellipse
          cx="26"
          cy="24"
          rx="26"
          ry="20"
          fill={`url(#${uid}-leafTop)`}
        />
        <ellipse cx="44" cy="30" rx="21" ry="16" fill="#46732d" />
        <circle cx="19" cy="18" r="10" fill="#82ba54" opacity="0.45" />
      </g>

      {/* Little meadow wildflowers */}
      <g opacity="0.75">
        <circle cx="122" cy="74" r="2.2" fill="#f3f5d0" />
        <circle cx="131" cy="80" r="1.8" fill="#d4eb9e" />
        <circle cx="127" cy="86" r="2" fill="#f3f5d0" />
        <circle cx="164" cy="108" r="2.2" fill="#d4eb9e" />
      </g>

      {/* Stepping stone 1 (upper center-right) */}
      <g transform="translate(148, 4)">
        <path
          d="M 26 26 L 52 13 L 52 24 L 26 37 L 0 24 L 0 13 Z"
          fill="#4a6332"
        />
        <path
          d="M 26 0 L 52 13 L 26 26 L 0 13 Z"
          fill="#87ad58"
          stroke="#b3d47f"
          strokeWidth="1"
        />
        <ellipse
          cx="26"
          cy="13"
          rx="14"
          ry="7"
          fill="none"
          stroke="#6a8f41"
          strokeWidth="1.2"
          opacity="0.7"
        />
      </g>

      {/* Stepping stone 2 (foreground right) */}
      <g transform="translate(242, 74)">
        <path
          d="M 26 26 L 52 13 L 52 24 L 26 37 L 0 24 L 0 13 Z"
          fill="#4a6332"
        />
        <path
          d="M 26 0 L 52 13 L 26 26 L 0 13 Z"
          fill="#89b159"
          stroke="#b7d982"
          strokeWidth="1"
        />
      </g>

      {/* Hero carved wood-slice pedestal */}
      <g transform="translate(182, 48)">
        <ellipse
          cx="44"
          cy="48"
          rx="43"
          ry="22"
          fill="#0b130a"
          opacity="0.52"
        />
        <path
          d="M 44 50 L 82 31 L 82 46 Q 82 51 77 54 L 44 70 L 11 54 Q 6 51 6 46 L 6 31 Z"
          fill={`url(#${uid}-woodBark)`}
        />
        <path
          d="M 44 10 L 82 29 L 44 48 L 6 29 Z"
          fill={`url(#${uid}-woodTop)`}
          stroke="#f3d296"
          strokeWidth="1.4"
        />
        <path
          d="M 44 16 L 72 29 L 44 42 L 16 29 Z"
          fill="none"
          stroke="#9d6830"
          strokeWidth="1.1"
          opacity="0.65"
        />
      </g>

      {/* 3D Green Chess Pawn perched on the hero tile */}
      <g transform="translate(201, 4)">
        <ellipse cx="25" cy="70" rx="18" ry="8" fill="#2d4c16" opacity="0.48" />
        {/* Base */}
        <path
          d="M 10 64 C 10 56 16 53 25 53 C 34 53 40 56 40 64 C 40 69 33 72 25 72 C 17 72 10 69 10 64 Z"
          fill={`url(#${uid}-pawn)`}
          stroke="#3b631e"
          strokeWidth="1.2"
        />
        {/* Stem */}
        <path
          d="M 16 56 C 17 44 19 36 20 32 L 30 32 C 31 36 33 44 34 56 Z"
          fill={`url(#${uid}-pawn)`}
        />
        {/* Collar */}
        <ellipse
          cx="25"
          cy="33"
          rx="11"
          ry="4.2"
          fill="#8bc554"
          stroke="#467223"
          strokeWidth="1.1"
        />
        {/* Head */}
        <circle
          cx="25"
          cy="20"
          r="12"
          fill={`url(#${uid}-pawn)`}
          stroke="#3f6920"
          strokeWidth="1.2"
        />
        {/* Specular highlight */}
        <ellipse
          cx="20.5"
          cy="15.5"
          rx="3.8"
          ry="5.2"
          transform="rotate(-24 20.5 15.5)"
          fill="#d9f7b5"
          opacity="0.52"
        />
      </g>

      {/* Left-side contrast scrim for crisp typography */}
      <rect width="292" height="141" fill={`url(#${uid}-scrim)`} />
    </svg>
  );
}

/** 3D-beveled orange puzzle piece icon (Chess.com signed-out Puzzles tile). */
export function PuzzlePiece3DIcon({
  size = 64,
  className,
}: {
  size?: number;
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
        <linearGradient id={`${uid}-top`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffaa5c" />
          <stop offset="55%" stopColor="#ee8338" />
          <stop offset="100%" stopColor="#d96722" />
        </linearGradient>
        <linearGradient id={`${uid}-side`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b84f15" />
          <stop offset="100%" stopColor="#8a380c" />
        </linearGradient>
      </defs>
      {/* Extruded 3D bottom lip */}
      <g transform="translate(0, 5)">
        <path
          d="M 18 14 L 30 14 C 30 8 38 8 38 14 L 50 14 Q 54 14 54 18 L 54 30 C 48 30 48 38 54 38 L 54 50 Q 54 54 50 54 L 38 54 C 38 48 30 48 30 54 L 18 54 Q 14 54 14 50 L 14 38 C 8 38 8 30 14 30 L 14 18 Q 14 14 18 14 Z"
          transform="rotate(-45 32 32) scale(0.84) translate(6, 6)"
          fill={`url(#${uid}-side)`}
        />
      </g>
      {/* Glossy top face */}
      <path
        d="M 18 14 L 30 14 C 30 8 38 8 38 14 L 50 14 Q 54 14 54 18 L 54 30 C 48 30 48 38 54 38 L 54 50 Q 54 54 50 54 L 38 54 C 38 48 30 48 30 54 L 18 54 Q 14 54 14 50 L 14 38 C 8 38 8 30 14 30 L 14 18 Q 14 14 18 14 Z"
        transform="rotate(-45 32 32) scale(0.84) translate(6, 6)"
        fill={`url(#${uid}-top)`}
        stroke="#ffca8d"
        strokeWidth="1.2"
      />
    </svg>
  );
}

/** 3D green calendar-puzzle icon (Daily Puzzle card). */
export function DailyPuzzleCalendarIcon({
  size = 54,
  className,
}: {
  size?: number;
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
        <linearGradient id={`${uid}-cal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#94c65b" />
          <stop offset="100%" stopColor="#699a3c" />
        </linearGradient>
      </defs>
      {/* White paper bottom stack */}
      <rect x="11" y="18" width="42" height="38" rx="8" fill="#d9ded6" />
      <rect x="11" y="16" width="42" height="36" rx="8" fill="#f3f5f1" />
      {/* Green front cover */}
      <path
        d="M 11 22 Q 11 14 19 14 L 45 14 Q 53 14 53 22 L 55 44 Q 55 49 49 49 L 15 49 Q 9 49 9 44 Z"
        fill={`url(#${uid}-cal)`}
      />
      {/* Calendar rings */}
      <rect x="20" y="9" width="6" height="12" rx="3" fill="#527d2c" />
      <rect x="38" y="9" width="6" height="12" rx="3" fill="#527d2c" />
      <circle cx="23" cy="12" r="1.8" fill="#c7e89b" />
      <circle cx="41" cy="12" r="1.8" fill="#c7e89b" />
      {/* Centered white puzzle piece cutout */}
      <path
        d="M 24 27 L 29 27 C 29 23 35 23 35 27 L 40 27 L 40 32 C 44 32 44 38 40 38 L 40 43 L 24 43 L 24 38 C 20 38 20 32 24 32 Z"
        fill="#ffffff"
      />
    </svg>
  );
}

/** 2x2 green/cream chessboard + target ring icon (Openings tile). */
export function OpeningsBoardTargetIcon({
  size = 60,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      <clipPath id="oc-openings-clip">
        <rect x="10" y="10" width="44" height="44" rx="10" />
      </clipPath>
      <rect x="10" y="13" width="44" height="44" rx="10" fill="#465e30" />
      <g clipPath="url(#oc-openings-clip)">
        <rect x="10" y="10" width="22" height="22" fill="#f0f0e0" />
        <rect x="32" y="10" width="22" height="22" fill="#7da356" />
        <rect x="10" y="32" width="22" height="22" fill="#7da356" />
        <rect x="32" y="32" width="22" height="22" fill="#f0f0e0" />
      </g>
      <circle
        cx="32"
        cy="32"
        r="14"
        fill="none"
        stroke="#ffffff"
        strokeWidth="4.5"
      />
      <path
        d="M 32 12 V 20 M 32 44 V 52 M 12 32 H 20 M 44 32 H 52"
        stroke="#ffffff"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Vibrant Chess.com-style per-category rating icons. */
export function RatingCategoryIcon({
  kind,
  size = 26,
}: {
  kind: RatingIconKind;
  size?: number;
}) {
  if (kind === 'rapid') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <rect x="11" y="2" width="6" height="3" rx="1.2" fill="#7fa650" />
        <circle cx="14" cy="16" r="10" fill="#7fa650" />
        <circle cx="14" cy="16" r="7" fill="#f4f6f0" />
        <path
          d="M 14 16 L 14 11 M 14 16 L 18 18"
          stroke="#486a27"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="14" cy="16" r="1.5" fill="#486a27" />
      </svg>
    );
  }
  if (kind === 'bullet') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <path
          d="M 4 21 L 9 16 M 7 24 L 12 19"
          stroke="#c8922d"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d="M 13 11 L 21 5 C 23 4 24 5 23 7 L 17 15 L 12 20 L 8 16 Z"
          fill="#f2c44d"
          stroke="#c78f24"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M 10 14 L 14 18"
          stroke="#b87d1a"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (kind === 'blitz') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <path
          d="M 16 2 L 6 15.5 L 13.2 15.5 L 11.5 26 L 22 12.5 L 14.8 12.5 Z"
          fill="#f5cb3d"
          stroke="#d09c16"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === 'correspondence') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <g stroke="#e6a825" strokeWidth="2.4" strokeLinecap="round">
          <path d="M 14 2.5 V 5.5 M 14 22.5 V 25.5 M 2.5 14 H 5.5 M 22.5 14 H 25.5" />
          <path d="M 5.9 5.9 L 8 8 M 20 20 L 22.1 22.1 M 22.1 5.9 L 20 8 M 8 20 L 5.9 22.1" />
        </g>
        <circle
          cx="14"
          cy="14"
          r="6.2"
          fill="#f7ce46"
          stroke="#dd9c1a"
          strokeWidth="1.2"
        />
      </svg>
    );
  }
  if (kind === 'classical') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <path
          d="M 4 21 L 6 9 L 11 14 L 14 6 L 17 14 L 22 9 L 24 21 Z"
          fill="#e79f3c"
          stroke="#be751c"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <rect x="4.5" y="21" width="19" height="3" rx="1.5" fill="#c97d1d" />
      </svg>
    );
  }
  if (kind === 'puzzle') {
    return <PuzzlePiece3DIcon size={size} />;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect x="3" y="15" width="6" height="10" rx="1.8" fill="#3a8ee0" />
      <rect x="11" y="10" width="6" height="15" rx="1.8" fill="#52a4f5" />
      <rect x="19" y="4" width="6" height="21" rx="1.8" fill="#2e79cc" />
    </svg>
  );
}

/** Crisp action illustrations for the Friends carousel utility cards. */
export function FriendActionIcon({
  kind,
  size = 54,
}: {
  kind: 'add' | 'challenge' | 'share';
  size?: number;
}) {
  if (kind === 'add') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <circle
          cx="28"
          cy="28"
          r="19"
          fill="#d9e4ee"
          stroke="#c3ced9"
          strokeWidth="3.5"
        />
        <circle cx="28" cy="28" r="15" fill="#6f90b3" />
        <circle cx="28" cy="23" r="6" fill="#395776" />
        <path d="M 16 39 C 18 32 38 32 40 39" fill="#395776" />
        <path
          d="M 42 42 L 54 54"
          stroke="#9aa3ac"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (kind === 'challenge') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        {/* White chess pawn */}
        <ellipse cx="30" cy="52" rx="14" ry="5" fill="#c7c5c0" />
        <path
          d="M 19 51 C 20 42 23 36 25 31 L 35 31 C 37 36 40 42 41 51 Z"
          fill="#f2f1ed"
        />
        <circle cx="30" cy="25" r="8" fill="#ffffff" />
        {/* Stylized hand gripping the pawn */}
        <path
          d="M 52 14 C 46 10 34 10 27 16 L 18 24 C 16 26 17 29 20 29 L 29 26 L 34 32 C 37 35 44 33 48 27 L 54 20 Z"
          fill="#d9ad82"
          stroke="#9b734e"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g fill="#7fb04c">
        <rect x="10" y="10" width="18" height="18" rx="3.5" />
        <rect x="15" y="15" width="8" height="8" rx="1.5" fill="#2b2a27" />
        <rect x="36" y="10" width="18" height="18" rx="3.5" />
        <rect x="41" y="15" width="8" height="8" rx="1.5" fill="#2b2a27" />
        <rect x="10" y="36" width="18" height="18" rx="3.5" />
        <rect x="15" y="41" width="8" height="8" rx="1.5" fill="#2b2a27" />
        <rect x="36" y="36" width="7" height="7" rx="1.5" />
        <rect x="47" y="36" width="7" height="7" rx="1.5" />
        <rect x="41" y="47" width="7" height="7" rx="1.5" />
        <rect x="50" y="47" width="4" height="7" rx="1.5" />
      </g>
    </svg>
  );
}

/** Streak flame icon for the signed-in Mobile Home header. */
export function StreakFlameIcon({
  active,
  size = 18,
}: {
  active: boolean;
  size?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M 12.5 2 C 13 6.2 9.2 8.2 9 11.8 C 7.5 10.6 7.4 8.6 7.4 8.6 C 5.4 10.5 4.8 13.1 5.4 15.8 C 6.1 19.3 8.8 21.5 12 21.5 C 15.8 21.5 18.8 18.6 18.8 14.5 C 18.8 10 15.5 6.4 12.5 2 Z"
        fill={active ? '#f47e2a' : '#85827d'}
      />
      <path
        d="M 12 20 C 10.1 20 8.8 18.6 8.8 16.7 C 8.8 14.7 10.4 13.5 12.2 11.6 C 13.8 13.4 15.2 14.8 15.2 16.7 C 15.2 18.6 13.9 20 12 20 Z"
        fill={active ? '#ffd05b' : '#b7b4ae'}
      />
    </svg>
  );
}
