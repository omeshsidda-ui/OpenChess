import { useId } from 'react';
import type { IconProps } from './types';

/**
 * Monochrome Chess.com-style Binoculars glyph for the 5-tab mobile bottom bar
 * (inherits currentColor so active/inactive states stay crisp).
 */
export function WatchBinocularsGlyph({ size = 22, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5.2 6.2C5.5 4.9 6.6 4 7.9 4H9.4C10.3 4 11 4.7 11 5.6V9.2H13V5.6C13 4.7 13.7 4 14.6 4H16.1C17.4 4 18.5 4.9 18.8 6.2L21.1 14.4C21.5 16.9 19.6 19.3 17 19.3C14.7 19.3 12.9 17.6 12.8 15.3V12.8H11.2V15.3C11.1 17.6 9.3 19.3 7 19.3C4.4 19.3 2.5 16.9 2.9 14.4L5.2 6.2Z"
        fill="currentColor"
      />
      <circle cx="7.1" cy="15.1" r="2.2" fill="var(--canvas, #201f1d)" />
      <circle cx="16.9" cy="15.1" r="2.2" fill="var(--canvas, #201f1d)" />
      <circle cx="6.4" cy="14.3" r="0.65" fill="currentColor" opacity="0.55" />
      <circle cx="16.2" cy="14.3" r="0.65" fill="currentColor" opacity="0.55" />
    </svg>
  );
}

/**
 * 3D cel-shaded Binoculars icon (brushed steel-slate barrels,
 * bright top-left rim highlights, glowing sky-blue optical lenses).
 */
export function WatchBinocularsIcon({ size = 28, className }: IconProps) {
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
        <linearGradient id={`${uid}-body`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#9aa6b5" />
          <stop offset="48%" stopColor="#606a78" />
          <stop offset="100%" stopColor="#353b45" />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#b8c4d1" />
          <stop offset="52%" stopColor="#727d8c" />
          <stop offset="100%" stopColor="#3f4650" />
        </linearGradient>
        <radialGradient id={`${uid}-lens`} cx="0.34" cy="0.3" r="0.72">
          <stop offset="0%" stopColor="#e3f7ff" />
          <stop offset="44%" stopColor="#73c9f5" />
          <stop offset="84%" stopColor="#2e7cb8" />
          <stop offset="100%" stopColor="#184770" />
        </radialGradient>
      </defs>
      {/* Contact shadow */}
      <ellipse
        cx="32"
        cy="54.5"
        rx="24"
        ry="4.5"
        fill="#000000"
        opacity="0.22"
      />
      {/* Center bridge & focus wheel */}
      <rect x="25" y="21" width="14" height="14" rx="3" fill="#444c57" />
      <rect x="28.5" y="15.5" width="7" height="11.5" rx="2.5" fill="#828e9e" />
      <line
        x1="32"
        y1="17"
        x2="32"
        y2="25.5"
        stroke="#2d333b"
        strokeWidth="1.5"
      />
      {/* Left & right angled barrels */}
      <path
        d="M 14 16.5 Q 15 11.5 20.5 11.5 H 26 Q 29 11.5 29 15 L 28.5 39 H 7 Z"
        fill={`url(#${uid}-body)`}
      />
      <path
        d="M 50 16.5 Q 49 11.5 43.5 11.5 H 38 Q 35 11.5 35 15 L 35.5 39 H 57 Z"
        fill={`url(#${uid}-body)`}
      />
      {/* Crisp barrel top speculars */}
      <path
        d="M 17 15 L 13 28"
        stroke="#d5e0ec"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.58"
      />
      <path
        d="M 41 14 L 40 27"
        stroke="#d5e0ec"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* Left & right objective rings */}
      <circle cx="18" cy="40.5" r="13.8" fill="#2b3138" />
      <circle cx="46" cy="40.5" r="13.8" fill="#2b3138" />
      <circle cx="18" cy="39" r="13.8" fill={`url(#${uid}-rim)`} />
      <circle cx="46" cy="39" r="13.8" fill={`url(#${uid}-rim)`} />
      {/* Inner lens bezels */}
      <circle cx="18" cy="39" r="10.2" fill="#232930" />
      <circle cx="46" cy="39" r="10.2" fill="#232930" />
      {/* Sky-blue optical lenses */}
      <circle cx="18" cy="39" r="8.6" fill={`url(#${uid}-lens)`} />
      <circle cx="46" cy="39" r="8.6" fill={`url(#${uid}-lens)`} />
      {/* Dual specular lens glints */}
      <ellipse
        cx="14.8"
        cy="35.6"
        rx="3.2"
        ry="1.8"
        transform="rotate(-32 14.8 35.6)"
        fill="#ffffff"
        opacity="0.82"
      />
      <circle cx="21.5" cy="42.4" r="1.2" fill="#ffffff" opacity="0.5" />
      <ellipse
        cx="42.8"
        cy="35.6"
        rx="3.2"
        ry="1.8"
        transform="rotate(-32 42.8 35.6)"
        fill="#ffffff"
        opacity="0.82"
      />
      <circle cx="49.5" cy="42.4" r="1.2" fill="#ffffff" opacity="0.5" />
    </svg>
  );
}

/** Sculpted 3D warm-gold tournament trophy on a walnut pedestal (Events). */
export function EventsTrophyIcon({ size = 24, className }: IconProps) {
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
          id={`${uid}-gold`}
          x1="0.12"
          y1="0.06"
          x2="0.88"
          y2="0.94"
        >
          <stop offset="0%" stopColor="#fff2a6" />
          <stop offset="48%" stopColor="#f7bc31" />
          <stop offset="100%" stopColor="#c4780c" />
        </linearGradient>
        <linearGradient id={`${uid}-wood`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#94623c" />
          <stop offset="55%" stopColor="#6e4425" />
          <stop offset="100%" stopColor="#472914" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="32" cy="59" rx="19" ry="3.4" fill="#000000" opacity="0.22" />
      {/* Sculpted cup handles */}
      <path
        d="M 18 15 H 11.5 Q 8 15 8 20.5 C 8 28.5 13.5 33 20.5 33"
        fill="none"
        stroke="#d99114"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <path
        d="M 17 15 H 12 Q 9.2 15 9.2 20"
        fill="none"
        stroke="#ffeb99"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M 46 15 H 52.5 Q 56 15 56 20.5 C 56 28.5 50.5 33 43.5 33"
        fill="none"
        stroke="#bf780b"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      {/* Stem & metallic collar */}
      <rect x="27.5" y="38.5" width="9" height="10" rx="2.2" fill="#d1880e" />
      <rect
        x="29"
        y="39.5"
        width="2.5"
        height="7"
        rx="1"
        fill="#ffe68a"
        opacity="0.6"
      />
      <rect
        x="21"
        y="46.2"
        width="22"
        height="5"
        rx="2.5"
        fill={`url(#${uid}-gold)`}
      />
      {/* Main sculpted gold cup */}
      <path
        d="M 16 10.5 H 48 V 23.5 C 48 34.5 41 41 32 41 C 23 41 16 34.5 16 23.5 Z"
        fill={`url(#${uid}-gold)`}
      />
      {/* Right cup volume shadow */}
      <path
        d="M 35 10.5 H 48 V 23.5 C 48 34.5 41 41 32 41 C 36.5 37.5 38.5 30 38.5 22 Z"
        fill="#b86b08"
        opacity="0.28"
      />
      {/* Cup inner rim hollow for true 3D depth */}
      <ellipse cx="32" cy="10.8" rx="16" ry="3.4" fill="#ffe891" />
      <ellipse
        cx="32"
        cy="11.2"
        rx="12.5"
        ry="2"
        fill="#b8710a"
        opacity="0.72"
      />
      {/* Glossy left highlight ribbon */}
      <path
        d="M 21.8 16.5 V 27.5"
        stroke="#fffbe0"
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.82"
      />
      {/* Tiered 3D walnut pedestal with gold plaque */}
      <rect x="16" y="51.5" width="32" height="7.5" rx="2.5" fill="#3b2210" />
      <rect
        x="16"
        y="49.5"
        width="32"
        height="7.5"
        rx="2.5"
        fill={`url(#${uid}-wood)`}
      />
      <rect x="25.5" y="51.8" width="13" height="3.2" rx="1.2" fill="#ffd966" />
    </svg>
  );
}

/** Sculpted glossy 3D violet Staunton chess pawn with luminous broadcast waves (Streamers). */
export function StreamersBroadcastIcon({ size = 24, className }: IconProps) {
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
          id={`${uid}-violet`}
          x1="0.14"
          y1="0.06"
          x2="0.88"
          y2="0.94"
        >
          <stop offset="0%" stopColor="#d7c2ff" />
          <stop offset="48%" stopColor="#9466f0" />
          <stop offset="100%" stopColor="#5b32b8" />
        </linearGradient>
        <linearGradient id={`${uid}-wave`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d5beff" />
          <stop offset="100%" stopColor="#7f52e0" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse
        cx="25"
        cy="56.5"
        rx="16"
        ry="3.4"
        fill="#000000"
        opacity="0.2"
      />
      {/* Luminous broadcast signal waves */}
      <path
        d="M 41 19 A 13.5 13.5 0 0 1 41 36"
        fill="none"
        stroke={`url(#${uid}-wave)`}
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M 47.5 12.5 A 22 22 0 0 1 47.5 42.5"
        fill="none"
        stroke={`url(#${uid}-wave)`}
        strokeWidth="4.2"
        strokeLinecap="round"
        opacity="0.78"
      />
      {/* Sculpted Staunton pawn base */}
      <path
        d="M 10.5 53.5 C 10.5 47.5 15.5 44 19 42.8 H 31 C 34.5 44 39.5 47.5 39.5 53.5 Q 39.5 55.5 37 55.5 H 13 Q 10.5 55.5 10.5 53.5 Z"
        fill={`url(#${uid}-violet)`}
      />
      {/* Tapered pawn trunk */}
      <path
        d="M 18 43.8 C 19.6 38.2 20.6 33.8 20.8 29.8 H 29.2 C 29.4 33.8 30.4 38.2 32 43.8 Z"
        fill={`url(#${uid}-violet)`}
      />
      {/* Curved Staunton collar */}
      <path
        d="M 16.5 29.6 Q 25 27.2 33.5 29.6 Q 34.5 31.4 32.8 32.6 H 17.2 Q 15.5 31.4 16.5 29.6 Z"
        fill="#b899fa"
      />
      {/* Spherical pawn head */}
      <circle cx="25" cy="19.5" r="9.2" fill={`url(#${uid}-violet)`} />
      {/* Crisp specular glints on head & body */}
      <ellipse
        cx="21.8"
        cy="16.2"
        rx="3.2"
        ry="2"
        transform="rotate(-28 21.8 16.2)"
        fill="#ffffff"
        opacity="0.72"
      />
      <path
        d="M 14.5 51.5 C 15.5 48.2 18 46.2 20.5 45.2"
        fill="none"
        stroke="#ede3ff"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  );
}

/** Sculpted 3D brushed-silver monitor framing a glossy emerald Staunton pawn (Live TV / Schedule). */
export function ScheduleTvIcon({ size = 24, className }: IconProps) {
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
        <linearGradient id={`${uid}-stv-frame`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#c9d5e3" />
          <stop offset="52%" stopColor="#8998a8" />
          <stop offset="100%" stopColor="#525e6b" />
        </linearGradient>
        <linearGradient
          id={`${uid}-stv-screen`}
          x1="0.1"
          y1="0"
          x2="0.9"
          y2="1"
        >
          <stop offset="0%" stopColor="#f5faef" />
          <stop offset="100%" stopColor="#d2e0c5" />
        </linearGradient>
        <linearGradient
          id={`${uid}-stv-pawn`}
          x1="0.15"
          y1="0.05"
          x2="0.88"
          y2="0.95"
        >
          <stop offset="0%" stopColor="#b3eb70" />
          <stop offset="52%" stopColor="#75b83b" />
          <stop offset="100%" stopColor="#45781b" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse
        cx="32"
        cy="57.5"
        rx="20"
        ry="3.4"
        fill="#000000"
        opacity="0.22"
      />
      {/* Stand */}
      <rect x="27" y="45" width="10" height="7" rx="1.8" fill="#63707d" />
      <rect x="19" y="51.5" width="26" height="4.8" rx="2.4" fill="#4c5763" />
      <rect
        x="19"
        y="50"
        width="26"
        height="4.8"
        rx="2.4"
        fill={`url(#${uid}-stv-frame)`}
      />
      {/* Extruded monitor bevel */}
      <rect x="7.5" y="11" width="49" height="37" rx="7" fill="#414b57" />
      {/* Brushed silver monitor casing */}
      <rect
        x="7.5"
        y="8.5"
        width="49"
        height="37"
        rx="7"
        fill={`url(#${uid}-stv-frame)`}
      />
      <line
        x1="14"
        y1="10.8"
        x2="46"
        y2="10.8"
        stroke="#f0f6fc"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.78"
      />
      {/* Recessed bright screen */}
      <rect
        x="12"
        y="13"
        width="40"
        height="28"
        rx="3.8"
        fill={`url(#${uid}-stv-screen)`}
      />
      {/* Diagonal glass sheen */}
      <path
        d="M 14 14.5 L 29 14.5 L 18 39.5 L 14 39.5 Z"
        fill="#ffffff"
        opacity="0.45"
      />
      {/* Sculpted glossy emerald Staunton pawn inside display */}
      <path
        d="M 21.5 39.5 C 21.5 35.8 25 33.8 27.5 33 H 36.5 C 39 33.8 42.5 35.8 42.5 39.5 Z"
        fill={`url(#${uid}-stv-pawn)`}
      />
      <path
        d="M 26.8 33.5 C 28 30.2 28.8 27.8 29 25.5 H 35 C 35.2 27.8 36 30.2 37.2 33.5 Z"
        fill={`url(#${uid}-stv-pawn)`}
      />
      <circle cx="32" cy="21" r="5.6" fill={`url(#${uid}-stv-pawn)`} />
      <ellipse
        cx="30"
        cy="19.2"
        rx="1.9"
        ry="1.2"
        transform="rotate(-25 30 19.2)"
        fill="#e8ffc4"
        opacity="0.82"
      />
    </svg>
  );
}

/** Sculpted 3D emerald crown with live broadcast arcs (Playing Now section header). */
export function PlayingNowIcon({ size = 24, className }: IconProps) {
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
          id={`${uid}-crown`}
          x1="0.12"
          y1="0.06"
          x2="0.88"
          y2="0.94"
        >
          <stop offset="0%" stopColor="#b9f075" />
          <stop offset="52%" stopColor="#77ba3c" />
          <stop offset="100%" stopColor="#467d1b" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="32" cy="57" rx="19" ry="3.4" fill="#000000" opacity="0.2" />
      {/* Twin live broadcast arcs above crown */}
      <path
        d="M 19 19 A 18 18 0 0 1 45 19"
        fill="none"
        stroke="#8fd14f"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M 12 12.5 A 28 28 0 0 1 52 12.5"
        fill="none"
        stroke="#66a62d"
        strokeWidth="3.8"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Extruded 3D crown base */}
      <rect x="14.5" y="47.5" width="35" height="7" rx="3.2" fill="#356114" />
      {/* Sculpted emerald chess crown */}
      <path
        d="M 14 48 L 11 26 L 23.5 34.5 L 32 21.5 L 40.5 34.5 L 53 26 L 50 48 Z"
        fill={`url(#${uid}-crown)`}
      />
      <rect
        x="14.5"
        y="45.5"
        width="35"
        height="6.8"
        rx="3.2"
        fill={`url(#${uid}-crown)`}
      />
      {/* Glossy crown specular rim */}
      <path
        d="M 18 48.2 H 38"
        stroke="#e0ffb8"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.72"
      />
      <circle cx="32" cy="36.5" r="3.2" fill="#f0ffd9" opacity="0.88" />
    </svg>
  );
}

/** Sculpted 3D beveled crimson live-signal badge icon for Streamer rows. */
export function LiveSignalIcon({ size = 24, className }: IconProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-ls-bg`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#ff6859" />
          <stop offset="52%" stopColor="#e03a2f" />
          <stop offset="100%" stopColor="#a81f16" />
        </linearGradient>
      </defs>
      {/* Extruded crimson depth */}
      <rect x="1" y="2.2" width="26" height="25.2" rx="6.5" fill="#82150e" />
      {/* Glossy crimson badge */}
      <rect
        x="1"
        y="0.8"
        width="26"
        height="25"
        rx="6.5"
        fill={`url(#${uid}-ls-bg)`}
      />
      {/* Top glossy highlight */}
      <line
        x1="6"
        y1="2.8"
        x2="20"
        y2="2.8"
        stroke="#ffbdb5"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />
      <circle cx="10.8" cy="13.5" r="2.3" fill="#ffffff" />
      <path
        d="M 14.8 9.8 A 5.2 5.2 0 0 1 14.8 17.2"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M 18.2 7.2 A 8.8 8.8 0 0 1 18.2 19.8"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
