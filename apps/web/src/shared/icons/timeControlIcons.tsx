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

/** Crisp flat-cel-shaded green stopwatch with green crown & teardrop needle (Rapid). */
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
        <clipPath id={`${uid}-dial`}>
          <circle cx="32" cy="36.5" r="15.8" />
        </clipPath>
      </defs>
      {/* Green top stem & crown button */}
      <rect x="28.5" y="10.5" width="7" height="6.5" fill="#639632" />
      <rect x="23" y="5" width="18" height="6.5" rx="3" fill="#88c24f" />
      <path
        d="M 35 5 H 38 Q 41 5 41 8.25 Q 41 11.5 38 11.5 H 35 Z"
        fill="#6ca038"
      />
      {/* Main emerald stopwatch body */}
      <circle cx="32" cy="36.5" r="22.5" fill="#85bc4d" />
      {/* Subtle lower-right ring cel shade */}
      <path
        d="M 48 20.8 A 22.5 22.5 0 0 1 16.2 52.2 A 22.5 22.5 0 0 0 48 20.8 Z"
        fill="#669935"
        opacity="0.55"
      />
      {/* Crisp white dial face with subtle inner crescent shade */}
      <g clipPath={`url(#${uid}-dial)`}>
        <circle cx="32" cy="36.5" r="16" fill="#ffffff" />
        <path
          d="M 43.5 24 C 46.2 29.5 46 37.5 41 43.5 C 36 49.2 28.5 51.5 21 50.2 L 48 53 V 23 Z"
          fill="#e2e5df"
        />
      </g>
      {/* Iconic dark teardrop pointer needle at 12 o'clock */}
      <path
        d="M 32 23.5 L 36.2 37.2 A 4.4 4.4 0 1 1 27.8 37.2 Z"
        fill="#4d4c49"
      />
      <path
        d="M 32 23.5 L 27.8 37.2 A 4.4 4.4 0 0 0 32 41.6 Z"
        fill="#6c6a66"
      />
    </svg>
  );
}

/** Chunky flat-cel-shaded golden bullet with speed streaks (Bullet). */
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
        <clipPath id={`${uid}-shell`}>
          <path d="M 21 38 L 21 26 C 21 13.5 26.5 4.5 33 3.5 C 39.5 4.5 45 13.5 45 26 L 45 38 Q 45 43.5 39.5 44.5 L 39.5 48.5 Q 39.5 51 33 51 Q 26.5 51 26.5 48.5 L 26.5 44.5 Q 21 43.5 21 38 Z" />
        </clipPath>
      </defs>
      {/* Subtle diagonal speed streaks */}
      <g
        stroke="#8d8b85"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.65"
      >
        <line x1="11" y1="36" x2="18.5" y2="28.5" />
        <line x1="13" y1="50" x2="24" y2="39" />
        <line x1="25" y1="53" x2="32.5" y2="45.5" />
      </g>
      <g transform="rotate(42 35 28)">
        <g clipPath={`url(#${uid}-shell)`}>
          {/* Main bright gold fill */}
          <rect x="18" y="2" width="30" height="52" fill="#f5cc4c" />
          {/* Right-side warm amber cel shade */}
          <path
            d="M 35 3 C 39 10 39 24 38 45 L 37 52 H 47 V 3 Z"
            fill="#d99c22"
          />
          {/* Left specular highlight band */}
          <path
            d="M 27.5 9 C 25.8 14 25.5 22 25.5 42"
            stroke="#fff1a6"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.78"
          />
          {/* Casing ring separator line */}
          <path
            d="M 20 34 Q 33 37.5 46 34"
            fill="none"
            stroke="#c98d1a"
            strokeWidth="2.4"
          />
          {/* Darker bronze base */}
          <rect x="20" y="43.5" width="26" height="9" fill="#c78b18" />
        </g>
      </g>
    </svg>
  );
}

/** Smooth plump cel-shaded yellow lightning bolt (Blitz). */
export function BlitzBoltIcon({ size = 28, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      {/* Warm amber 3D bevel edge */}
      <path
        d="M 24.5 7.5 H 44.5 Q 47.2 7.5 45.8 10.5 L 38 25.5 H 49.5 Q 52.5 25.5 50.2 28.5 L 25.8 58 Q 22.8 61.2 23.8 56.5 L 28.5 36.5 H 18.5 Q 15.5 36.5 16.5 33.2 L 22.2 10.2 Q 22.8 7.5 24.5 7.5 Z"
        transform="translate(1.5, 1.5)"
        fill="#d79b18"
      />
      {/* Main bright yellow bolt */}
      <path
        d="M 24.5 7.5 H 44.5 Q 47.2 7.5 45.8 10.5 L 38 25.5 H 49.5 Q 52.5 25.5 50.2 28.5 L 25.8 58 Q 22.8 61.2 23.8 56.5 L 28.5 36.5 H 18.5 Q 15.5 36.5 16.5 33.2 L 22.2 10.2 Q 22.8 7.5 24.5 7.5 Z"
        fill="#fde054"
      />
      {/* Crisp warm inner highlight */}
      <path
        d="M 25.2 10.5 H 35.5 L 28 33 H 20.2 Z"
        fill="#fff29c"
        opacity="0.55"
      />
    </svg>
  );
}

/** Radiant scalloped golden sun with glowing creamy-white core (Daily / Correspondence). */
export function DailySunIcon({ size = 28, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      {/* 10 smooth scalloped golden sun rays */}
      <g fill="#e4a823">
        {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
          <path
            key={deg}
            d="M 32 4.5 C 34.2 10.2 37.5 14 40 15.5 L 24 15.5 C 26.5 14 29.8 10.2 32 4.5 Z"
            transform={`rotate(${deg} 32 32)`}
          />
        ))}
      </g>
      {/* Outer golden ring */}
      <circle cx="32" cy="32" r="18.2" fill="#f7ca44" />
      {/* Inner warm glow */}
      <circle cx="32" cy="32" r="13.2" fill="#ffe67a" />
      {/* Luminous creamy-white center orb */}
      <circle cx="32" cy="32" r="9.6" fill="#fff9d6" />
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

/** Crisp beveled sky-blue stats bar chart icon. */
export function StatsBarsIcon({ size = 28, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      {/* Bar 1 */}
      <rect x="8" y="34" width="13.5" height="22" rx="3.2" fill="#2d7ec7" />
      <rect x="8" y="34" width="11.2" height="20.5" rx="2.8" fill="#4aa0ec" />
      <rect
        x="9.5"
        y="35.5"
        width="8"
        height="3.2"
        rx="1.4"
        fill="#7ac5ff"
        opacity="0.65"
      />
      {/* Bar 2 */}
      <rect x="25.2" y="22" width="13.5" height="34" rx="3.2" fill="#2d7ec7" />
      <rect
        x="25.2"
        y="22"
        width="11.2"
        height="32.5"
        rx="2.8"
        fill="#4aa0ec"
      />
      <rect
        x="26.7"
        y="23.5"
        width="8"
        height="3.2"
        rx="1.4"
        fill="#7ac5ff"
        opacity="0.65"
      />
      {/* Bar 3 */}
      <rect x="42.5" y="10" width="13.5" height="46" rx="3.2" fill="#2d7ec7" />
      <rect
        x="42.5"
        y="10"
        width="11.2"
        height="44.5"
        rx="2.8"
        fill="#4aa0ec"
      />
      <rect
        x="44"
        y="11.5"
        width="8"
        height="3.2"
        rx="1.4"
        fill="#7ac5ff"
        opacity="0.65"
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
