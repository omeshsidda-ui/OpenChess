import { useId } from 'react';
import type { IconProps } from './types';

/** Sculpted 3D emerald stopwatch with metallic crown & teardrop pointer (Rapid). */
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
        <linearGradient
          id={`${uid}-body`}
          x1="0.14"
          y1="0.06"
          x2="0.86"
          y2="0.94"
        >
          <stop offset="0%" stopColor="#a7e067" />
          <stop offset="50%" stopColor="#7bb840" />
          <stop offset="100%" stopColor="#4f8522" />
        </linearGradient>
        <linearGradient id={`${uid}-crown`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#b2e673" />
          <stop offset="100%" stopColor="#588f27" />
        </linearGradient>
        <radialGradient id={`${uid}-dial`} cx="0.38" cy="0.32" r="0.72">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="76%" stopColor="#f2f4ee" />
          <stop offset="100%" stopColor="#d6dcd0" />
        </radialGradient>
        <clipPath id={`${uid}-dial-clip`}>
          <circle cx="32" cy="36.5" r="16" />
        </clipPath>
      </defs>
      {/* Ambient contact shadow */}
      <ellipse cx="32" cy="59.5" rx="17" ry="3" fill="#000000" opacity="0.18" />
      {/* Side stopwatch pusher */}
      <rect
        x="47"
        y="16.5"
        width="6.5"
        height="5.2"
        rx="2"
        transform="rotate(38 50 19)"
        fill="#5a8f28"
      />
      {/* Top stem & beveled crown button */}
      <rect x="28.5" y="10.5" width="7" height="6.8" fill="#528224" />
      <rect
        x="22.5"
        y="4.5"
        width="19"
        height="7"
        rx="3.4"
        fill={`url(#${uid}-crown)`}
      />
      <line
        x1="25.5"
        y1="6.8"
        x2="34.5"
        y2="6.8"
        stroke="#e2ffbd"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.75"
      />
      {/* Extruded 3D bottom bezel */}
      <circle cx="32" cy="38.5" r="22.2" fill="#46751d" />
      {/* Main emerald stopwatch body */}
      <circle cx="32" cy="36.5" r="22.2" fill={`url(#${uid}-body)`} />
      {/* Top-left casing specular arc */}
      <path
        d="M 14.8 27.5 A 19.8 19.8 0 0 1 38 17.5"
        fill="none"
        stroke="#dffab8"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.68"
      />
      {/* Inner recessed rim */}
      <circle cx="32" cy="36.5" r="16.8" fill="#46751d" opacity="0.65" />
      {/* Crisp white dial face with subtle inner crescent shade */}
      <g clipPath={`url(#${uid}-dial-clip)`}>
        <circle cx="32" cy="36.5" r="16" fill={`url(#${uid}-dial)`} />
        <path
          d="M 43.5 24 C 46.2 29.5 46 37.5 41 43.5 C 36 49.2 28.5 51.5 21 50.2 L 48 53 V 23 Z"
          fill="#d4dbd0"
          opacity="0.55"
        />
      </g>
      {/* Iconic dark teardrop pointer needle at 12 o'clock */}
      <path
        d="M 32 23.2 L 36.4 37.2 A 4.6 4.6 0 1 1 27.6 37.2 Z"
        fill="#403f3c"
      />
      <path
        d="M 32 23.2 L 27.6 37.2 A 4.6 4.6 0 0 0 32 41.8 Z"
        fill="#666460"
      />
      <circle cx="31.2" cy="36.2" r="1.4" fill="#d9d7d0" opacity="0.7" />
    </svg>
  );
}

/** Sculpted glossy 3D golden bullet with crisp speed streaks (Bullet). */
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
        <linearGradient
          id={`${uid}-brass`}
          x1="0.1"
          y1="0.2"
          x2="0.92"
          y2="0.8"
        >
          <stop offset="0%" stopColor="#fff3ab" />
          <stop offset="38%" stopColor="#f7cc45" />
          <stop offset="78%" stopColor="#de9a1b" />
          <stop offset="100%" stopColor="#ad6d0b" />
        </linearGradient>
        <linearGradient id={`${uid}-tail`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#e8a825" />
          <stop offset="55%" stopColor="#c98512" />
          <stop offset="100%" stopColor="#945a06" />
        </linearGradient>
        <clipPath id={`${uid}-shell`}>
          <path d="M 21 38 L 21 26 C 21 13.2 26.5 4.2 33 3.2 C 39.5 4.2 45 13.2 45 26 L 45 38 Q 45 43.5 39.5 44.5 L 39.5 48.5 Q 39.5 51.2 33 51.2 Q 26.5 51.2 26.5 48.5 L 26.5 44.5 Q 21 43.5 21 38 Z" />
        </clipPath>
      </defs>
      {/* Crisp warm-amber speed streaks readable in Dark & Light modes */}
      <g
        stroke="#d49f35"
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.72"
      >
        <line x1="10" y1="36.5" x2="18.5" y2="28" />
        <line x1="12.5" y1="50.5" x2="24" y2="39" />
        <line x1="25" y1="53.5" x2="32.5" y2="46" />
      </g>
      <g transform="rotate(42 35 28)">
        <g clipPath={`url(#${uid}-shell)`}>
          <rect
            x="18"
            y="2"
            width="30"
            height="52"
            fill={`url(#${uid}-brass)`}
          />
          {/* Left metallic specular ribbon */}
          <path
            d="M 27.2 8.5 C 25.5 14 25.2 22 25.2 41.5"
            stroke="#fffad4"
            strokeWidth="3.6"
            strokeLinecap="round"
            opacity="0.88"
          />
          {/* Nose tip glint */}
          <ellipse
            cx="30.5"
            cy="9.5"
            rx="2.2"
            ry="4"
            fill="#ffffff"
            opacity="0.58"
          />
          {/* Casing ring groove */}
          <path
            d="M 20 34.5 Q 33 38 46 34.5"
            fill="none"
            stroke="#a86a0b"
            strokeWidth="2.4"
          />
          {/* Deeper bronze tail casing */}
          <rect
            x="20"
            y="43.2"
            width="26"
            height="9.5"
            fill={`url(#${uid}-tail)`}
          />
        </g>
      </g>
    </svg>
  );
}

/** Sculpted glossy 3D yellow-gold lightning bolt (Blitz). */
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
        <linearGradient
          id={`${uid}-bolt`}
          x1="0.15"
          y1="0.04"
          x2="0.85"
          y2="0.96"
        >
          <stop offset="0%" stopColor="#fff48f" />
          <stop offset="46%" stopColor="#ffdc40" />
          <stop offset="100%" stopColor="#eba315" />
        </linearGradient>
      </defs>
      {/* Extruded 3D amber bevel edge */}
      <path
        d="M 24.5 7 H 44.8 Q 47.6 7 46.2 10.2 L 38.2 25.5 H 49.8 Q 52.8 25.5 50.4 28.6 L 25.6 58.2 Q 22.6 61.5 23.6 56.8 L 28.4 36.5 H 18.2 Q 15.2 36.5 16.2 33.2 L 22 10 Q 22.6 7 24.5 7 Z"
        transform="translate(2.2, 2.2)"
        fill="#b87609"
      />
      {/* Main sculpted golden lightning bolt */}
      <path
        d="M 24.5 7 H 44.8 Q 47.6 7 46.2 10.2 L 38.2 25.5 H 49.8 Q 52.8 25.5 50.4 28.6 L 25.6 58.2 Q 22.6 61.5 23.6 56.8 L 28.4 36.5 H 18.2 Q 15.2 36.5 16.2 33.2 L 22 10 Q 22.6 7 24.5 7 Z"
        fill={`url(#${uid}-bolt)`}
      />
      {/* Upper-left luminous facet highlight */}
      <path
        d="M 25.2 9.8 H 37.5 L 29.2 33.2 H 19.6 Z"
        fill="#fff9c4"
        opacity="0.62"
      />
      {/* Subtle lower-right edge glint */}
      <path
        d="M 35 28.2 H 46 L 27 51.5"
        fill="none"
        stroke="#fff6b8"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.45"
      />
    </svg>
  );
}

/** Radiant 3D sculpted golden-amber sun with luminous spherical core (Daily / Correspondence). */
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
        <linearGradient id={`${uid}-rays`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#ffd147" />
          <stop offset="55%" stopColor="#eb9b17" />
          <stop offset="100%" stopColor="#c46e08" />
        </linearGradient>
        <radialGradient id={`${uid}-orb`} cx="0.34" cy="0.3" r="0.72">
          <stop offset="0%" stopColor="#fffbe0" />
          <stop offset="48%" stopColor="#ffe169" />
          <stop offset="85%" stopColor="#f2a91d" />
          <stop offset="100%" stopColor="#cf780a" />
        </radialGradient>
      </defs>
      {/* Subtle warm back shadow */}
      <circle cx="32" cy="34" r="19" fill="#a85b05" opacity="0.28" />
      {/* 10 sculpted 3D golden sun rays */}
      <g fill={`url(#${uid}-rays)`}>
        {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
          <path
            key={deg}
            d="M 32 4.5 C 34.4 10.5 37.8 14 40.5 15.8 L 23.5 15.8 C 26.2 14 29.6 10.5 32 4.5 Z"
            transform={`rotate(${deg} 32 32)`}
          />
        ))}
      </g>
      {/* Outer beveled amber rim (high contrast in Light mode) */}
      <circle cx="32" cy="33.2" r="18.2" fill="#cc790a" />
      {/* Spherical radiant golden core */}
      <circle cx="32" cy="32" r="18" fill={`url(#${uid}-orb)`} />
      {/* Crisp top-left glossy orb sheen */}
      <ellipse
        cx="26.2"
        cy="25.5"
        rx="6"
        ry="3.8"
        transform="rotate(-32 26.2 25.5)"
        fill="#ffffff"
        opacity="0.72"
      />
    </svg>
  );
}

/** Sculpted 3D royal gold chess crown with recessed back-rim & jewel finials (Classical). */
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
        <linearGradient
          id={`${uid}-cc-crown`}
          x1="0.12"
          y1="0.06"
          x2="0.88"
          y2="0.94"
        >
          <stop offset="0%" stopColor="#fff3ab" />
          <stop offset="46%" stopColor="#f7be36" />
          <stop offset="100%" stopColor="#c4740e" />
        </linearGradient>
        <linearGradient id={`${uid}-cc-band`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#e8a423" />
          <stop offset="50%" stopColor="#c97d10" />
          <stop offset="100%" stopColor="#945507" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse
        cx="32"
        cy="56.5"
        rx="22"
        ry="3.6"
        fill="#000000"
        opacity="0.2"
      />
      {/* Recessed inner crown back-rim for true 3D depth */}
      <path d="M 13 46 L 21 25 L 32 34 L 43 25 L 51 46 Z" fill="#965609" />
      {/* Main sculpted front crown peaks */}
      <path
        d="M 9.5 47 L 13 21.5 L 24 32 L 32 14.5 L 40 32 L 51 21.5 L 54.5 47 Z"
        fill={`url(#${uid}-cc-crown)`}
      />
      {/* Right-side facet shadow */}
      <path
        d="M 32 14.5 L 40 32 L 51 21.5 L 54.5 47 H 32 Z"
        fill="#b86b0a"
        opacity="0.26"
      />
      {/* Left specular highlight edge */}
      <path
        d="M 13.8 25.5 L 12 43.5 M 31.4 18 L 25.5 31.5"
        stroke="#fff9d1"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Sculpted glossy crown jewels */}
      <circle cx="13" cy="18.5" r="3.8" fill={`url(#${uid}-cc-crown)`} />
      <circle cx="11.9" cy="17.3" r="1.3" fill="#ffffff" opacity="0.88" />
      <circle cx="32" cy="11.8" r="4.5" fill={`url(#${uid}-cc-crown)`} />
      <circle cx="30.6" cy="10.4" r="1.6" fill="#ffffff" opacity="0.9" />
      <circle cx="51" cy="18.5" r="3.8" fill={`url(#${uid}-cc-crown)`} />
      <circle cx="49.9" cy="17.3" r="1.3" fill="#ffffff" opacity="0.88" />
      {/* Curved 3D crown base band */}
      <path
        d="M 10 47.5 Q 32 45 54 47.5 V 52.5 Q 32 55.5 10 52.5 Z"
        fill={`url(#${uid}-cc-band)`}
      />
      <path
        d="M 15 49 Q 32 47.4 49 49"
        fill="none"
        stroke="#ffea99"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Center emerald crown gem */}
      <circle cx="32" cy="40.2" r="3.1" fill="#7dc43d" />
      <circle cx="31.2" cy="39.3" r="1" fill="#e6ffbf" opacity="0.85" />
    </svg>
  );
}

/** Friendly 3D glossy blue-silver robot monitor (Play Bots flyout, row & Game History vs-Bot). */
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
        <linearGradient id={`${uid}-shell`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#f5f9fe" />
          <stop offset="56%" stopColor="#cbdceb" />
          <stop offset="100%" stopColor="#8ea8c4" />
        </linearGradient>
        <linearGradient id={`${uid}-screen`} x1="0.12" y1="0" x2="0.88" y2="1">
          <stop offset="0%" stopColor="#7ac0fa" />
          <stop offset="52%" stopColor="#4588cc" />
          <stop offset="100%" stopColor="#295c94" />
        </linearGradient>
      </defs>
      {/* Ambient contact shadow */}
      <ellipse
        cx="32"
        cy="58.5"
        rx="18"
        ry="3.2"
        fill="#000000"
        opacity="0.2"
      />
      {/* Stand neck & beveled foot */}
      <rect x="25.5" y="45" width="13" height="8" rx="2" fill="#7a93ad" />
      <rect x="18" y="53" width="28" height="5" rx="2.5" fill="#6f87a1" />
      <rect
        x="18"
        y="51"
        width="28"
        height="5.5"
        rx="2.75"
        fill={`url(#${uid}-shell)`}
      />
      {/* Side antenna pods */}
      <rect x="3.5" y="21.5" width="6" height="13" rx="3" fill="#98b1cc" />
      <rect x="54.5" y="21.5" width="6" height="13" rx="3" fill="#829bb8" />
      <line
        x1="5.6"
        y1="24"
        x2="5.6"
        y2="30"
        stroke="#e8f2fc"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Extruded 3D monitor bottom bevel */}
      <rect x="8" y="12.5" width="48" height="36.5" rx="10.5" fill="#738ca8" />
      {/* Main beveled silver monitor casing */}
      <rect
        x="8"
        y="9"
        width="48"
        height="36.5"
        rx="10.5"
        fill={`url(#${uid}-shell)`}
      />
      {/* Top-left glossy rim highlight */}
      <path
        d="M 16 11.4 H 46"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.82"
      />
      {/* Recessed glowing blue screen */}
      <rect x="14" y="15" width="36" height="24.5" rx="6.2" fill="#234f80" />
      <rect
        x="14.5"
        y="15.8"
        width="35"
        height="23.5"
        rx="5.6"
        fill={`url(#${uid}-screen)`}
      />
      {/* Diagonal glass screen gloss */}
      <path
        d="M 17 17.5 L 34 17.5 L 22.5 37.5 L 17 37.5 Z"
        fill="#ffffff"
        opacity="0.18"
      />
      {/* Happy glowing bot face */}
      <circle cx="25.5" cy="25.8" r="3.4" fill="#ffffff" />
      <circle cx="38.5" cy="25.8" r="3.4" fill="#ffffff" />
      <path
        d="M 25.5 32.8 Q 32 37.2 38.5 32.8"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Sculpted 3D sky-blue gradient bar chart pillars (Profile & Stats). */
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
        <linearGradient id={`${uid}-sb-front`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#7ccfff" />
          <stop offset="52%" stopColor="#3c9be8" />
          <stop offset="100%" stopColor="#1f6db8" />
        </linearGradient>
        <linearGradient id={`${uid}-sb-side`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2673bd" />
          <stop offset="100%" stopColor="#164b80" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse
        cx="32"
        cy="57.5"
        rx="23"
        ry="3.5"
        fill="#000000"
        opacity="0.2"
      />
      {/* Bar 1 */}
      <rect
        x="9.5"
        y="34"
        width="13.5"
        height="22"
        rx="3.4"
        fill={`url(#${uid}-sb-side)`}
      />
      <rect
        x="7.5"
        y="32.5"
        width="12.5"
        height="22.5"
        rx="3.2"
        fill={`url(#${uid}-sb-front)`}
      />
      <line
        x1="10.2"
        y1="35.2"
        x2="17"
        y2="35.2"
        stroke="#d4f0ff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.78"
      />
      {/* Bar 2 */}
      <rect
        x="26.5"
        y="21.5"
        width="13.5"
        height="34.5"
        rx="3.4"
        fill={`url(#${uid}-sb-side)`}
      />
      <rect
        x="24.5"
        y="20"
        width="12.5"
        height="35"
        rx="3.2"
        fill={`url(#${uid}-sb-front)`}
      />
      <line
        x1="27.2"
        y1="22.7"
        x2="34"
        y2="22.7"
        stroke="#d4f0ff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.78"
      />
      {/* Bar 3 */}
      <rect
        x="43.5"
        y="9.5"
        width="13.5"
        height="46.5"
        rx="3.4"
        fill={`url(#${uid}-sb-side)`}
      />
      <rect
        x="41.5"
        y="8"
        width="12.5"
        height="47"
        rx="3.2"
        fill={`url(#${uid}-sb-front)`}
      />
      <line
        x1="44.2"
        y1="10.7"
        x2="51"
        y2="10.7"
        stroke="#d4f0ff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.78"
      />
    </svg>
  );
}
