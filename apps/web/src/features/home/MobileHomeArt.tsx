import { useId } from 'react';

export type RatingIconKind =
  | 'rapid'
  | 'bullet'
  | 'blitz'
  | 'correspondence'
  | 'classical'
  | 'puzzle'
  | 'all-stats';

/** Soft-shaded neutral pawn avatar tile matching Chess.com iOS default player avatar. */
export function NeutralPawnAvatar({
  size = 34,
  radius = 7,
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
          <stop offset="0%" stopColor="#e4e3df" />
          <stop offset="100%" stopColor="#cac8c3" />
        </linearGradient>
        <linearGradient id={`${uid}-p`} x1="0.25" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#bab8b2" />
          <stop offset="55%" stopColor="#9d9b95" />
          <stop offset="100%" stopColor="#7f7d78" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx={radius * 1.6} fill={`url(#${uid}-bg)`} />
      <ellipse
        cx="32"
        cy="53.5"
        rx="16"
        ry="3.2"
        fill="#9a9892"
        opacity="0.45"
      />
      <path
        d="M 16 52 C 16 45 21 42 32 42 C 43 42 48 45 48 52 C 48 54.5 41 55.5 32 55.5 C 23 55.5 16 54.5 16 52 Z"
        fill={`url(#${uid}-p)`}
      />
      <path
        d="M 22 44 C 24 36 26 30 27 26 L 37 26 C 38 30 40 36 42 44 Z"
        fill={`url(#${uid}-p)`}
      />
      <ellipse cx="32" cy="27" rx="9.5" ry="3.4" fill="#a8a6a0" />
      <circle cx="32" cy="17.5" r="9.2" fill={`url(#${uid}-p)`} />
      <ellipse
        cx="28.5"
        cy="14.5"
        rx="2.6"
        ry="3.6"
        transform="rotate(-22 28.5 14.5)"
        fill="#e5e4e0"
        opacity="0.48"
      />
    </svg>
  );
}

/**
 * Self-contained high-resolution isometric woodland diorama for the signed-in Mobile Home Puzzles Hero.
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
          <stop offset="0%" stopColor="#243a1f" />
          <stop offset="50%" stopColor="#192e17" />
          <stop offset="100%" stopColor="#101e11" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx="75%" cy="30%" r="58%">
          <stop offset="0%" stopColor="#9ad462" stopOpacity="0.48" />
          <stop offset="52%" stopColor="#568734" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#182a17" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-woodTop`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e2b470" />
          <stop offset="100%" stopColor="#b57d3e" />
        </linearGradient>
        <linearGradient id={`${uid}-woodBark`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#724420" />
          <stop offset="100%" stopColor="#3e210e" />
        </linearGradient>
        <linearGradient id={`${uid}-leafTop`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#78b14c" />
          <stop offset="100%" stopColor="#3e6b27" />
        </linearGradient>
        <linearGradient id={`${uid}-pawn`} x1="0.18" y1="0" x2="0.86" y2="1">
          <stop offset="0%" stopColor="#ace172" />
          <stop offset="46%" stopColor="#76b244" />
          <stop offset="100%" stopColor="#487724" />
        </linearGradient>
        <linearGradient id={`${uid}-scrim`} x1="0" y1="0" x2="0.65" y2="0.2">
          <stop offset="0%" stopColor="#0d180d" stopOpacity="0.52" />
          <stop offset="52%" stopColor="#0d180d" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#0d180d" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="292" height="141" fill={`url(#${uid}-bg)`} />
      <rect width="292" height="141" fill={`url(#${uid}-glow)`} />

      {/* Subtle isometric meadow grid */}
      <g opacity="0.26">
        <path
          d="M 88 22 L 146 -8 L 204 22 L 146 52 Z"
          fill="#4f7c37"
          stroke="#75a650"
          strokeWidth="1"
        />
        <path
          d="M 146 52 L 204 22 L 262 52 L 204 82 Z"
          fill="#3d642a"
          stroke="#619140"
          strokeWidth="1"
        />
        <path
          d="M 204 82 L 262 52 L 320 82 L 262 112 Z"
          fill="#4f7c37"
          stroke="#75a650"
          strokeWidth="1"
        />
      </g>

      {/* Lush woodland tree canopy */}
      <g transform="translate(46, 26)" opacity="0.86">
        <ellipse cx="36" cy="78" rx="22" ry="7" fill="#0b150b" opacity="0.45" />
        <rect x="29" y="42" width="12" height="36" rx="4" fill="#634024" />
        <ellipse cx="35" cy="36" rx="33" ry="25" fill="#294c1f" />
        <ellipse
          cx="26"
          cy="23"
          rx="27"
          ry="20"
          fill={`url(#${uid}-leafTop)`}
        />
        <ellipse cx="45" cy="29" rx="22" ry="16" fill="#4b7b30" />
        <circle cx="19" cy="17" r="10.5" fill="#8ec95b" opacity="0.48" />
      </g>

      {/* Meadow wildflowers */}
      <g opacity="0.82">
        <circle cx="122" cy="74" r="2.2" fill="#f6f7d6" />
        <circle cx="131" cy="80" r="1.8" fill="#d9ef9f" />
        <circle cx="127" cy="87" r="2" fill="#f6f7d6" />
        <circle cx="164" cy="109" r="2.2" fill="#d9ef9f" />
      </g>

      {/* Upper stepping stone */}
      <g transform="translate(142, 4)">
        <path
          d="M 28 28 L 56 14 L 56 26 L 28 40 L 0 26 L 0 14 Z"
          fill="#4a6432"
        />
        <path
          d="M 28 0 L 56 14 L 28 28 L 0 14 Z"
          fill="#8eb55d"
          stroke="#bce088"
          strokeWidth="1.1"
        />
        <ellipse
          cx="28"
          cy="14"
          rx="15"
          ry="7.5"
          fill="none"
          stroke="#6b9141"
          strokeWidth="1.2"
          opacity="0.72"
        />
      </g>

      {/* Foreground right stepping stone */}
      <g transform="translate(242, 74)">
        <path
          d="M 26 26 L 52 13 L 52 24 L 26 37 L 0 24 L 0 13 Z"
          fill="#4a6332"
        />
        <path
          d="M 26 0 L 52 13 L 26 26 L 0 13 Z"
          fill="#8fb85e"
          stroke="#bce088"
          strokeWidth="1"
        />
      </g>

      {/* Carved wood-slice plinth */}
      <g transform="translate(178, 46)">
        <ellipse
          cx="45"
          cy="50"
          rx="44"
          ry="22"
          fill="#091208"
          opacity="0.55"
        />
        <path
          d="M 45 51 L 84 31 L 84 47 Q 84 52 79 55 L 45 72 L 11 55 Q 6 52 6 47 L 6 31 Z"
          fill={`url(#${uid}-woodBark)`}
        />
        <path
          d="M 45 10 L 84 30 L 45 49 L 6 30 Z"
          fill={`url(#${uid}-woodTop)`}
          stroke="#f7da9f"
          strokeWidth="1.5"
        />
        <path
          d="M 45 16 L 73 30 L 45 43 L 17 30 Z"
          fill="none"
          stroke="#9e6930"
          strokeWidth="1.1"
          opacity="0.65"
        />
      </g>

      {/* Glossy 3D green chess pawn */}
      <g transform="translate(198, 2)">
        <ellipse cx="25" cy="72" rx="19" ry="8" fill="#2a4814" opacity="0.5" />
        <path
          d="M 9.5 65 C 9.5 56.5 16 53 25 53 C 34 53 40.5 56.5 40.5 65 C 40.5 70 33.5 73 25 73 C 16.5 73 9.5 70 9.5 65 Z"
          fill={`url(#${uid}-pawn)`}
          stroke="#39601c"
          strokeWidth="1.2"
        />
        <path
          d="M 15.5 56 C 17 44 19 36 20 32 L 30 32 C 31 36 33 44 34.5 56 Z"
          fill={`url(#${uid}-pawn)`}
        />
        <ellipse
          cx="25"
          cy="33"
          rx="11.2"
          ry="4.3"
          fill="#92ce5a"
          stroke="#446f21"
          strokeWidth="1.1"
        />
        <circle
          cx="25"
          cy="19.5"
          r="12.2"
          fill={`url(#${uid}-pawn)`}
          stroke="#3e681f"
          strokeWidth="1.2"
        />
        <ellipse
          cx="20"
          cy="15"
          rx="4"
          ry="5.5"
          transform="rotate(-24 20 15)"
          fill="#e2fac3"
          opacity="0.56"
        />
      </g>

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
      <g transform="translate(0, 5)">
        <path
          d="M 18 14 L 30 14 C 30 8 38 8 38 14 L 50 14 Q 54 14 54 18 L 54 30 C 48 30 48 38 54 38 L 54 50 Q 54 54 50 54 L 38 54 C 38 48 30 48 30 54 L 18 54 Q 14 54 14 50 L 14 38 C 8 38 8 30 14 30 L 14 18 Q 14 14 18 14 Z"
          transform="rotate(-45 32 32) scale(0.84) translate(6, 6)"
          fill={`url(#${uid}-side)`}
        />
      </g>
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
      <rect x="11" y="18" width="42" height="38" rx="8" fill="#d9ded6" />
      <rect x="11" y="16" width="42" height="36" rx="8" fill="#f3f5f1" />
      <path
        d="M 11 22 Q 11 14 19 14 L 45 14 Q 53 14 53 22 L 55 44 Q 55 49 49 49 L 15 49 Q 9 49 9 44 Z"
        fill={`url(#${uid}-cal)`}
      />
      <rect x="20" y="9" width="6" height="12" rx="3" fill="#527d2c" />
      <rect x="38" y="9" width="6" height="12" rx="3" fill="#527d2c" />
      <circle cx="23" cy="12" r="1.8" fill="#c7e89b" />
      <circle cx="41" cy="12" r="1.8" fill="#c7e89b" />
      <path
        d="M 24 27 L 29 27 C 29 23 35 23 35 27 L 40 27 L 40 32 C 44 32 44 38 40 38 L 40 43 L 24 43 L 24 38 C 20 38 20 32 24 32 Z"
        fill="#ffffff"
      />
    </svg>
  );
}

/** 2x2 green/cream chessboard + refined target ring icon (Openings tile). */
export function OpeningsBoardTargetIcon({
  size = 60,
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
      <clipPath id={`${uid}-clip`}>
        <rect x="10" y="10" width="44" height="44" rx="10" />
      </clipPath>
      <rect x="10" y="13" width="44" height="44" rx="10" fill="#465e30" />
      <g clipPath={`url(#${uid}-clip)`}>
        <rect x="10" y="10" width="22" height="22" fill="#f0f0e0" />
        <rect x="32" y="10" width="22" height="22" fill="#7da356" />
        <rect x="10" y="32" width="22" height="22" fill="#7da356" />
        <rect x="32" y="32" width="22" height="22" fill="#f0f0e0" />
      </g>
      <circle
        cx="32"
        cy="32"
        r="13.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3.4"
      />
      <path
        d="M 32 13 V 20 M 32 44 V 51 M 13 32 H 20 M 44 32 H 51"
        stroke="#ffffff"
        strokeWidth="3.2"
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

/** Crisp action illustrations for the Friends carousel utility cards and Play page hero. */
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
        <ellipse
          cx="30"
          cy="53"
          rx="15.5"
          ry="4.8"
          fill="#d9d6cf"
          stroke="#7f7c76"
          strokeWidth="1.4"
        />
        <path
          d="M 18 51.5 C 19 42 22.5 35.5 25 30.5 L 35 30.5 C 37.5 35.5 41 42 42 51.5 Z"
          fill="#f4f2ec"
          stroke="#7f7c76"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <ellipse
          cx="30"
          cy="31"
          rx="7.5"
          ry="2.6"
          fill="#e7e4dc"
          stroke="#7f7c76"
          strokeWidth="1.3"
        />
        <circle
          cx="30"
          cy="24.2"
          r="7.8"
          fill="#ffffff"
          stroke="#7f7c76"
          strokeWidth="1.5"
        />
        <path
          d="M 54 14 C 48 9.5 35 9.5 27.5 15.5 L 18.5 23.5 C 16.5 25.5 17.5 28.8 20.5 28.5 L 29.5 26 L 34.5 32 C 37.5 35 44.5 33 49 27 L 55.5 19.5 Z"
          fill="#dcb085"
          stroke="#9c734d"
          strokeWidth="1.5"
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

/** Play page centered-row icons matching Chess.com iOS Play screen. */
export function PlayModeRowIcon({
  kind,
  size = 28,
}: {
  kind: 'friend' | 'bots' | 'person';
  size?: number;
}) {
  if (kind === 'friend') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="20.5" cy="10.5" r="4.5" fill="#d9b489" />
        <path d="M 14 25 C 14 19.5 27 19.5 27 25 Z" fill="#6d7c8d" />
        <circle cx="12" cy="12" r="5" fill="#8f6343" />
        <path d="M 4.5 26 C 4.5 20 19.5 20 19.5 26 Z" fill="#3f8cd6" />
      </svg>
    );
  }
  if (kind === 'bots') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <rect x="5" y="6" width="22" height="17" rx="4.5" fill="#d4e0ec" />
        <rect x="8" y="9" width="16" height="11" rx="2.5" fill="#4f83b8" />
        <circle cx="13" cy="14" r="1.6" fill="#ffffff" />
        <circle cx="19" cy="14" r="1.6" fill="#ffffff" />
        <path
          d="M 13 17.3 Q 16 19.3 19 17.3"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <rect x="13" y="23" width="6" height="2.6" rx="1" fill="#9fb0c0" />
        <rect x="10" y="25.5" width="12" height="2.4" rx="1.2" fill="#bac8d4" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect
        x="7"
        y="3"
        width="18"
        height="26"
        rx="3.5"
        fill="#3a3936"
        stroke="#6f6d68"
        strokeWidth="1.4"
      />
      <rect x="9.5" y="8" width="13" height="16" rx="1.5" fill="#eeeed2" />
      <rect x="9.5" y="8" width="4.3" height="4" fill="#779954" />
      <rect x="18.1" y="8" width="4.4" height="4" fill="#779954" />
      <rect x="13.8" y="12" width="4.3" height="4" fill="#779954" />
      <rect x="9.5" y="16" width="4.3" height="4" fill="#779954" />
      <rect x="18.1" y="16" width="4.4" height="4" fill="#779954" />
      <rect x="13.8" y="20" width="4.3" height="4" fill="#779954" />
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
