import { useId } from 'react';
import type { IconProps } from './types';

/** Sculpted 3D cerulean-blue mortarboard cap with golden tassel (Learn). */
export function LearnGradCapIcon({ size = 24, className }: IconProps) {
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
          id={`${uid}-top`}
          x1="0.12"
          y1="0.05"
          x2="0.88"
          y2="0.95"
        >
          <stop offset="0%" stopColor="#85d4ff" />
          <stop offset="48%" stopColor="#3ca4eb" />
          <stop offset="100%" stopColor="#1e72bf" />
        </linearGradient>
        <linearGradient id={`${uid}-band`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#2a79bd" />
          <stop offset="55%" stopColor="#1b5996" />
          <stop offset="100%" stopColor="#123d6b" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#fff0a0" />
          <stop offset="50%" stopColor="#f7be34" />
          <stop offset="100%" stopColor="#cc8210" />
        </linearGradient>
      </defs>
      {/* Ambient contact shadow */}
      <ellipse
        cx="32"
        cy="55.5"
        rx="20"
        ry="3.8"
        fill="#000000"
        opacity="0.2"
      />
      <g transform="rotate(4 32 30)">
        {/* Sculpted underside skullcap */}
        <path
          d="M 15.5 31 V 43.2 C 15.5 49 23 53.5 32 53.5 C 41 53.5 48.5 49 48.5 43.2 V 31 Z"
          fill={`url(#${uid}-band)`}
        />
        {/* Soft left volume light on skullcap */}
        <path
          d="M 18.5 35.5 C 21.5 39.2 26 41.2 31 41.8 V 50.6 C 24 49.8 18.5 46.5 18.5 42.5 Z"
          fill="#5ab5f5"
          opacity="0.34"
        />
        {/* Extruded mortarboard bottom bevel */}
        <path d="M 5.5 28 L 32 15.5 L 58.5 28 L 32 40.5 Z" fill="#154d85" />
        {/* Right underside bevel shade */}
        <path d="M 32 40.5 L 58.5 28 L 58.5 25 L 32 37.5 Z" fill="#103d6b" />
        {/* Beveled top diamond board */}
        <path
          d="M 5.5 24.5 L 32 11.5 L 58.5 24.5 L 32 37.5 Z"
          fill={`url(#${uid}-top)`}
        />
        {/* Crisp top-left specular bevel */}
        <path
          d="M 8.5 24.5 L 32 13.2 L 49 21.4"
          fill="none"
          stroke="#d4f0ff"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.72"
        />
        {/* Golden tassel cord shadow + highlight */}
        <path
          d="M 32 24.5 L 50.5 30 L 52 40.5"
          fill="none"
          stroke="#9c5e08"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.5"
          transform="translate(0, 1.2)"
        />
        <path
          d="M 32 24.5 L 50.5 30 L 52 40.5"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Center cap button */}
        <ellipse
          cx="32"
          cy="24.5"
          rx="4.5"
          ry="2.9"
          fill={`url(#${uid}-gold)`}
        />
        <ellipse
          cx="30.8"
          cy="23.6"
          rx="1.8"
          ry="1"
          fill="#fff7cc"
          opacity="0.8"
        />
        {/* Sculpted golden tassel */}
        <path
          d="M 48 40 Q 52 37.2 56 40 L 57.2 49.8 Q 52 52.2 46.8 49.8 Z"
          fill={`url(#${uid}-gold)`}
        />
        <path
          d="M 52 39.5 V 51 Q 54.6 51 57.2 49.8 L 56 40 Q 54 38.6 52 39.5 Z"
          fill="#c97d0e"
          opacity="0.35"
        />
        <line
          x1="50.2"
          y1="41.2"
          x2="49.8"
          y2="48.6"
          stroke="#fff4b8"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.82"
        />
      </g>
    </svg>
  );
}

/** Sculpted 3D emerald-and-silver magnifying glass framing a brilliant golden star (Game Review). */
export function GameReviewMagnifierIcon({ size = 24, className }: IconProps) {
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
          id={`${uid}-bezel`}
          x1="0.12"
          y1="0.06"
          x2="0.88"
          y2="0.94"
        >
          <stop offset="0%" stopColor="#b9ee78" />
          <stop offset="50%" stopColor="#77b83c" />
          <stop offset="100%" stopColor="#467a1e" />
        </linearGradient>
        <linearGradient
          id={`${uid}-handle`}
          x1="0.1"
          y1="0.1"
          x2="0.9"
          y2="0.9"
        >
          <stop offset="0%" stopColor="#9aa7b5" />
          <stop offset="48%" stopColor="#667280" />
          <stop offset="100%" stopColor="#3b434d" />
        </linearGradient>
        <radialGradient id={`${uid}-lens`} cx="0.32" cy="0.28" r="0.76">
          <stop offset="0%" stopColor="#589ec9" />
          <stop offset="55%" stopColor="#2e658f" />
          <stop offset="100%" stopColor="#193b59" />
        </radialGradient>
        <linearGradient
          id={`${uid}-star`}
          x1="0.18"
          y1="0.05"
          x2="0.85"
          y2="0.95"
        >
          <stop offset="0%" stopColor="#fff9cc" />
          <stop offset="48%" stopColor="#ffd447" />
          <stop offset="100%" stopColor="#de8d0e" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="30" cy="57" rx="20" ry="3.6" fill="#000000" opacity="0.2" />
      {/* Sculpted metallic handle */}
      <path
        d="M 41 41 L 55 55"
        stroke="#2a3038"
        strokeWidth="11.5"
        strokeLinecap="round"
        transform="translate(0, 1.8)"
        opacity="0.55"
      />
      <path
        d="M 41 41 L 54.5 54.5"
        stroke={`url(#${uid}-handle)`}
        strokeWidth="9.5"
        strokeLinecap="round"
      />
      <path
        d="M 42.5 39.8 L 53.2 50.5"
        stroke="#d6e2ed"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.65"
      />
      {/* Extruded 3D emerald housing depth */}
      <circle cx="28" cy="30.5" r="21" fill="#376317" />
      {/* Main beveled emerald rim */}
      <circle cx="28" cy="27.5" r="21" fill={`url(#${uid}-bezel)`} />
      {/* Glossy outer top-left rim sheen */}
      <path
        d="M 11.5 20.5 A 19 19 0 0 1 35 10"
        fill="none"
        stroke="#e4ffba"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Recessed inner lens bezel */}
      <circle cx="28" cy="27.5" r="15.8" fill="#234721" />
      {/* Deep sapphire-sky glass lens */}
      <circle cx="28" cy="27.5" r="14.6" fill={`url(#${uid}-lens)`} />
      {/* Diagonal glass sheen */}
      <path
        d="M 16.5 21.5 A 13 13 0 0 1 32 14.8"
        fill="none"
        stroke="#c9ecff"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Star cast shadow on lens */}
      <path
        d="M 28 16.5 L 31.3 24.2 L 39 27.5 L 31.3 30.8 L 28 38.5 L 24.7 30.8 L 17 27.5 L 24.7 24.2 Z"
        transform="translate(0, 1.8)"
        fill="#10273d"
        opacity="0.45"
      />
      {/* Sculpted golden brilliant 4-point star */}
      <path
        d="M 28 16.2 L 31.4 24.1 L 39.3 27.5 L 31.4 30.9 L 28 38.8 L 24.6 30.9 L 16.7 27.5 L 24.6 24.1 Z"
        fill={`url(#${uid}-star)`}
      />
      <circle cx="28" cy="27.5" r="2.6" fill="#ffffff" opacity="0.88" />
    </svg>
  );
}

/** Sculpted 3D brushed-steel & sky-blue compass (Explore / Analysis). */
export function ExploreBoardCompassIcon({ size = 24, className }: IconProps) {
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
          id={`${uid}-ring`}
          x1="0.12"
          y1="0.06"
          x2="0.88"
          y2="0.94"
        >
          <stop offset="0%" stopColor="#89cbfa" />
          <stop offset="48%" stopColor="#458fd4" />
          <stop offset="100%" stopColor="#23548a" />
        </linearGradient>
        <radialGradient id={`${uid}-dial`} cx="0.38" cy="0.3" r="0.72">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="72%" stopColor="#e6eff7" />
          <stop offset="100%" stopColor="#c4d6e8" />
        </radialGradient>
        <linearGradient id={`${uid}-north`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ff7a6b" />
          <stop offset="100%" stopColor="#cc2c21" />
        </linearGradient>
        <linearGradient id={`${uid}-south`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#9ab3cc" />
          <stop offset="100%" stopColor="#58708a" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse
        cx="32"
        cy="57.5"
        rx="20"
        ry="3.8"
        fill="#000000"
        opacity="0.2"
      />
      {/* Top crown ring loop */}
      <circle
        cx="32"
        cy="9.5"
        r="4.2"
        fill="none"
        stroke="#5c9fd9"
        strokeWidth="3.2"
      />
      {/* 3D extruded housing depth */}
      <circle cx="32" cy="36.5" r="22.5" fill="#1a4270" />
      {/* Main beveled compass casing */}
      <circle cx="32" cy="33.5" r="22.5" fill={`url(#${uid}-ring)`} />
      {/* Glossy top-left bevel highlight */}
      <path
        d="M 14.2 24.5 A 20.5 20.5 0 0 1 39 14.2"
        fill="none"
        stroke="#d6efff"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Inner recessed rim */}
      <circle cx="32" cy="33.5" r="17.6" fill="#23548a" />
      {/* Bright ivory-sky compass dial */}
      <circle cx="32" cy="33.5" r="16.4" fill={`url(#${uid}-dial)`} />
      {/* Crisp cardinal dots */}
      <g fill="#5b7ea1">
        <circle cx="32" cy="20.2" r="1.5" />
        <circle cx="32" cy="46.8" r="1.5" />
        <circle cx="18.7" cy="33.5" r="1.5" />
        <circle cx="45.3" cy="33.5" r="1.5" />
      </g>
      {/* Needle soft shadow */}
      <g transform="translate(0.8, 1.8) rotate(38 32 33.5)" opacity="0.22">
        <polygon points="32,19 38.2,33.5 32,48 25.8,33.5" fill="#162d47" />
      </g>
      {/* Sculpted NE compass needle */}
      <g transform="rotate(38 32 33.5)">
        <polygon
          points="32,18.5 38.2,33.5 25.8,33.5"
          fill={`url(#${uid}-north)`}
        />
        <polygon
          points="32,48.5 38.2,33.5 25.8,33.5"
          fill={`url(#${uid}-south)`}
        />
        {/* Faceted half-needle shading */}
        <polygon
          points="32,18.5 38.2,33.5 32,33.5"
          fill="#a31e15"
          opacity="0.24"
        />
        <polygon
          points="32,48.5 38.2,33.5 32,33.5"
          fill="#2c3e52"
          opacity="0.24"
        />
      </g>
      {/* Golden center pivot pin */}
      <circle cx="32" cy="33.5" r="3.6" fill="#ffd95e" />
      <circle cx="31.2" cy="32.6" r="1.4" fill="#ffffff" opacity="0.85" />
    </svg>
  );
}

/** Glossy 3D emerald upward arrow rising from a brushed-silver slate tray (Import PGN). */
export function ImportPgnTrayIcon({ size = 24, className }: IconProps) {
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
          id={`${uid}-arrow`}
          x1="0.12"
          y1="0.05"
          x2="0.88"
          y2="0.95"
        >
          <stop offset="0%" stopColor="#b5eb73" />
          <stop offset="50%" stopColor="#75b83b" />
          <stop offset="100%" stopColor="#48821d" />
        </linearGradient>
        <linearGradient id={`${uid}-tray`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#a9b5c4" />
          <stop offset="52%" stopColor="#788596" />
          <stop offset="100%" stopColor="#4d5766" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="32" cy="57" rx="22" ry="3.8" fill="#000000" opacity="0.22" />
      {/* Extruded 3D tray depth */}
      <path
        d="M 8 38 H 19 L 22.5 44 H 41.5 L 45 38 H 56 V 50.5 Q 56 55 51.5 55 H 12.5 Q 8 55 8 50.5 Z"
        fill="#323945"
      />
      {/* Main brushed-silver slate tray */}
      <path
        d="M 8 34.5 H 19 L 22.5 40.5 H 41.5 L 45 34.5 H 56 V 47 Q 56 51.5 51.5 51.5 H 12.5 Q 8 51.5 8 47 Z"
        fill={`url(#${uid}-tray)`}
      />
      {/* Inner tray well shadow */}
      <path
        d="M 19 34.5 L 22.5 40.5 H 41.5 L 45 34.5 L 42.5 34.5 L 40 38.5 H 24 L 21.5 34.5 Z"
        fill="#3b4350"
        opacity="0.55"
      />
      {/* Crisp top-left tray highlight */}
      <line
        x1="10"
        y1="36.5"
        x2="17.5"
        y2="36.5"
        stroke="#dce6f2"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.8"
      />
      <line
        x1="12.5"
        y1="48"
        x2="51.5"
        y2="48"
        stroke="#c5d2e0"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Arrow 3D extruded bevel */}
      <path
        d="M 32 8.5 L 48.5 26.5 H 39.2 V 41.5 Q 39.2 43.5 37.2 43.5 H 26.8 Q 24.8 43.5 24.8 41.5 V 26.5 H 15.5 Z"
        transform="translate(0, 3.2)"
        fill="#356114"
      />
      {/* Glossy emerald upload arrow */}
      <path
        d="M 32 7.5 L 48.5 25.5 H 39.2 V 40 Q 39.2 42 37.2 42 H 26.8 Q 24.8 42 24.8 40 V 25.5 H 15.5 Z"
        fill={`url(#${uid}-arrow)`}
      />
      {/* Arrow top-left glossy bevel */}
      <path
        d="M 19.8 23.8 L 32 10.6 L 35.8 14.8"
        fill="none"
        stroke="#dffab8"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.8"
      />
    </svg>
  );
}

/** Sculpted 3D warm-gold archive folder with miniature chessboard tucked inside (Game History). */
export function GameHistoryArchiveIcon({ size = 24, className }: IconProps) {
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
        <linearGradient id={`${uid}-back`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#d99f4c" />
          <stop offset="100%" stopColor="#996120" />
        </linearGradient>
        <linearGradient id={`${uid}-front`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#ffdc85" />
          <stop offset="52%" stopColor="#ebb249" />
          <stop offset="100%" stopColor="#c27f1d" />
        </linearGradient>
        <clipPath id={`${uid}-board-clip`}>
          <rect x="14" y="10" width="36" height="24" rx="4.5" />
        </clipPath>
      </defs>
      {/* Ambient shadow */}
      <ellipse
        cx="32"
        cy="56.5"
        rx="22"
        ry="3.8"
        fill="#000000"
        opacity="0.22"
      />
      {/* Back folder tab & wall */}
      <path
        d="M 9 18 Q 9 13 14 13 H 25 L 29 18 H 50 Q 55 18 55 23 V 48 Q 55 53 50 53 H 14 Q 9 53 9 48 Z"
        fill={`url(#${uid}-back)`}
      />
      {/* Miniature crisp chessboard peeking out of folder */}
      <rect x="13" y="9" width="38" height="26" rx="5.5" fill="#4f331b" />
      <g clipPath={`url(#${uid}-board-clip)`}>
        <rect x="14" y="10" width="12" height="12" fill="#f7f3e4" />
        <rect x="26" y="10" width="12" height="12" fill="#7da84c" />
        <rect x="38" y="10" width="12" height="12" fill="#f7f3e4" />
        <rect x="14" y="22" width="12" height="12" fill="#7da84c" />
        <rect x="26" y="22" width="12" height="12" fill="#ece6d3" />
        <rect x="38" y="22" width="12" height="12" fill="#7da84c" />
      </g>
      {/* Extruded front folder bottom depth */}
      <path
        d="M 7.5 32 Q 7.5 27 12.5 27 H 51.5 Q 56.5 27 56.5 32 L 54.5 50.5 Q 54 55 49 55 H 15 Q 10 55 9.5 50.5 Z"
        fill="#8c5412"
      />
      {/* Sculpted golden-amber front folder pocket */}
      <path
        d="M 7.5 29.5 Q 7.5 25 12.5 25 H 25 L 29 28.5 H 51.5 Q 56.5 28.5 56.5 33 L 54.5 48.5 Q 54 52.5 49 52.5 H 15 Q 10 52.5 9.5 48.5 Z"
        fill={`url(#${uid}-front)`}
      />
      {/* Crisp top pocket highlight */}
      <path
        d="M 11 27.5 H 24.4 L 28.4 31 H 52.5"
        fill="none"
        stroke="#fff3c4"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.72"
      />
    </svg>
  );
}

/** Interlocking 2x2 sculpted cel-shaded tactical tiles with glossy top-left bevels (Themes). */
export function PuzzleThemesGridIcon({ size = 24, className }: IconProps) {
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
        <linearGradient id={`${uid}-orange`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#ffbc75" />
          <stop offset="100%" stopColor="#e86d1c" />
        </linearGradient>
        <linearGradient id={`${uid}-green`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#ade66e" />
          <stop offset="100%" stopColor="#65a130" />
        </linearGradient>
        <linearGradient id={`${uid}-blue`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#85d1ff" />
          <stop offset="100%" stopColor="#358ad9" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#ffeb85" />
          <stop offset="100%" stopColor="#e3a317" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse
        cx="32"
        cy="57.5"
        rx="22"
        ry="3.5"
        fill="#000000"
        opacity="0.2"
      />
      {/* Extruded 3D bottom thickness */}
      <rect x="7.5" y="12.5" width="23" height="20" rx="6" fill="#ab4509" />
      <rect x="33.5" y="12.5" width="23" height="20" rx="6" fill="#416e1b" />
      <rect x="7.5" y="36.5" width="23" height="20" rx="6" fill="#1d568f" />
      <rect x="33.5" y="36.5" width="23" height="20" rx="6" fill="#a36e08" />
      {/* Glossy top tactical tiles */}
      <rect
        x="7.5"
        y="8.5"
        width="23"
        height="20"
        rx="6"
        fill={`url(#${uid}-orange)`}
      />
      <rect
        x="33.5"
        y="8.5"
        width="23"
        height="20"
        rx="6"
        fill={`url(#${uid}-green)`}
      />
      <rect
        x="7.5"
        y="32.5"
        width="23"
        height="20"
        rx="6"
        fill={`url(#${uid}-blue)`}
      />
      <rect
        x="33.5"
        y="32.5"
        width="23"
        height="20"
        rx="6"
        fill={`url(#${uid}-gold)`}
      />
      {/* Subtle tactical pip / motif accents inside tiles */}
      <circle cx="19" cy="18.5" r="3.4" fill="#fff4e6" opacity="0.72" />
      <path
        d="M 45 14 L 49 18.5 L 45 23 L 41 18.5 Z"
        fill="#f0ffd9"
        opacity="0.78"
      />
      <path d="M 15.5 42.5 L 22.5 39 L 19 46 Z" fill="#e6f6ff" opacity="0.78" />
      <circle cx="45" cy="42.5" r="3.4" fill="#fffbe0" opacity="0.78" />
      {/* Crisp top-left specular bevels */}
      <g stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.58">
        <line x1="12" y1="11.6" x2="23.5" y2="11.6" />
        <line x1="38" y1="11.6" x2="49.5" y2="11.6" />
        <line x1="12" y1="35.6" x2="23.5" y2="35.6" />
        <line x1="38" y1="35.6" x2="49.5" y2="35.6" />
      </g>
    </svg>
  );
}

/** Sculpted 3D brushed-steel & gunmetal training dumbbell with emerald grip accent (Train). */
export function TrainDumbbellIcon({ size = 24, className }: IconProps) {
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
        <linearGradient id={`${uid}-steel`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#eef4fa" />
          <stop offset="48%" stopColor="#b5c2d1" />
          <stop offset="100%" stopColor="#6c7887" />
        </linearGradient>
        <linearGradient id={`${uid}-plate`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#8d99a8" />
          <stop offset="48%" stopColor="#56606e" />
          <stop offset="100%" stopColor="#313740" />
        </linearGradient>
        <linearGradient id={`${uid}-grip`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a0dc61" />
          <stop offset="100%" stopColor="#5c9427" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse
        cx="33"
        cy="56.5"
        rx="20"
        ry="3.8"
        fill="#000000"
        opacity="0.22"
      />
      <g transform="rotate(-42 32 32)">
        {/* Central steel bar */}
        <rect
          x="6"
          y="27.5"
          width="52"
          height="9"
          rx="4.5"
          fill={`url(#${uid}-steel)`}
        />
        {/* Emerald central grip sleeve */}
        <rect
          x="23"
          y="26.8"
          width="18"
          height="10.4"
          rx="3.2"
          fill={`url(#${uid}-grip)`}
        />
        <line
          x1="25.5"
          y1="29.4"
          x2="38.5"
          y2="29.4"
          stroke="#dcfab4"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Left outer weight plate */}
        <rect
          x="8.5"
          y="18.5"
          width="8.5"
          height="27"
          rx="4.2"
          fill="#292e36"
        />
        <rect
          x="7.5"
          y="17.5"
          width="8.5"
          height="27"
          rx="4.2"
          fill={`url(#${uid}-plate)`}
        />
        <line
          x1="10.2"
          y1="21"
          x2="10.2"
          y2="34"
          stroke="#c8d4e3"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.6"
        />
        {/* Left inner large plate */}
        <rect x="16.5" y="13" width="9.5" height="38" rx="4.5" fill="#252a32" />
        <rect
          x="15.5"
          y="12"
          width="9.5"
          height="38"
          rx="4.5"
          fill={`url(#${uid}-steel)`}
        />
        <rect
          x="17.5"
          y="14.5"
          width="3"
          height="16"
          rx="1.5"
          fill="#ffffff"
          opacity="0.65"
        />

        {/* Right inner large plate */}
        <rect x="39.5" y="13" width="9.5" height="38" rx="4.5" fill="#252a32" />
        <rect
          x="38.5"
          y="12"
          width="9.5"
          height="38"
          rx="4.5"
          fill={`url(#${uid}-steel)`}
        />
        <rect
          x="40.5"
          y="14.5"
          width="3"
          height="16"
          rx="1.5"
          fill="#ffffff"
          opacity="0.65"
        />
        {/* Right outer weight plate */}
        <rect
          x="48.5"
          y="18.5"
          width="8.5"
          height="27"
          rx="4.2"
          fill="#292e36"
        />
        <rect
          x="47.5"
          y="17.5"
          width="8.5"
          height="27"
          rx="4.2"
          fill={`url(#${uid}-plate)`}
        />
        <line
          x1="50.2"
          y1="21"
          x2="50.2"
          y2="34"
          stroke="#c8d4e3"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.6"
        />
      </g>
    </svg>
  );
}

/** Backwards-compatible export alias for the Train icon. */
export const TrainWhistleCoachIcon = TrainDumbbellIcon;

/** Sculpted 3D warm-walnut chess opening manual with gold pawn emblem & emerald ribbon (Openings). */
export function OpeningsBookIcon({ size = 24, className }: IconProps) {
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
          id={`${uid}-cover`}
          x1="0.1"
          y1="0.05"
          x2="0.9"
          y2="0.95"
        >
          <stop offset="0%" stopColor="#d49c63" />
          <stop offset="52%" stopColor="#a86d38" />
          <stop offset="100%" stopColor="#75461e" />
        </linearGradient>
        <linearGradient id={`${uid}-pages`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffdf7" />
          <stop offset="100%" stopColor="#dfd5c0" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#fff0a6" />
          <stop offset="100%" stopColor="#e39f1e" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="32" cy="57" rx="22" ry="3.8" fill="#000000" opacity="0.22" />
      {/* Bottom back cover extrusion */}
      <path
        d="M 8 34 L 30 22 L 56 34 L 34 48 Z"
        transform="translate(0, 7)"
        fill="#593213"
      />
      {/* Stacked isometric pages block */}
      <path
        d="M 10 31.5 L 34 44 L 54.5 32.5 V 41 L 34 53 L 10 40.5 Z"
        fill={`url(#${uid}-pages)`}
      />
      {/* Left book spine */}
      <path d="M 8 30.5 L 34 43.5 V 53.5 L 8 40.5 Z" fill="#6b3e19" />
      {/* Subtle page edge lines on right side */}
      <path
        d="M 35 46.5 L 53.5 36 M 35 50 L 53.5 39.5"
        stroke="#c4b79d"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Top isometric leather book cover */}
      <path
        d="M 8 29.5 L 31.5 16.5 L 56 29 L 34 42.5 Z"
        fill={`url(#${uid}-cover)`}
      />
      {/* Crisp top-left cover bevel highlight */}
      <path
        d="M 11 29.2 L 31.5 18.2 L 51 28.2"
        fill="none"
        stroke="#f2caa0"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.65"
      />
      {/* Embossed gold chess key/pawn emblem on cover */}
      <circle cx="32.5" cy="25.5" r="3.6" fill={`url(#${uid}-gold)`} />
      <path
        d="M 27.5 32.5 L 32.5 27.8 L 37.5 32.5 L 32.5 35.2 Z"
        fill={`url(#${uid}-gold)`}
      />
      {/* Emerald bookmark ribbon peeking from right edge */}
      <path d="M 41 44.2 L 47 40.8 V 54 L 44 51.2 L 41 54 Z" fill="#7ec242" />
    </svg>
  );
}

/** Sculpted 3D ivory-and-gold endgame king standing on a beveled emerald board square (Endgames). */
export function EndgamesKingCrownIcon({ size = 24, className }: IconProps) {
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
        <linearGradient id={`${uid}-tile`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#9cd65e" />
          <stop offset="100%" stopColor="#5b912b" />
        </linearGradient>
        <linearGradient
          id={`${uid}-ivory`}
          x1="0.12"
          y1="0.05"
          x2="0.88"
          y2="0.95"
        >
          <stop offset="0%" stopColor="#f5efe0" />
          <stop offset="52%" stopColor="#ddd2b8" />
          <stop offset="100%" stopColor="#b0a080" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#fff099" />
          <stop offset="52%" stopColor="#f5ba2e" />
          <stop offset="100%" stopColor="#c47c0c" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="32" cy="58" rx="22" ry="3.5" fill="#000000" opacity="0.22" />
      {/* Extruded 3D emerald square tile */}
      <path d="M 8 48.5 L 32 39 L 56 48.5 L 32 58 Z" fill="#3a6619" />
      <path
        d="M 8 45 L 32 35.5 L 56 45 L 32 54.5 Z"
        fill={`url(#${uid}-tile)`}
      />
      <path
        d="M 12 45 L 32 37 L 52 45"
        fill="none"
        stroke="#d8fab2"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.6"
      />
      {/* King contact shadow on square */}
      <ellipse cx="32" cy="45.5" rx="14" ry="4" fill="#2c5211" opacity="0.45" />
      {/* Gold cross finial */}
      <path
        d="M 29 5.5 H 35 V 10.5 H 40 V 16 H 35 V 21 H 29 V 16 H 24 V 10.5 H 29 Z"
        fill={`url(#${uid}-gold)`}
      />
      <rect
        x="30.4"
        y="7"
        width="1.8"
        height="7"
        rx="0.9"
        fill="#fff7cc"
        opacity="0.85"
      />
      {/* Sculpted ivory king crown */}
      <path
        d="M 20.5 34.5 L 16.5 23.8 C 15.5 19.8 19 17.2 23.2 18.4 C 26.8 19.4 29.5 21.2 32 21.2 C 34.5 21.2 37.2 19.4 40.8 18.4 C 45 17.2 48.5 19.8 47.5 23.8 L 43.5 34.5 Z"
        fill={`url(#${uid}-ivory)`}
        stroke="#786950"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Right-side cel shadow on king crown */}
      <path
        d="M 32 21.2 C 34.5 21.2 37.2 19.4 40.8 18.4 C 45 17.2 48.5 19.8 47.5 23.8 L 43.5 34.5 H 32 Z"
        fill="#b5a78a"
        opacity="0.34"
      />
      {/* Golden crown band */}
      <rect
        x="18.5"
        y="33"
        width="27"
        height="5.5"
        rx="2.75"
        fill={`url(#${uid}-gold)`}
      />
      <line
        x1="21.5"
        y1="34.8"
        x2="34"
        y2="34.8"
        stroke="#fff6c2"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.8"
      />
      {/* Sculpted king pedestal base */}
      <path
        d="M 17 46.5 C 17 41.8 20.8 38.5 23.8 38.2 H 40.2 C 43.2 38.5 47 41.8 47 46.5 Z"
        fill={`url(#${uid}-ivory)`}
        stroke="#786950"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M 32 38.2 H 40.2 C 43.2 38.5 47 41.8 47 46.5 H 32 Z"
        fill="#b5a78a"
        opacity="0.32"
      />
      {/* Crisp white left specular highlights */}
      <path
        d="M 20.5 22.8 L 23.2 31.8 M 20.5 44.5 C 21.2 41.8 23.2 40.2 25.5 39.8"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.88"
      />
    </svg>
  );
}
