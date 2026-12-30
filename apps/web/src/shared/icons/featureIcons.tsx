import { useId } from 'react';
import type { IconProps } from './types';

/** Isometric 3D extruded tangerine puzzle piece (Sidebar, Puzzles Hub & Rating tile). */
export function Puzzles3DIcon({ size = 68, className }: IconProps) {
  const uid = useId().replace(/:/g, '');
  const puzzlePath =
    'M 18 14 L 29.5 14 C 29.5 6.8 38.5 6.8 38.5 14 L 50 14 Q 54 14 54 18 L 54 29.5 C 46.8 29.5 46.8 38.5 54 38.5 L 54 50 Q 54 54 50 54 L 38.5 54 C 38.5 46.8 29.5 46.8 29.5 54 L 18 54 Q 14 54 14 50 L 14 38.5 C 6.8 38.5 6.8 29.5 14 29.5 L 14 18 Q 14 14 18 14 Z';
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
          id={`${uid}-top`}
          x1="0.12"
          y1="0.06"
          x2="0.92"
          y2="0.96"
        >
          <stop offset="0%" stopColor="#ffc782" />
          <stop offset="46%" stopColor="#f28129" />
          <stop offset="100%" stopColor="#cc5210" />
        </linearGradient>
        <linearGradient id={`${uid}-side`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#b8460b" />
          <stop offset="100%" stopColor="#702604" />
        </linearGradient>
      </defs>
      {/* Ambient contact shadow */}
      <ellipse cx="32" cy="55.5" rx="20" ry="5" fill="#000000" opacity="0.22" />
      {/* Extruded 3D thickness */}
      <g transform="translate(0, 6.2)">
        <path
          d={puzzlePath}
          transform="rotate(-45 32 30) scale(0.84) translate(6.2, 5.2)"
          fill={`url(#${uid}-side)`}
        />
      </g>
      {/* Mid-step bevel layer for smooth inner-cutout wall */}
      <g transform="translate(0, 3)">
        <path
          d={puzzlePath}
          transform="rotate(-45 32 30) scale(0.84) translate(6.2, 5.2)"
          fill="#c24d0e"
        />
      </g>
      {/* Top beveled glossy face */}
      <path
        d={puzzlePath}
        transform="rotate(-45 32 30) scale(0.84) translate(6.2, 5.2)"
        fill={`url(#${uid}-top)`}
        stroke="#ffe0b5"
        strokeWidth="1.2"
      />
      {/* Upper-left specular highlight */}
      <path
        d="M 22 21 L 31.5 11.5 L 36.5 16.5"
        fill="none"
        stroke="#fff1d6"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.62"
      />
    </svg>
  );
}

/** 3D glossy emerald flip-calendar with recessed white puzzle cutout (Daily Puzzle). */
export function DailyPuzzleCalendarIcon({ size = 60, className }: IconProps) {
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
          id={`${uid}-dpc-front`}
          x1="0.1"
          y1="0"
          x2="0.85"
          y2="1"
        >
          <stop offset="0%" stopColor="#ade06b" />
          <stop offset="52%" stopColor="#7bb83f" />
          <stop offset="100%" stopColor="#528a23" />
        </linearGradient>
        <linearGradient id={`${uid}-dpc-paper`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d8d4ca" />
        </linearGradient>
        <linearGradient id={`${uid}-dpc-ring`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#94cc54" />
          <stop offset="100%" stopColor="#3c6619" />
        </linearGradient>
      </defs>
      {/* Contact shadow */}
      <ellipse cx="32" cy="57" rx="21.5" ry="4" fill="#000000" opacity="0.22" />
      {/* Stacked cream calendar page block */}
      <rect
        x="10.5"
        y="22.5"
        width="43"
        height="33.5"
        rx="8.5"
        fill="#bab6ad"
      />
      <rect
        x="10.5"
        y="19"
        width="43"
        height="33.5"
        rx="8.5"
        fill={`url(#${uid}-dpc-paper)`}
      />
      {/* Soft shadow cast by flared front page */}
      <path
        d="M 11 45 H 53 L 52 51 Q 52 52.5 48 52.5 H 16 Q 12 52.5 12 51 Z"
        fill="#a39f95"
        opacity="0.45"
      />
      {/* Flared emerald front page */}
      <path
        d="M 11.2 21.5 Q 11.2 13 20 13 H 44 Q 52.8 13 52.8 21.5 L 55.2 43.2 Q 55.2 49 48.8 49 H 15.2 Q 8.8 49 8.8 43.2 Z"
        fill={`url(#${uid}-dpc-front)`}
      />
      {/* Top glossy rim */}
      <line
        x1="17"
        y1="15.2"
        x2="47"
        y2="15.2"
        stroke="#e0ffb8"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Sculpted binder rings */}
      <rect
        x="18.5"
        y="7.5"
        width="7"
        height="13.5"
        rx="3.5"
        fill={`url(#${uid}-dpc-ring)`}
      />
      <rect
        x="20.2"
        y="9"
        width="2.2"
        height="9.5"
        rx="1.1"
        fill="#d9fab0"
        opacity="0.75"
      />
      <rect
        x="38.5"
        y="7.5"
        width="7"
        height="13.5"
        rx="3.5"
        fill={`url(#${uid}-dpc-ring)`}
      />
      <rect
        x="40.2"
        y="9"
        width="2.2"
        height="9.5"
        rx="1.1"
        fill="#d9fab0"
        opacity="0.75"
      />
      {/* Recessed shadow behind puzzle silhouette */}
      <path
        d="M 24 27.5 H 29 C 29 23.2 35 23.2 35 27.5 H 40 V 32.5 C 44.3 32.5 44.3 38.5 40 38.5 V 43.5 H 35 C 35 39.8 29 39.8 29 43.5 H 24 V 38.5 C 27.5 38.5 27.5 32.5 24 32.5 Z"
        transform="translate(0, 1.5)"
        fill="#3d6b18"
        opacity="0.48"
      />
      {/* Crisp white puzzle silhouette */}
      <path
        d="M 24 27.5 H 29 C 29 23.2 35 23.2 35 27.5 H 40 V 32.5 C 44.3 32.5 44.3 38.5 40 38.5 V 43.5 H 35 C 35 39.8 29 39.8 29 43.5 H 24 V 38.5 C 27.5 38.5 27.5 32.5 24 32.5 Z"
        fill="#ffffff"
      />
    </svg>
  );
}

/**
 * Bespoke sculpted 3D OpenChess Rook-Bot character illustration
 * (playful warm-stone & moss robot rook for Play Bots cards, 100% original).
 */
export function PlayBotsCharacterIcon({ size = 68, className }: IconProps) {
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
          id={`${uid}-stone`}
          x1="0.14"
          y1="0.06"
          x2="0.88"
          y2="0.96"
        >
          <stop offset="0%" stopColor="#f7efe1" />
          <stop offset="48%" stopColor="#d9cab0" />
          <stop offset="100%" stopColor="#9e8c72" />
        </linearGradient>
        <linearGradient id={`${uid}-moss`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#aee66a" />
          <stop offset="100%" stopColor="#588f25" />
        </linearGradient>
        <linearGradient id={`${uid}-visor`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#3c546e" />
          <stop offset="100%" stopColor="#192533" />
        </linearGradient>
        <radialGradient id={`${uid}-eye`} cx="0.35" cy="0.35" r="0.68">
          <stop offset="0%" stopColor="#dfff9e" />
          <stop offset="55%" stopColor="#8ce041" />
          <stop offset="100%" stopColor="#4f9919" />
        </radialGradient>
      </defs>
      {/* Contact shadow */}
      <ellipse
        cx="32"
        cy="57.5"
        rx="20"
        ry="4.2"
        fill="#000000"
        opacity="0.24"
      />
      {/* Extruded rook pedestal base */}
      <path
        d="M 14.5 53.5 Q 14.5 47.5 21 47.5 H 43 Q 49.5 47.5 49.5 53.5 L 50 55.8 Q 50 58 46.8 58 H 17.2 Q 14 58 14 55.8 Z"
        fill="#82705a"
      />
      <path
        d="M 15.5 52 Q 15.5 46.5 21.5 46.5 H 42.5 Q 48.5 46.5 48.5 52 V 54.2 H 15.5 Z"
        fill={`url(#${uid}-stone)`}
      />
      {/* Main sculpted turret body */}
      <path d="M 18 22 H 46 L 43.5 47.5 H 20.5 Z" fill={`url(#${uid}-stone)`} />
      {/* Right turret shadow plane */}
      <path
        d="M 36 22 H 46 L 43.5 47.5 H 35.5 Z"
        fill="#8c7a62"
        opacity="0.28"
      />
      {/* Crown underside cast shadow on turret */}
      <path
        d="M 18.2 24.2 H 45.8 L 45.4 27.4 H 18.6 Z"
        fill="#7d6b55"
        opacity="0.35"
      />
      {/* Crenellated 3D crown */}
      <path
        d="M 14.2 11 H 22 V 16.2 H 27.5 V 11 H 36.5 V 16.2 H 42 V 11 H 49.8 V 22 Q 49.8 24.8 46.5 24.8 H 17.5 Q 14.2 24.8 14.2 22 Z"
        fill={`url(#${uid}-stone)`}
      />
      {/* Crown top-left rim highlights */}
      <g
        stroke="#fffdf7"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.78"
      >
        <line x1="15.8" y1="12.6" x2="20.5" y2="12.6" />
        <line x1="29" y1="12.6" x2="35" y2="12.6" />
        <line x1="43.5" y1="12.6" x2="48" y2="12.6" />
      </g>
      {/* Emerald moss accents draped over crown */}
      <path
        d="M 14.8 11.6 H 21.8 V 16.2 C 19.5 17.8 17 16.6 14.8 15.2 Z M 42.2 11.6 H 49.2 V 17.8 C 46.8 19.5 44.5 17 42.2 16.2 Z"
        fill={`url(#${uid}-moss)`}
      />
      {/* Carved visor recess with inner rim */}
      <rect
        x="19.5"
        y="27.2"
        width="25"
        height="13.8"
        rx="6.9"
        fill="#6b5a46"
      />
      <rect
        x="20.2"
        y="28"
        width="23.6"
        height="12.6"
        rx="6.3"
        fill={`url(#${uid}-visor)`}
      />
      {/* Diagonal glass visor gloss */}
      <path
        d="M 23 29.2 L 32 29.2 L 26 39.5 L 22 39.5 Z"
        fill="#ffffff"
        opacity="0.14"
      />
      {/* Glowing friendly robot eyes */}
      <circle cx="27.2" cy="34.2" r="3.6" fill={`url(#${uid}-eye)`} />
      <circle cx="36.8" cy="34.2" r="3.6" fill={`url(#${uid}-eye)`} />
      <circle cx="26.1" cy="32.9" r="1.25" fill="#ffffff" opacity="0.92" />
      <circle cx="35.7" cy="32.9" r="1.25" fill="#ffffff" opacity="0.92" />
      {/* Vertical left specular highlight on turret */}
      <path
        d="M 21.2 25.5 L 22.6 44.5"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.45"
      />
    </svg>
  );
}

/** 3D beveled green-and-cream chessboard with white target reticle (Board & Gameplay / Vision). */
export function OpeningsBoardIcon({ size = 60, className }: IconProps) {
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
        <clipPath id={`${uid}-clip`}>
          <rect x="10.5" y="9.5" width="43" height="42" rx="9" />
        </clipPath>
        <linearGradient id={`${uid}-green`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#9cd65e" />
          <stop offset="100%" stopColor="#659e30" />
        </linearGradient>
      </defs>
      {/* Contact shadow */}
      <ellipse
        cx="32"
        cy="57"
        rx="20.5"
        ry="3.8"
        fill="#000000"
        opacity="0.22"
      />
      {/* 3D bottom board thickness */}
      <rect x="10.5" y="14.5" width="43" height="40.5" rx="9" fill="#466e20" />
      {/* 2x2 chessboard squares */}
      <g clipPath={`url(#${uid}-clip)`}>
        <rect x="10.5" y="9.5" width="21.5" height="21" fill="#f5f3e4" />
        <rect
          x="32"
          y="9.5"
          width="21.5"
          height="21"
          fill={`url(#${uid}-green)`}
        />
        <rect
          x="10.5"
          y="30.5"
          width="21.5"
          height="21"
          fill={`url(#${uid}-green)`}
        />
        <rect x="32" y="30.5" width="21.5" height="21" fill="#e8e5d1" />
      </g>
      <rect
        x="10.5"
        y="9.5"
        width="43"
        height="42"
        rx="9"
        fill="none"
        stroke="#4f7825"
        strokeWidth="1.5"
        opacity="0.52"
      />
      {/* Target reticle drop shadow (ensures contrast on Light & Dark) */}
      <g
        transform="translate(0, 1.8)"
        fill="none"
        stroke="#274013"
        strokeWidth="5.4"
        strokeLinecap="round"
        opacity="0.46"
      >
        <circle cx="32" cy="30.5" r="14.5" />
        <line x1="32" y1="10" x2="32" y2="21" />
        <line x1="32" y1="40" x2="32" y2="51" />
        <line x1="11.5" y1="30.5" x2="22.5" y2="30.5" />
        <line x1="41.5" y1="30.5" x2="52.5" y2="30.5" />
      </g>
      {/* Crisp white target reticle */}
      <g fill="none" stroke="#ffffff" strokeWidth="4.4" strokeLinecap="round">
        <circle cx="32" cy="30.5" r="14.5" />
        <line x1="32" y1="10" x2="32" y2="21" />
        <line x1="32" y1="40" x2="32" y2="51" />
        <line x1="11.5" y1="30.5" x2="22.5" y2="30.5" />
        <line x1="41.5" y1="30.5" x2="52.5" y2="30.5" />
      </g>
    </svg>
  );
}

/** Sculpted 3D metallic titanium smartphone displaying a luminous chessboard (Pass & Play). */
export function PassAndPlayPhoneIcon({ size = 28, className }: IconProps) {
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
        <linearGradient id={`${uid}-frame`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#9aa4b0" />
          <stop offset="48%" stopColor="#66707d" />
          <stop offset="100%" stopColor="#3c434d" />
        </linearGradient>
        <linearGradient id={`${uid}-bezel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2a2f36" />
          <stop offset="100%" stopColor="#1b1f24" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="32" cy="59" rx="16" ry="3.2" fill="#000000" opacity="0.22" />
      {/* Extruded 3D side/bottom chassis */}
      <rect x="14.5" y="7.5" width="35" height="51" rx="7.5" fill="#2c323b" />
      {/* Bright metallic titanium phone body (pops on Dark & Light) */}
      <rect
        x="14.5"
        y="5"
        width="35"
        height="51"
        rx="7.5"
        fill={`url(#${uid}-frame)`}
      />
      {/* Inner dark glass screen bezel */}
      <rect
        x="17.5"
        y="8"
        width="29"
        height="45"
        rx="5"
        fill={`url(#${uid}-bezel)`}
      />
      {/* Top ear speaker */}
      <rect x="27" y="10.4" width="10" height="2.2" rx="1.1" fill="#4f5761" />
      {/* Crisp 4x4 green-and-cream chessboard screen */}
      <g transform="translate(20, 16)">
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect
              key={`${row}-${col}`}
              x={col * 6}
              y={row * 6.5}
              width="6"
              height="6.5"
              fill={(row + col) % 2 === 0 ? '#f4f2df' : '#7ec242'}
            />
          )),
        )}
      </g>
      {/* Diagonal glass screen gloss */}
      <path
        d="M 20 16 L 36 16 L 24 42 L 20 42 Z"
        fill="#ffffff"
        opacity="0.16"
      />
      {/* Top-left frame rim specular */}
      <path
        d="M 18 7.2 H 42"
        stroke="#e1eaf5"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Bottom home pill */}
      <rect x="26.5" y="46.8" width="11" height="2.6" rx="1.3" fill="#9ca6b2" />
    </svg>
  );
}

/** Vibrant sculpted 3D dual-person Friends icon (Header right, Play a Friend, Accounts). */
export function FriendsDuoIcon({ size = 28, className }: IconProps) {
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
        <linearGradient id={`${uid}-shirt1`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#6dc0ff" />
          <stop offset="55%" stopColor="#3b8ee0" />
          <stop offset="100%" stopColor="#1e61a8" />
        </linearGradient>
        <linearGradient id={`${uid}-shirt2`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#a7b7c7" />
          <stop offset="55%" stopColor="#77899c" />
          <stop offset="100%" stopColor="#4f5f70" />
        </linearGradient>
        <linearGradient
          id={`${uid}-skin1`}
          x1="0.18"
          y1="0.06"
          x2="0.85"
          y2="0.94"
        >
          <stop offset="0%" stopColor="#cc976c" />
          <stop offset="55%" stopColor="#a6724c" />
          <stop offset="100%" stopColor="#784c2d" />
        </linearGradient>
        <linearGradient
          id={`${uid}-skin2`}
          x1="0.18"
          y1="0.06"
          x2="0.85"
          y2="0.94"
        >
          <stop offset="0%" stopColor="#fae0be" />
          <stop offset="55%" stopColor="#e8ba8b" />
          <stop offset="100%" stopColor="#c28e5d" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="32" cy="58" rx="23" ry="3.4" fill="#000000" opacity="0.2" />
      {/* Back figure (right) */}
      <path
        d="M 29 50.5 C 29 38.5 55.5 38.5 55.5 50.5 V 53.5 Q 55.5 55.5 52.5 55.5 H 31 Z"
        fill={`url(#${uid}-shirt2)`}
      />
      <circle cx="42.5" cy="23.5" r="10.4" fill={`url(#${uid}-skin2)`} />
      {/* Hair sweep on back figure */}
      <path
        d="M 32.4 21.5 C 33.2 13 42 10.6 49 14.2 C 51.8 15.8 52.8 18.8 52.6 22.4 C 49 17.8 39.2 17.8 32.4 21.5 Z"
        fill="#d9ac66"
      />
      <path
        d="M 36.5 14.6 C 40 13 44.5 13 47.5 15"
        fill="none"
        stroke="#f7d89c"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Front figure (left) */}
      <path
        d="M 8.5 53.5 C 8.5 39.5 39.5 39.5 39.5 53.5 V 56 Q 39.5 58 36.5 58 H 11.5 Q 8.5 58 8.5 56 Z"
        fill={`url(#${uid}-shirt1)`}
      />
      {/* Shoulder specular & shirt collar */}
      <path
        d="M 12.5 47 C 14.5 43.2 18 41.5 22 41"
        fill="none"
        stroke="#b8e2ff"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.65"
      />
      <path d="M 19.5 42.5 L 24 48 L 28.5 42.5" fill="#bfe3ff" opacity="0.72" />
      {/* Chin shadow on collar */}
      <ellipse
        cx="24"
        cy="39.5"
        rx="6.5"
        ry="2.6"
        fill="#1b548f"
        opacity="0.35"
      />
      <circle cx="24" cy="27" r="11.2" fill={`url(#${uid}-skin1)`} />
      {/* Sculpted hair cap on front figure */}
      <path
        d="M 13.2 24.5 C 14.2 16 23.5 13.5 31.4 17.2 C 34.2 18.8 35.2 21.8 35 25.2 C 31.2 21 19.5 20.4 13.2 24.5 Z"
        fill="#3a261a"
      />
      <path
        d="M 17.5 18 C 21 16.2 25.8 16.2 29.2 18"
        fill="none"
        stroke="#6e4b36"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.6"
      />
    </svg>
  );
}

/** Fiery sculpted 3D speed puzzle piece with blazing flame trails (Puzzle Storm). */
export function PuzzleStormIcon({ size = 28, className }: IconProps) {
  const uid = useId().replace(/:/g, '');
  const piecePath =
    'M 23 16 H 33.5 C 33.5 10.5 41.5 10.5 41.5 16 H 51 Q 54 16 54 19 V 29.5 C 48.5 29.5 48.5 37.5 54 37.5 V 47 Q 54 50 51 50 H 41.5 C 41.5 44.5 33.5 44.5 33.5 50 H 23 Q 20 50 20 47 V 37.5 C 14.5 37.5 14.5 29.5 20 29.5 V 19 Q 20 16 23 16 Z';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-flame`} x1="0" y1="0.8" x2="1" y2="0.1">
          <stop offset="0%" stopColor="#e83525" />
          <stop offset="52%" stopColor="#ff7b1c" />
          <stop offset="100%" stopColor="#ffe159" />
        </linearGradient>
        <linearGradient
          id={`${uid}-piece`}
          x1="0.15"
          y1="0.05"
          x2="0.9"
          y2="0.95"
        >
          <stop offset="0%" stopColor="#fff28c" />
          <stop offset="48%" stopColor="#ffae2b" />
          <stop offset="100%" stopColor="#de5c10" />
        </linearGradient>
      </defs>
      {/* Bold clean sweeping speed flame trails (crisp at 20px) */}
      <path
        d="M 6 43 C 12 34 18 29 27 25 L 31 43 C 22 48 14 53 7 56 C 11 50 10 47 6 43 Z"
        fill={`url(#${uid}-flame)`}
      />
      <path
        d="M 10 28 C 16 23 22 20 29 18 L 29 27 C 22 29 16 32 10 28 Z"
        fill="#ff6a1a"
      />
      {/* Extruded 3D puzzle thickness */}
      <g transform="translate(2, 4.5)">
        <path
          d={piecePath}
          transform="rotate(-12 37 33) scale(0.86) translate(7, 4)"
          fill="#a83b07"
        />
      </g>
      {/* Glossy blazing puzzle face */}
      <path
        d={piecePath}
        transform="rotate(-12 37 33) scale(0.86) translate(7, 4)"
        fill={`url(#${uid}-piece)`}
      />
      {/* Crisp core glint */}
      <circle cx="38" cy="28" r="3.6" fill="#fffbe0" opacity="0.78" />
    </svg>
  );
}

/** Sculpted 3D crimson-and-ivory bullseye target with precision dart (Rated Tactics / Skills). */
export function PuzzleRatedTargetIcon({ size = 28, className }: IconProps) {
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
          id={`${uid}-red`}
          x1="0.12"
          y1="0.06"
          x2="0.88"
          y2="0.94"
        >
          <stop offset="0%" stopColor="#ff7366" />
          <stop offset="52%" stopColor="#e33e32" />
          <stop offset="100%" stopColor="#a81d14" />
        </linearGradient>
        <radialGradient id={`${uid}-ivory`} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dfd9cc" />
        </radialGradient>
        <linearGradient id={`${uid}-fletch`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8ed4ff" />
          <stop offset="100%" stopColor="#2e7cc7" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="29" cy="57" rx="20" ry="3.6" fill="#000000" opacity="0.2" />
      {/* Extruded 3D target rim */}
      <circle cx="29" cy="36.5" r="21.5" fill="#8c1710" />
      {/* Outer sculpted crimson ring */}
      <circle cx="29" cy="33.5" r="21.5" fill={`url(#${uid}-red)`} />
      {/* Glossy top-left arc */}
      <path
        d="M 13.5 23.5 A 18.5 18.5 0 0 1 32 15"
        fill="none"
        stroke="#ffbab3"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Ivory middle ring */}
      <circle cx="29" cy="33.5" r="14.6" fill={`url(#${uid}-ivory)`} />
      {/* Crimson inner ring */}
      <circle cx="29" cy="33.5" r="9.4" fill={`url(#${uid}-red)`} />
      {/* Bright ivory bullseye dot */}
      <circle cx="29" cy="33.5" r="4.2" fill="#fffdf7" />
      {/* Dart cast shadow */}
      <line
        x1="52"
        y1="14"
        x2="31"
        y2="35"
        stroke="#59100b"
        strokeWidth="4.2"
        strokeLinecap="round"
        opacity="0.3"
      />
      {/* Precision dart shaft */}
      <line
        x1="52"
        y1="10.5"
        x2="30.5"
        y2="32"
        stroke="#d6dee8"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <line
        x1="51.2"
        y1="10"
        x2="34"
        y2="27.2"
        stroke="#ffffff"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.85"
      />
      {/* Sky-blue sculpted dart fletching */}
      <path
        d="M 46.5 16 V 7.5 L 55.5 10.5 L 51 15 Z"
        fill={`url(#${uid}-fletch)`}
      />
      <path d="M 47.5 17 H 56.5 L 53.5 8 L 49 12.5 Z" fill="#4aa0eb" />
    </svg>
  );
}
