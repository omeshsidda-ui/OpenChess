import { useId } from 'react';
import type { IconProps } from './types';

/** Isometric 3D extruded tangerine puzzle piece (Chess.com Signed-Out Puzzles tile). */
export function Puzzles3DIcon({ size = 68, className }: IconProps) {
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
        <linearGradient id={`${uid}-top`} x1="0.1" y1="0" x2="0.95" y2="1">
          <stop offset="0%" stopColor="#ffba6e" />
          <stop offset="48%" stopColor="#ef7e2a" />
          <stop offset="100%" stopColor="#cf5713" />
        </linearGradient>
        <linearGradient id={`${uid}-side`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b0440c" />
          <stop offset="100%" stopColor="#772b05" />
        </linearGradient>
      </defs>
      {/* Ambient contact shadow */}
      <ellipse
        cx="32"
        cy="54.5"
        rx="20"
        ry="5.5"
        fill="#000000"
        opacity="0.22"
      />
      {/* Extruded 3D thickness */}
      <g transform="translate(0, 6.2)">
        <path
          d="M 18 14 L 29.5 14 C 29.5 7 38.5 7 38.5 14 L 50 14 Q 54 14 54 18 L 54 29.5 C 47 29.5 47 38.5 54 38.5 L 54 50 Q 54 54 50 54 L 38.5 54 C 38.5 47 29.5 47 29.5 54 L 18 54 Q 14 54 14 50 L 14 38.5 C 7 38.5 7 29.5 14 29.5 L 14 18 Q 14 14 18 14 Z"
          transform="rotate(-45 32 30) scale(0.84) translate(6.2, 5.2)"
          fill={`url(#${uid}-side)`}
        />
      </g>
      {/* Top beveled face */}
      <path
        d="M 18 14 L 29.5 14 C 29.5 7 38.5 7 38.5 14 L 50 14 Q 54 14 54 18 L 54 29.5 C 47 29.5 47 38.5 54 38.5 L 54 50 Q 54 54 50 54 L 38.5 54 C 38.5 47 29.5 47 29.5 54 L 18 54 Q 14 54 14 50 L 14 38.5 C 7 38.5 7 29.5 14 29.5 L 14 18 Q 14 14 18 14 Z"
        transform="rotate(-45 32 30) scale(0.84) translate(6.2, 5.2)"
        fill={`url(#${uid}-top)`}
        stroke="#ffd4a0"
        strokeWidth="1.3"
      />
    </svg>
  );
}

/** 3D glossy green flip-calendar with recessed white puzzle cutout (Daily Puzzle). */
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
        <linearGradient id={`${uid}-front`} x1="0" y1="0" x2="0.15" y2="1">
          <stop offset="0%" stopColor="#a0d562" />
          <stop offset="58%" stopColor="#7bb442" />
          <stop offset="100%" stopColor="#5a8f2b" />
        </linearGradient>
        <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f9f8f4" />
          <stop offset="100%" stopColor="#d9d6ce" />
        </linearGradient>
      </defs>
      {/* Contact shadow */}
      <ellipse cx="32" cy="56.5" rx="21" ry="4" fill="#000000" opacity="0.2" />
      {/* Stacked cream calendar pages */}
      <rect x="11" y="22" width="42" height="33.5" rx="8" fill="#c9c6be" />
      <rect
        x="11"
        y="19"
        width="42"
        height="33.5"
        rx="8"
        fill={`url(#${uid}-paper)`}
      />
      {/* Flared emerald front page */}
      <path
        d="M 11.5 22 Q 11.5 13.5 20 13.5 L 44 13.5 Q 52.5 13.5 52.5 22 L 55 43.5 Q 55 49 48.8 49 L 15.2 49 Q 9 49 9 43.5 Z"
        fill={`url(#${uid}-front)`}
        stroke="#b5e37e"
        strokeWidth="1"
      />
      {/* Top binder rings */}
      <rect x="19" y="8" width="6.5" height="12.5" rx="3.2" fill="#466e22" />
      <rect
        x="20.4"
        y="9"
        width="2.2"
        height="10"
        rx="1.1"
        fill="#88bf50"
        opacity="0.7"
      />
      <rect x="38.5" y="8" width="6.5" height="12.5" rx="3.2" fill="#466e22" />
      <rect
        x="39.9"
        y="9"
        width="2.2"
        height="10"
        rx="1.1"
        fill="#88bf50"
        opacity="0.7"
      />
      {/* Recessed shadow behind puzzle silhouette */}
      <path
        d="M 24 27.5 H 29 C 29 23.2 35 23.2 35 27.5 H 40 V 32.5 C 44.3 32.5 44.3 38.5 40 38.5 V 43.5 H 35 C 35 39.8 29 39.8 29 43.5 H 24 V 38.5 C 27.5 38.5 27.5 32.5 24 32.5 Z"
        transform="translate(0, 1.3)"
        fill="#4d7d23"
        opacity="0.45"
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
 * Bespoke high-resolution 3D OpenChess Rook-Bot character illustration
 * (playful sculpted chess character in Chess.com's tile aesthetic, 100% original).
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
        <linearGradient id={`${uid}-stone`} x1="0.15" y1="0" x2="0.88" y2="1">
          <stop offset="0%" stopColor="#efe6d6" />
          <stop offset="52%" stopColor="#d2c3aa" />
          <stop offset="100%" stopColor="#9c8a71" />
        </linearGradient>
        <linearGradient id={`${uid}-moss`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#9fd65f" />
          <stop offset="100%" stopColor="#5c8f2b" />
        </linearGradient>
        <linearGradient id={`${uid}-visor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#35485d" />
          <stop offset="100%" stopColor="#1b2633" />
        </linearGradient>
      </defs>
      {/* Contact shadow */}
      <ellipse cx="32" cy="57" rx="19" ry="4.2" fill="#000000" opacity="0.24" />
      {/* Sculpted rook base */}
      <path
        d="M 15 53.5 Q 15 47.5 21 47.5 H 43 Q 49 47.5 49 53.5 L 49.5 55.5 Q 49.5 57.5 46.5 57.5 H 17.5 Q 14.5 57.5 14.5 55.5 Z"
        fill="#8c7a62"
      />
      <path
        d="M 16 52 Q 16 46.5 21.5 46.5 H 42.5 Q 48 46.5 48 52 V 54 H 16 Z"
        fill={`url(#${uid}-stone)`}
        stroke="#7e6c56"
        strokeWidth="1.2"
      />
      {/* Main rook turret body */}
      <path
        d="M 18 22 H 46 L 43.5 47.5 H 20.5 Z"
        fill={`url(#${uid}-stone)`}
        stroke="#7e6c56"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Crenellated crown */}
      <path
        d="M 14.5 11.5 H 22 V 16.5 H 27.5 V 11.5 H 36.5 V 16.5 H 42 V 11.5 H 49.5 V 22 Q 49.5 24.5 46.5 24.5 H 17.5 Q 14.5 24.5 14.5 22 Z"
        fill={`url(#${uid}-stone)`}
        stroke="#7e6c56"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Emerald moss/vine accent on crown */}
      <path
        d="M 15.5 12.2 H 21.5 V 15.8 C 19.5 17 17.2 16 15.5 15 Z M 42.5 12.2 H 48.8 V 17.2 C 46.5 18.8 44.5 16.5 42.5 15.8 Z"
        fill={`url(#${uid}-moss)`}
      />
      {/* Carved visor recess */}
      <rect
        x="20"
        y="27.5"
        width="24"
        height="13"
        rx="6.5"
        fill={`url(#${uid}-visor)`}
        stroke="#6a5a46"
        strokeWidth="1.3"
      />
      {/* Glowing friendly robot eyes */}
      <circle cx="27.2" cy="34" r="3.4" fill="#96e04f" />
      <circle cx="36.8" cy="34" r="3.4" fill="#96e04f" />
      <circle cx="26.2" cy="32.8" r="1.15" fill="#ffffff" />
      <circle cx="35.8" cy="32.8" r="1.15" fill="#ffffff" />
      {/* Subtle vertical highlight on turret */}
      <path
        d="M 21.5 24.5 L 22.8 44.5"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.32"
      />
    </svg>
  );
}

/** 3D beveled green-and-cream chessboard with white target reticle (Openings / Vision). */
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
          <rect x="11" y="10" width="42" height="42" rx="9" />
        </clipPath>
        <linearGradient id={`${uid}-green`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#92ca58" />
          <stop offset="100%" stopColor="#699d36" />
        </linearGradient>
      </defs>
      {/* Contact shadow */}
      <ellipse
        cx="32"
        cy="56.5"
        rx="20"
        ry="3.8"
        fill="#000000"
        opacity="0.2"
      />
      {/* 3D bottom board thickness */}
      <rect x="11" y="14.5" width="42" height="40.5" rx="9" fill="#4c7325" />
      {/* 2x2 chessboard squares */}
      <g clipPath={`url(#${uid}-clip)`}>
        <rect x="11" y="10" width="21" height="21" fill="#f0efe0" />
        <rect
          x="32"
          y="10"
          width="21"
          height="21"
          fill={`url(#${uid}-green)`}
        />
        <rect
          x="11"
          y="31"
          width="21"
          height="21"
          fill={`url(#${uid}-green)`}
        />
        <rect x="32" y="31" width="21" height="21" fill="#e6e5d2" />
      </g>
      <rect
        x="11"
        y="10"
        width="42"
        height="42"
        rx="9"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1"
        opacity="0.35"
      />
      {/* Target reticle drop shadow */}
      <g
        transform="translate(0, 1.8)"
        fill="none"
        stroke="#274013"
        strokeWidth="4.6"
        strokeLinecap="round"
        opacity="0.34"
      >
        <circle cx="32" cy="31" r="14.5" />
        <line x1="32" y1="10.5" x2="32" y2="21.5" />
        <line x1="32" y1="40.5" x2="32" y2="51.5" />
        <line x1="11.5" y1="31" x2="22.5" y2="31" />
        <line x1="41.5" y1="31" x2="52.5" y2="31" />
      </g>
      {/* Crisp white target reticle */}
      <g fill="none" stroke="#ffffff" strokeWidth="4.4" strokeLinecap="round">
        <circle cx="32" cy="31" r="14.5" />
        <line x1="32" y1="10.5" x2="32" y2="21.5" />
        <line x1="32" y1="40.5" x2="32" y2="51.5" />
        <line x1="11.5" y1="31" x2="22.5" y2="31" />
        <line x1="41.5" y1="31" x2="52.5" y2="31" />
      </g>
    </svg>
  );
}

/** 3D metallic smartphone displaying a crisp miniature green-and-cream board (Pass & Play). */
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
        <linearGradient id={`${uid}-frame`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#666460" />
          <stop offset="100%" stopColor="#343330" />
        </linearGradient>
      </defs>
      {/* Phone casing */}
      <rect
        x="15"
        y="6"
        width="34"
        height="52"
        rx="7"
        fill={`url(#${uid}-frame)`}
        stroke="#86837d"
        strokeWidth="1.5"
      />
      {/* Top speaker */}
      <rect x="27" y="10.2" width="10" height="2.2" rx="1.1" fill="#232220" />
      {/* Mini 4x4 chessboard screen */}
      <rect x="20" y="15.5" width="24" height="32" rx="2.5" fill="#232220" />
      <g transform="translate(20, 19.5)">
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect
              key={`${row}-${col}`}
              x={col * 6}
              y={row * 6}
              width="6"
              height="6"
              fill={(row + col) % 2 === 0 ? '#eeeed4' : '#7fb347'}
            />
          )),
        )}
      </g>
      {/* Bottom home pill */}
      <rect x="27.5" y="51.2" width="9" height="2.4" rx="1.2" fill="#88857f" />
    </svg>
  );
}

/** Vibrant Chess.com-style filled dual-person Friends icon (Header right & Play a Friend row). */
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
        <linearGradient id={`${uid}-shirt1`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#58a8ef" />
          <stop offset="100%" stopColor="#2c75bd" />
        </linearGradient>
        <linearGradient id={`${uid}-shirt2`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8595a6" />
          <stop offset="100%" stopColor="#536273" />
        </linearGradient>
        <linearGradient id={`${uid}-skin1`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#b9865e" />
          <stop offset="100%" stopColor="#7f5334" />
        </linearGradient>
        <linearGradient id={`${uid}-skin2`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#f3cfa6" />
          <stop offset="100%" stopColor="#cc9e72" />
        </linearGradient>
      </defs>
      {/* Back figure (right) */}
      <path
        d="M 29 50 C 29 38.5 55 38.5 55 50 L 55 53 Q 55 55 52 55 H 31 Z"
        fill={`url(#${uid}-shirt2)`}
      />
      <circle cx="42" cy="23.5" r="10.2" fill={`url(#${uid}-skin2)`} />
      {/* Subtle hair sweep on back figure */}
      <path
        d="M 32.2 21.5 C 33 13.5 41.5 11.2 48.5 14.5 C 51.2 16 52.2 19 52 22.5 C 48.5 18 39 18 32.2 21.5 Z"
        fill="#d8ad6a"
      />
      {/* Front figure (left) */}
      <path
        d="M 9 53 C 9 39.5 39 39.5 39 53 L 39 56 Q 39 58 36 58 H 12 Q 9 58 9 56 Z"
        fill={`url(#${uid}-shirt1)`}
        stroke="#225e99"
        strokeWidth="1.2"
      />
      {/* Shirt collar highlight */}
      <path d="M 20 42.5 L 24 47.5 L 28 42.5" fill="#a8d6ff" opacity="0.6" />
      <circle
        cx="24"
        cy="27"
        r="11"
        fill={`url(#${uid}-skin1)`}
        stroke="#633f25"
        strokeWidth="1"
      />
      {/* Hair cap on front figure */}
      <path
        d="M 13.5 24.5 C 14.5 16.5 23.5 14 31 17.5 C 33.8 19 34.8 21.8 34.6 25 C 30.8 21 19.5 20.5 13.5 24.5 Z"
        fill="#3e2a1e"
      />
    </svg>
  );
}

/** 3D cel-shaded blue graduation cap with golden tassel (Desktop Learn nav). */
export function LearnGradCapIcon({ size = 28, className }: IconProps) {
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
        <linearGradient id={`${uid}-top`} x1="0.1" y1="0.05" x2="0.9" y2="0.95">
          <stop offset="0%" stopColor="#72ccff" />
          <stop offset="52%" stopColor="#2e99ec" />
          <stop offset="100%" stopColor="#1c72c4" />
        </linearGradient>
        <linearGradient id={`${uid}-cap`} x1="0.15" y1="0" x2="0.88" y2="1">
          <stop offset="0%" stopColor="#2e8ce0" />
          <stop offset="58%" stopColor="#1b66b5" />
          <stop offset="100%" stopColor="#124787" />
        </linearGradient>
        <linearGradient id={`${uid}-tassel`} x1="0.2" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#ffe57a" />
          <stop offset="55%" stopColor="#f5be35" />
          <stop offset="100%" stopColor="#c98812" />
        </linearGradient>
      </defs>
      {/* Subtle contact shadow */}
      <ellipse cx="32" cy="54" rx="18" ry="3.8" fill="#000000" opacity="0.2" />
      {/* Rounded skullcap base beneath mortarboard */}
      <path
        d="M 16.5 31.5 L 16.5 44.5 C 16.5 49.5 23.5 52.5 32 52.5 C 40.5 52.5 47.5 49.5 47.5 44.5 L 47.5 31.5 Z"
        fill={`url(#${uid}-cap)`}
        stroke="#103f7a"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Subtle left specular curve on skullcap */}
      <path
        d="M 19.5 34.5 L 19.5 43.8 C 21.5 46.5 25 48.2 28.5 48.8"
        fill="none"
        stroke="#6ac4ff"
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* 3D extruded bevel underside of mortarboard */}
      <path
        d="M 5.5 26.5 L 32 39.5 L 58.5 26.5 L 58.5 29.8 L 32 42.8 L 5.5 29.8 Z"
        fill="#145094"
      />
      {/* Main beveled mortarboard diamond */}
      <path
        d="M 32 12 L 58.5 25.2 Q 60 26 58.5 26.8 L 32 39.8 L 5.5 26.8 Q 4 26 5.5 25.2 Z"
        fill={`url(#${uid}-top)`}
        stroke="#8ad7ff"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Crisp top-left plane sheen */}
      <path
        d="M 32 13.8 L 9.5 25.2 L 22 31.4 L 41 18.4 Z"
        fill="#b8e7ff"
        opacity="0.24"
      />
      {/* Golden tassel cord from center button over right rim */}
      <path
        d="M 32 25.5 C 40.5 25.5 49.5 27.5 53.5 31.5 C 55.2 33.2 55.5 35.8 55.5 39.5"
        fill="none"
        stroke="#c98812"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M 32 25.5 C 40.5 25.5 49.5 27.5 53.5 31.5 C 55.2 33.2 55.5 35.8 55.5 39.5"
        fill="none"
        stroke="#ffe066"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Center cap button */}
      <ellipse
        cx="32"
        cy="25.4"
        rx="3.6"
        ry="2.3"
        fill={`url(#${uid}-tassel)`}
        stroke="#b87b0e"
        strokeWidth="0.9"
      />
      {/* Hanging tassel knot & tuft */}
      <circle cx="55.5" cy="40.5" r="2.6" fill="#e6a81c" />
      <path
        d="M 52.8 41.5 Q 55.5 39.5 58.2 41.5 L 59.4 48.2 Q 55.5 50.2 51.6 48.2 Z"
        fill={`url(#${uid}-tassel)`}
        stroke="#b87b0e"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}
