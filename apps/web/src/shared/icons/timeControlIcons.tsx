import { useId } from 'react';

export interface IconProps {
  size?: number;
  className?: string;
}

export type RatingIconKind =
  | 'rapid'
  | 'bullet'
  | 'blitz'
  | 'correspondence'
  | 'classical'
  | 'puzzle'
  | 'stats';

/** 3D glossy emerald stopwatch with metallic silver crown & angled pusher (Rapid). */
export function RapidStopwatchIcon({ size = 28, className }: IconProps) {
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
        <linearGradient id={`${uid}-ring`} x1="0" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#9ad85c" />
          <stop offset="52%" stopColor="#77b43e" />
          <stop offset="100%" stopColor="#4c7d20" />
        </linearGradient>
        <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#eef2f6" />
          <stop offset="55%" stopColor="#b8c1ca" />
          <stop offset="100%" stopColor="#7f8a94" />
        </linearGradient>
        <radialGradient id={`${uid}-face`} cx="40%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="78%" stopColor="#eef2ea" />
          <stop offset="100%" stopColor="#d7dfd1" />
        </radialGradient>
      </defs>
      {/* Top stem & crown */}
      <rect
        x="27.5"
        y="9.5"
        width="9"
        height="7.5"
        rx="2"
        fill={`url(#${uid}-metal)`}
      />
      <rect
        x="22.5"
        y="5"
        width="19"
        height="6"
        rx="3"
        fill={`url(#${uid}-metal)`}
        stroke="#6b757e"
        strokeWidth="1"
      />
      {/* Angled right pusher */}
      <rect
        x="45.5"
        y="12.5"
        width="8.5"
        height="5.5"
        rx="2.4"
        transform="rotate(38 49.5 15.2)"
        fill={`url(#${uid}-metal)`}
        stroke="#6b757e"
        strokeWidth="0.9"
      />
      {/* Bottom 3D rim depth */}
      <circle cx="32" cy="38.2" r="22.2" fill="#3a6317" />
      {/* Main glossy emerald body */}
      <circle cx="32" cy="36.2" r="22.2" fill={`url(#${uid}-ring)`} />
      {/* Subtle top bezel gloss */}
      <path
        d="M 15.5 27 A 18.5 18.5 0 0 1 48.5 27"
        fill="none"
        stroke="#c5f192"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Recessed white dial face */}
      <circle
        cx="32"
        cy="36.2"
        r="16.4"
        fill={`url(#${uid}-face)`}
        stroke="#4f8222"
        strokeWidth="1.6"
      />
      {/* Quarter ticks */}
      <g stroke="#7a8c6c" strokeWidth="2.1" strokeLinecap="round">
        <line x1="32" y1="22.8" x2="32" y2="25.4" />
        <line x1="32" y1="47" x2="32" y2="49.6" />
        <line x1="18.6" y1="36.2" x2="21.2" y2="36.2" />
        <line x1="42.8" y1="36.2" x2="45.4" y2="36.2" />
      </g>
      {/* Crisp clock hands */}
      <path
        d="M 32 36.2 L 32 26.8 M 32 36.2 L 39.2 31.8"
        stroke="#2f3a25"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="36.2" r="2.7" fill="#599128" />
    </svg>
  );
}

/** Tilted 3D metallic gold/brass bullet shell with specular sheen & speed lines (Bullet). */
export function BulletIcon({ size = 28, className }: IconProps) {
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
        <linearGradient id={`${uid}-tip`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff3b5" />
          <stop offset="42%" stopColor="#f2b942" />
          <stop offset="100%" stopColor="#b06a14" />
        </linearGradient>
        <linearGradient id={`${uid}-casing`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fae084" />
          <stop offset="55%" stopColor="#d49326" />
          <stop offset="100%" stopColor="#8e580e" />
        </linearGradient>
      </defs>
      {/* Motion trails */}
      <g
        stroke="#c99330"
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.62"
      >
        <line x1="10" y1="45" x2="18" y2="37" />
        <line x1="16" y1="53" x2="24" y2="45" />
      </g>
      <g transform="rotate(42 34 30)">
        {/* Rim base */}
        <rect x="22.5" y="46" width="23" height="5.5" rx="2.4" fill="#8f5910" />
        <rect
          x="23.5"
          y="45"
          width="21"
          height="4.2"
          rx="1.8"
          fill={`url(#${uid}-casing)`}
        />
        {/* Main brass casing */}
        <rect
          x="24.2"
          y="25"
          width="19.6"
          height="20.5"
          rx="1.8"
          fill={`url(#${uid}-casing)`}
        />
        {/* Recessed neck collar */}
        <rect x="24.2" y="25" width="19.6" height="3.2" fill="#996111" />
        {/* Ogive bullet tip */}
        <path
          d="M 24.5 25.5 C 24.5 14 29 5.5 34 4.5 C 39 5.5 43.5 14 43.5 25.5 Z"
          fill={`url(#${uid}-tip)`}
        />
        {/* Specular gloss streak */}
        <path
          d="M 29.5 10.5 C 28 15 27.8 20 27.8 41.5"
          stroke="#fff9d6"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.72"
        />
      </g>
    </svg>
  );
}

/** Faceted 3D electric yellow-gold lightning bolt (Blitz). */
export function BlitzBoltIcon({ size = 28, className }: IconProps) {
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
        <linearGradient id={`${uid}-bolt`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#fff37a" />
          <stop offset="48%" stopColor="#f9c823" />
          <stop offset="100%" stopColor="#df8f0c" />
        </linearGradient>
      </defs>
      {/* Subtle bottom extrusion */}
      <path
        d="M 38 7 L 15 36.5 L 30.2 36.5 L 25.8 59.5 L 50 28.5 L 34.4 28.5 Z"
        fill="#a86407"
      />
      {/* Main beveled bolt */}
      <path
        d="M 37.5 5 L 14.5 34.5 L 29.8 34.5 L 25.2 57.5 L 49.5 26.5 L 34 26.5 Z"
        fill={`url(#${uid}-bolt)`}
        stroke="#ffe978"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Inner facet highlight */}
      <path
        d="M 35.8 9.5 L 19.2 31.8 L 31.4 31.8 L 33.4 22.8 Z"
        fill="#fff8b0"
        opacity="0.52"
      />
    </svg>
  );
}

/** Glowing 3D golden sun with symmetrical sculpted rays (Daily / Correspondence). */
export function DailySunIcon({ size = 28, className }: IconProps) {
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
        <radialGradient id={`${uid}-sun`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fff49a" />
          <stop offset="55%" stopColor="#f8c82f" />
          <stop offset="100%" stopColor="#dc8f10" />
        </radialGradient>
      </defs>
      {/* 8 sculpted sun rays */}
      <g fill="#f0ab1b" stroke="#c87e0c" strokeWidth="1.1">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <path
            key={deg}
            d="M 32 4.5 L 36.2 14.5 L 27.8 14.5 Z"
            transform={`rotate(${deg} 32 32)`}
            strokeLinejoin="round"
          />
        ))}
      </g>
      {/* Core depth */}
      <circle cx="32" cy="33.5" r="15.2" fill="#ba7309" />
      {/* Sun orb */}
      <circle
        cx="32"
        cy="32"
        r="15.2"
        fill={`url(#${uid}-sun)`}
        stroke="#ffe887"
        strokeWidth="1.2"
      />
      {/* Specular highlight */}
      <ellipse
        cx="27.2"
        cy="26.5"
        rx="5"
        ry="3.2"
        transform="rotate(-28 27.2 26.5)"
        fill="#fffbe0"
        opacity="0.65"
      />
    </svg>
  );
}

/** Sculpted 3D gold chess crown (Classical). */
export function ClassicalCrownIcon({ size = 28, className }: IconProps) {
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
        <linearGradient id={`${uid}-crown`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#ffe586" />
          <stop offset="52%" stopColor="#e8a131" />
          <stop offset="100%" stopColor="#b06512" />
        </linearGradient>
      </defs>
      {/* Crown peaks & body */}
      <path
        d="M 10 47 L 13.5 21 L 24 31.5 L 32 14 L 40 31.5 L 50.5 21 L 54 47 Z"
        fill={`url(#${uid}-crown)`}
        stroke="#9f5a0d"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Peak jewels */}
      <circle
        cx="13.5"
        cy="18.5"
        r="3.4"
        fill="#ffe894"
        stroke="#b06512"
        strokeWidth="1.1"
      />
      <circle
        cx="32"
        cy="11.5"
        r="4"
        fill="#fff0ad"
        stroke="#b06512"
        strokeWidth="1.1"
      />
      <circle
        cx="50.5"
        cy="18.5"
        r="3.4"
        fill="#ffe894"
        stroke="#b06512"
        strokeWidth="1.1"
      />
      {/* Base band */}
      <rect
        x="10.5"
        y="46.5"
        width="43"
        height="7.5"
        rx="3.4"
        fill="#c27416"
        stroke="#8d4e09"
        strokeWidth="1.3"
      />
      <rect
        x="14"
        y="48.5"
        width="36"
        height="2.2"
        rx="1.1"
        fill="#ffe288"
        opacity="0.65"
      />
    </svg>
  );
}

/** Friendly 3D glossy blue-silver robot monitor (Play Bots row & Game History vs-Bot icon). */
export function BotMonitorIcon({ size = 28, className }: IconProps) {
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
        <linearGradient id={`${uid}-shell`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#eef5fc" />
          <stop offset="68%" stopColor="#c7d8ea" />
          <stop offset="100%" stopColor="#94adc8" />
        </linearGradient>
        <linearGradient id={`${uid}-screen`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#65a2e0" />
          <stop offset="55%" stopColor="#417bb8" />
          <stop offset="100%" stopColor="#2a5788" />
        </linearGradient>
      </defs>
      {/* Stand base */}
      <rect x="25.5" y="45" width="13" height="8" rx="2" fill="#89a1bc" />
      <rect
        x="18.5"
        y="51.5"
        width="27"
        height="6"
        rx="3"
        fill={`url(#${uid}-shell)`}
        stroke="#7e95b0"
        strokeWidth="1.2"
      />
      {/* Antenna ears */}
      <rect x="4" y="22" width="5.5" height="12" rx="2.7" fill="#9fb5cd" />
      <rect x="54.5" y="22" width="5.5" height="12" rx="2.7" fill="#9fb5cd" />
      {/* Monitor body bottom bevel */}
      <rect x="8.5" y="12.5" width="47" height="36" rx="10" fill="#7c94b0" />
      {/* Main monitor casing */}
      <rect
        x="8.5"
        y="9.5"
        width="47"
        height="36"
        rx="10"
        fill={`url(#${uid}-shell)`}
        stroke="#ffffff"
        strokeWidth="1"
      />
      {/* Recessed screen */}
      <rect
        x="14.5"
        y="15.5"
        width="35"
        height="24"
        rx="6"
        fill={`url(#${uid}-screen)`}
      />
      {/* Diagonal screen gloss */}
      <path
        d="M 17 17.5 L 33 17.5 L 22 37.5 L 17 37.5 Z"
        fill="#ffffff"
        opacity="0.14"
      />
      {/* Happy bot face */}
      <circle cx="25.5" cy="25.8" r="3.2" fill="#ffffff" />
      <circle cx="38.5" cy="25.8" r="3.2" fill="#ffffff" />
      <path
        d="M 25.5 32.5 Q 32 36.8 38.5 32.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Compact 3D stats bar chart icon. */
export function StatsBarsIcon({ size = 28, className }: IconProps) {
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
        <linearGradient id={`${uid}-bar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#65b8ff" />
          <stop offset="100%" stopColor="#2673c4" />
        </linearGradient>
      </defs>
      <rect
        x="8"
        y="34"
        width="13"
        height="22"
        rx="3.5"
        fill={`url(#${uid}-bar)`}
      />
      <rect
        x="25.5"
        y="22"
        width="13"
        height="34"
        rx="3.5"
        fill={`url(#${uid}-bar)`}
      />
      <rect
        x="43"
        y="10"
        width="13"
        height="46"
        rx="3.5"
        fill={`url(#${uid}-bar)`}
      />
    </svg>
  );
}

/** Unified dispatcher for Rating / Time-Control icons. */
export function RatingCategoryIcon({
  kind,
  size = 28,
  className,
}: {
  kind: RatingIconKind;
  size?: number;
  className?: string;
}) {
  if (kind === 'rapid')
    return <RapidStopwatchIcon size={size} className={className} />;
  if (kind === 'bullet')
    return <BulletIcon size={size} className={className} />;
  if (kind === 'blitz')
    return <BlitzBoltIcon size={size} className={className} />;
  if (kind === 'correspondence')
    return <DailySunIcon size={size} className={className} />;
  if (kind === 'classical')
    return <ClassicalCrownIcon size={size} className={className} />;
  if (kind === 'stats')
    return <StatsBarsIcon size={size} className={className} />;
  return <PuzzlePieceIconInline size={size} className={className} />;
}

/** Compact inline 3D orange puzzle piece for Rating tile (avoids circular import). */
function PuzzlePieceIconInline({ size = 28, className }: IconProps) {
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
          <stop offset="0%" stopColor="#ffb766" />
          <stop offset="52%" stopColor="#ee7a28" />
          <stop offset="100%" stopColor="#cf5714" />
        </linearGradient>
        <linearGradient id={`${uid}-side`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a8410c" />
          <stop offset="100%" stopColor="#772c06" />
        </linearGradient>
      </defs>
      <g transform="translate(0, 5.5)">
        <path
          d="M 18 14 L 30 14 C 30 7.5 38 7.5 38 14 L 50 14 Q 54 14 54 18 L 54 30 C 47.5 30 47.5 38 54 38 L 54 50 Q 54 54 50 54 L 38 54 C 38 47.5 30 47.5 30 54 L 18 54 Q 14 54 14 50 L 14 38 C 7.5 38 7.5 30 14 30 L 14 18 Q 14 14 18 14 Z"
          transform="rotate(-45 32 32) scale(0.84) translate(6, 6)"
          fill={`url(#${uid}-side)`}
        />
      </g>
      <path
        d="M 18 14 L 30 14 C 30 7.5 38 7.5 38 14 L 50 14 Q 54 14 54 18 L 54 30 C 47.5 30 47.5 38 54 38 L 54 50 Q 54 54 50 54 L 38 54 C 38 47.5 30 47.5 30 54 L 18 54 Q 14 54 14 50 L 14 38 C 7.5 38 7.5 30 14 30 L 14 18 Q 14 14 18 14 Z"
        transform="rotate(-45 32 32) scale(0.84) translate(6, 6)"
        fill={`url(#${uid}-top)`}
        stroke="#ffd199"
        strokeWidth="1.2"
      />
    </svg>
  );
}
