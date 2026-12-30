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
        <linearGradient id={`${uid}-top`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#6dc4fa" />
          <stop offset="52%" stopColor="#3c9ae3" />
          <stop offset="100%" stopColor="#2270b8" />
        </linearGradient>
        <linearGradient id={`${uid}-band`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b5c99" />
          <stop offset="100%" stopColor="#113b63" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffe580" />
          <stop offset="55%" stopColor="#f5be36" />
          <stop offset="100%" stopColor="#cf8812" />
        </linearGradient>
      </defs>
      {/* Ambient contact shadow */}
      <ellipse cx="32" cy="55" rx="20" ry="3.8" fill="#000000" opacity="0.22" />
      <g transform="rotate(6 32 30)">
        {/* Underside skullcap */}
        <path
          d="M 16 30.5 V 42.5 C 16 48.2 23.2 52.5 32 52.5 C 40.8 52.5 48 48.2 48 42.5 V 30.5 Z"
          fill={`url(#${uid}-band)`}
          stroke="#0f375e"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Subtle cel highlight on skullcap */}
        <path
          d="M 20 35.5 C 23 39.2 26.8 41.2 31.5 41.8 V 49.5 C 25.2 48.8 20 45.6 20 42 Z"
          fill="#2d7cc2"
          opacity="0.45"
        />
        {/* Extruded mortarboard bottom bevel */}
        <path
          d="M 6.5 28.5 L 32 16 L 57.5 28.5 L 32 41 Z"
          fill="#144575"
          stroke="#0f375e"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Beveled top diamond board */}
        <path
          d="M 6.5 24.5 L 32 12 L 57.5 24.5 L 32 37 Z"
          fill={`url(#${uid}-top)`}
          stroke="#1d68a8"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Glossy front-left rim highlight */}
        <path
          d="M 10.5 24.5 L 32 14 L 46 20.8"
          fill="none"
          stroke="#bfe7ff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.7"
        />
        {/* Golden tassel cord draping cleanly over right edge */}
        <path
          d="M 32 24.5 L 49.5 29.5 L 51.5 39"
          fill="none"
          stroke="#b8770f"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 32 24.5 L 49.5 29.5 L 51.5 39"
          fill="none"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Center cap button */}
        <ellipse
          cx="32"
          cy="24.5"
          rx="4.2"
          ry="2.8"
          fill={`url(#${uid}-gold)`}
          stroke="#a6690c"
          strokeWidth="1.2"
        />
        {/* Hanging golden tassel fringe */}
        <path
          d="M 48 39.5 Q 51.5 37 55 39.5 L 56 48.5 Q 51.5 50.5 47 48.5 Z"
          fill={`url(#${uid}-gold)`}
          stroke="#a6690c"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line
          x1="51.5"
          y1="40.5"
          x2="51.5"
          y2="47.5"
          stroke="#fff0a6"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.75"
        />
      </g>
    </svg>
  );
}

/** Emerald-beveled 3D magnifying glass over a mini tile with glowing golden star (Game Review). */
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
        <clipPath id={`${uid}-tile-clip`}>
          <rect x="8" y="24" width="26" height="26" rx="5.5" />
        </clipPath>
        <linearGradient id={`${uid}-bezel`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#a8e06c" />
          <stop offset="55%" stopColor="#73b03c" />
          <stop offset="100%" stopColor="#477a1f" />
        </linearGradient>
        <linearGradient id={`${uid}-handle`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7a6859" />
          <stop offset="100%" stopColor="#3c322a" />
        </linearGradient>
        <linearGradient id={`${uid}-lens`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#2f566e" />
          <stop offset="100%" stopColor="#172c3a" />
        </linearGradient>
        <linearGradient id={`${uid}-star`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#fff7bf" />
          <stop offset="50%" stopColor="#ffd44d" />
          <stop offset="100%" stopColor="#e09414" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="32" cy="56" rx="21" ry="3.8" fill="#000000" opacity="0.22" />
      {/* Mini 2x2 board tile with bottom bevel */}
      <rect x="8" y="27.5" width="26" height="26" rx="5.5" fill="#466b22" />
      <g clipPath={`url(#${uid}-tile-clip)`}>
        <rect x="8" y="24" width="13" height="13" fill="#f2efe2" />
        <rect x="21" y="24" width="13" height="13" fill="#769656" />
        <rect x="8" y="37" width="13" height="13" fill="#769656" />
        <rect x="21" y="37" width="13" height="13" fill="#e5e1cf" />
      </g>
      <rect
        x="8"
        y="24"
        width="26"
        height="26"
        rx="5.5"
        fill="none"
        stroke="#345218"
        strokeWidth="2"
      />
      {/* Diagonal walnut/charcoal handle */}
      <path
        d="M 41.5 39.5 L 54.5 52.5"
        stroke="#2a221c"
        strokeWidth="10.5"
        strokeLinecap="round"
      />
      <path
        d="M 41.5 39.5 L 54.2 52.2"
        stroke={`url(#${uid}-handle)`}
        strokeWidth="7.8"
        strokeLinecap="round"
      />
      <path
        d="M 42.5 38.5 L 52 48"
        stroke="#a89483"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.6"
      />
      {/* Outer emerald extruded bezel with shadow separation */}
      <circle cx="31.5" cy="29.5" r="19" fill="#000000" opacity="0.22" />
      <circle cx="31.5" cy="29" r="18.2" fill="#3a661e" />
      <circle
        cx="31.5"
        cy="26.5"
        r="18.2"
        fill={`url(#${uid}-bezel)`}
        stroke="#36611b"
        strokeWidth="1.5"
      />
      {/* Inner dark glass lens */}
      <circle
        cx="31.5"
        cy="26.5"
        r="13.2"
        fill={`url(#${uid}-lens)`}
        stroke="#36611b"
        strokeWidth="1.2"
      />
      {/* Diagonal lens sheen */}
      <path
        d="M 22.2 21.5 A 11.2 11.2 0 0 1 35 15.8"
        fill="none"
        stroke="#a3d9ff"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* Glowing golden 4-point brilliant star */}
      <path
        d="M 31.5 16.5 L 34.4 23.6 L 41.5 26.5 L 34.4 29.4 L 31.5 36.5 L 28.6 29.4 L 21.5 26.5 L 28.6 23.6 Z"
        fill={`url(#${uid}-star)`}
        stroke="#b57109"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <circle cx="31.5" cy="26.5" r="2.2" fill="#ffffff" opacity="0.85" />
    </svg>
  );
}

/** Brushed-steel & sky-blue 3D compass over a rounded mini 2x2 board tile (Explore). */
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
        <clipPath id={`${uid}-board-clip`}>
          <rect x="8" y="8" width="34" height="34" rx="7.5" />
        </clipPath>
        <linearGradient id={`${uid}-ring`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#6fb1e8" />
          <stop offset="48%" stopColor="#417fb8" />
          <stop offset="100%" stopColor="#264b73" />
        </linearGradient>
        <linearGradient id={`${uid}-dial`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f7fbff" />
          <stop offset="100%" stopColor="#d4e2f0" />
        </linearGradient>
        <linearGradient id={`${uid}-north`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff7366" />
          <stop offset="100%" stopColor="#c42f25" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="32" cy="57" rx="22" ry="3.8" fill="#000000" opacity="0.22" />
      {/* Mini 2x2 board tile background */}
      <rect x="8" y="11" width="34" height="34" rx="7.5" fill="#324e1b" />
      <g clipPath={`url(#${uid}-board-clip)`}>
        <rect x="8" y="8" width="17" height="17" fill="#f0efe0" />
        <rect x="25" y="8" width="17" height="17" fill="#769656" />
        <rect x="8" y="25" width="17" height="17" fill="#769656" />
        <rect x="25" y="25" width="17" height="17" fill="#e6e4d2" />
      </g>
      <rect
        x="8"
        y="8"
        width="34"
        height="34"
        rx="7.5"
        fill="none"
        stroke="#2c4717"
        strokeWidth="2.2"
      />
      {/* Compass 3D extruded housing */}
      <circle cx="37.5" cy="39" r="18.2" fill="#1e3652" />
      <circle
        cx="37.5"
        cy="36"
        r="18.2"
        fill={`url(#${uid}-ring)`}
        stroke="#18304a"
        strokeWidth="2"
      />
      {/* Compass dial face */}
      <circle
        cx="37.5"
        cy="36"
        r="13.8"
        fill={`url(#${uid}-dial)`}
        stroke="#2b4b6f"
        strokeWidth="1.1"
      />
      {/* Cardinal tick marks */}
      <g stroke="#3e5e80" strokeWidth="1.8" strokeLinecap="round">
        <line x1="37.5" y1="24.2" x2="37.5" y2="26.8" />
        <line x1="37.5" y1="45.2" x2="37.5" y2="47.8" />
        <line x1="25.7" y1="36" x2="28.3" y2="36" />
        <line x1="46.7" y1="36" x2="49.3" y2="36" />
      </g>
      {/* Compass needle tilted NE */}
      <g transform="rotate(36 37.5 36)">
        <polygon
          points="37.5,23.5 43.5,36 31.5,36"
          fill={`url(#${uid}-north)`}
          stroke="#7d1f19"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <polygon
          points="37.5,48.5 43.5,36 31.5,36"
          fill="#8aa4bf"
          stroke="#2d4966"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </g>
      {/* Glossy lens highlight arc */}
      <path
        d="M 28.5 31.5 A 10.5 10.5 0 0 1 40.5 26"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Golden center pin */}
      <circle
        cx="37.5"
        cy="36"
        r="3.2"
        fill="#ffd866"
        stroke="#a36b0f"
        strokeWidth="1.1"
      />
    </svg>
  );
}

/** Glossy 3D emerald upward arrow rising from a slate tray with a tucked PGN sheet (Import PGN). */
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
        <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffdf7" />
          <stop offset="100%" stopColor="#dfd8c7" />
        </linearGradient>
        <linearGradient id={`${uid}-arrow`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#a7de6a" />
          <stop offset="52%" stopColor="#72b03a" />
          <stop offset="100%" stopColor="#4c8021" />
        </linearGradient>
        <linearGradient id={`${uid}-tray`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#76808f" />
          <stop offset="100%" stopColor="#444b54" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="32" cy="56" rx="22" ry="3.8" fill="#000000" opacity="0.22" />
      {/* Tucked cream PGN score sheet behind arrow */}
      <rect
        x="15"
        y="24"
        width="34"
        height="24"
        rx="4"
        fill={`url(#${uid}-paper)`}
        stroke="#8a8070"
        strokeWidth="1.7"
      />
      <g stroke="#b8af9e" strokeWidth="2" strokeLinecap="round">
        <line x1="20" y1="31" x2="27" y2="31" />
        <line x1="37" y1="31" x2="44" y2="31" />
        <line x1="20" y1="36.5" x2="26" y2="36.5" />
        <line x1="38" y1="36.5" x2="44" y2="36.5" />
      </g>
      {/* Extruded 3D arrow bevel */}
      <path
        d="M 32 10 L 47 26.5 H 38.5 V 41 H 25.5 V 26.5 H 17 Z"
        transform="translate(0, 3)"
        fill="#335c17"
      />
      {/* Glossy emerald upward arrow */}
      <path
        d="M 32 9.5 L 47 26 H 38.5 V 40.5 H 25.5 V 26 H 17 Z"
        fill={`url(#${uid}-arrow)`}
        stroke="#366118"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Arrow specular highlight */}
      <path
        d="M 21.8 24 L 32 12.8 L 35.5 16.5"
        fill="none"
        stroke="#d6f5ab"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.72"
      />
      {/* Slate beveled tray base */}
      <path
        d="M 8 38.5 H 18.5 L 22 44.5 H 42 L 45.5 38.5 H 56 V 50.5 Q 56 54.5 52 54.5 H 12 Q 8 54.5 8 50.5 Z"
        fill="#262a30"
      />
      <path
        d="M 8 35.5 H 18.5 L 22 41.5 H 42 L 45.5 35.5 H 56 V 47.5 Q 56 51.5 52 51.5 H 12 Q 8 51.5 8 47.5 Z"
        fill={`url(#${uid}-tray)`}
        stroke="#262a30"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Tray front lip glint */}
      <line
        x1="12"
        y1="47.5"
        x2="52"
        y2="47.5"
        stroke="#a5b0bf"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.72"
      />
    </svg>
  );
}

/** Warm walnut-and-cream 3D chess scorebook with emerald ribbon and clock emblem (History). */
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
        <linearGradient id={`${uid}-cover`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#bd8758" />
          <stop offset="52%" stopColor="#8f5d34" />
          <stop offset="100%" stopColor="#633c1e" />
        </linearGradient>
        <linearGradient id={`${uid}-pages`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#faf6ec" />
          <stop offset="100%" stopColor="#dfd5c1" />
        </linearGradient>
        <linearGradient id={`${uid}-ribbon`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#94cc5a" />
          <stop offset="100%" stopColor="#4f8224" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="32" cy="57" rx="19" ry="3.5" fill="#000000" opacity="0.22" />
      <g transform="rotate(-5 32 30)">
        {/* Back cover depth */}
        <rect x="13" y="10.5" width="39" height="45" rx="5.5" fill="#4a2c16" />
        {/* Stacked cream page block at bottom */}
        <rect
          x="14.5"
          y="44"
          width="36"
          height="10.5"
          rx="3"
          fill={`url(#${uid}-pages)`}
          stroke="#9c8d73"
          strokeWidth="1.2"
        />
        <line
          x1="16"
          y1="49"
          x2="49"
          y2="49"
          stroke="#c9bda7"
          strokeWidth="1.2"
        />
        {/* Main walnut leather cover */}
        <rect
          x="12"
          y="7.5"
          width="40"
          height="41"
          rx="5.5"
          fill={`url(#${uid}-cover)`}
          stroke="#52331b"
          strokeWidth="1.5"
        />
        {/* Spine ridge */}
        <path
          d="M 12 13 Q 12 7.5 17.5 7.5 H 20 V 48.5 H 17.5 Q 12 48.5 12 43 Z"
          fill="#5c381c"
          opacity="0.72"
        />
        {/* Glossy cover highlight */}
        <line
          x1="22.5"
          y1="10.5"
          x2="48"
          y2="10.5"
          stroke="#e6b88a"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.52"
        />
        {/* Bold emerald bookmark ribbon hanging below */}
        <path
          d="M 27 48 H 37 V 59.5 L 32 55.2 L 27 59.5 Z"
          fill={`url(#${uid}-ribbon)`}
          stroke="#365c17"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Tiny gold & white clock face emblem on cover */}
        <circle
          cx="35"
          cy="27.5"
          r="10"
          fill="#fffdf5"
          stroke="#ffd452"
          strokeWidth="3.2"
        />
        <circle
          cx="35"
          cy="27.5"
          r="11.6"
          fill="none"
          stroke="#6b4212"
          strokeWidth="1"
        />
        <path
          d="M 35 21.5 V 27.5 L 39.2 30"
          fill="none"
          stroke="#4f3018"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/** Interlocking 2x2 rounded cel-shaded tactical tiles with extruded bevels (Themes). */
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
        <linearGradient id={`${uid}-orange`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffad61" />
          <stop offset="100%" stopColor="#ea7621" />
        </linearGradient>
        <linearGradient id={`${uid}-green`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a0db65" />
          <stop offset="100%" stopColor="#69a336" />
        </linearGradient>
        <linearGradient id={`${uid}-blue`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7cc7ff" />
          <stop offset="100%" stopColor="#3c92de" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe478" />
          <stop offset="100%" stopColor="#e8ae20" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="32" cy="57" rx="22" ry="3.6" fill="#000000" opacity="0.2" />
      {/* Extruded bottom bevels */}
      <rect x="8" y="12" width="22.5" height="19.5" rx="5.5" fill="#b34d0d" />
      <rect
        x="33.5"
        y="12"
        width="22.5"
        height="19.5"
        rx="5.5"
        fill="#46731e"
      />
      <rect x="8" y="36" width="22.5" height="19.5" rx="5.5" fill="#215c94" />
      <rect
        x="33.5"
        y="36"
        width="22.5"
        height="19.5"
        rx="5.5"
        fill="#a8790d"
      />
      {/* Top glossy tactical tiles */}
      <rect
        x="8"
        y="8.5"
        width="22.5"
        height="19.5"
        rx="5.5"
        fill={`url(#${uid}-orange)`}
        stroke="#a6470b"
        strokeWidth="1.3"
      />
      <rect
        x="33.5"
        y="8.5"
        width="22.5"
        height="19.5"
        rx="5.5"
        fill={`url(#${uid}-green)`}
        stroke="#3e6919"
        strokeWidth="1.3"
      />
      <rect
        x="8"
        y="32.5"
        width="22.5"
        height="19.5"
        rx="5.5"
        fill={`url(#${uid}-blue)`}
        stroke="#1e5487"
        strokeWidth="1.3"
      />
      <rect
        x="33.5"
        y="32.5"
        width="22.5"
        height="19.5"
        rx="5.5"
        fill={`url(#${uid}-gold)`}
        stroke="#9e710b"
        strokeWidth="1.3"
      />
      {/* Crisp top specular highlights */}
      <g
        stroke="#ffffff"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.58"
      >
        <line x1="12.5" y1="12.2" x2="23.5" y2="12.2" />
        <line x1="38" y1="12.2" x2="49" y2="12.2" />
        <line x1="12.5" y1="36.2" x2="23.5" y2="36.2" />
        <line x1="38" y1="36.2" x2="49" y2="36.2" />
      </g>
    </svg>
  );
}

/** Sculpted 3D teal-and-amber bullseye drill target with precision arrow (Train). */
export function TrainWhistleCoachIcon({ size = 24, className }: IconProps) {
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
        <linearGradient id={`${uid}-teal`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#45cfc0" />
          <stop offset="55%" stopColor="#269e91" />
          <stop offset="100%" stopColor="#166b63" />
        </linearGradient>
        <linearGradient id={`${uid}-cream`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffcf5" />
          <stop offset="100%" stopColor="#e0d6c3" />
        </linearGradient>
        <linearGradient id={`${uid}-amber`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#ffe17a" />
          <stop offset="58%" stopColor="#f5b12a" />
          <stop offset="100%" stopColor="#c97a0c" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="30" cy="56" rx="20" ry="3.8" fill="#000000" opacity="0.22" />
      {/* Extruded bottom shield depth */}
      <circle cx="29" cy="36" r="21" fill="#104f4a" />
      {/* Outer teal target ring */}
      <circle
        cx="29"
        cy="33"
        r="21"
        fill={`url(#${uid}-teal)`}
        stroke="#0f4d48"
        strokeWidth="1.5"
      />
      {/* Warm cream inner ring */}
      <circle
        cx="29"
        cy="33"
        r="14.2"
        fill={`url(#${uid}-cream)`}
        stroke="#166b63"
        strokeWidth="1.2"
      />
      {/* Inner teal ring */}
      <circle cx="29" cy="33" r="9.4" fill={`url(#${uid}-teal)`} />
      {/* Amber-gold bullseye center */}
      <circle
        cx="29"
        cy="33"
        r="5.2"
        fill={`url(#${uid}-amber)`}
        stroke="#945908"
        strokeWidth="1"
      />
      {/* Glossy upper rim highlight */}
      <path
        d="M 14 23 A 18 18 0 0 1 31 14.5"
        fill="none"
        stroke="#a6f2ea"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.62"
      />
      {/* Precision dart/arrow chevron striking the bullseye */}
      <path
        d="M 52 10 L 31.5 30.5"
        stroke="#7a4c09"
        strokeWidth="5.4"
        strokeLinecap="round"
      />
      <path
        d="M 52 10 L 31.5 30.5"
        stroke={`url(#${uid}-amber)`}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M 48 14 V 6.5 L 55.5 10 L 52 14 Z"
        fill="#ff8a3d"
        stroke="#94410d"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M 50 16 H 57.5 L 54 8.5 L 50 12 Z"
        fill="#ffd452"
        stroke="#945908"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Sculpted 3D ivory-and-gold endgame king standing on a dark walnut square (Endgames). */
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
        <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#855835" />
          <stop offset="100%" stopColor="#52341c" />
        </linearGradient>
        <linearGradient id={`${uid}-ivory`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#faf3e3" />
          <stop offset="55%" stopColor="#e2d4b7" />
          <stop offset="100%" stopColor="#b8a482" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffe885" />
          <stop offset="55%" stopColor="#f2b830" />
          <stop offset="100%" stopColor="#c27e0f" />
        </linearGradient>
      </defs>
      {/* Ambient shadow */}
      <ellipse cx="32" cy="58" rx="22" ry="3.4" fill="#000000" opacity="0.24" />
      {/* Rounded dark walnut board square with 3D extruded bevel */}
      <path
        d="M 10 49.5 L 32 41 L 54 49.5 L 32 58.5 Z"
        fill="#3a2312"
        stroke="#29180b"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M 10 46 L 32 37.5 L 54 46 L 32 55 Z"
        fill={`url(#${uid}-wood)`}
        stroke="#3d2513"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M 15 45.8 L 32 39.2 L 49 45.8"
        fill="none"
        stroke="#b58359"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Gold cross finial */}
      <path
        d="M 29.2 5.5 H 34.8 V 10.2 H 39.5 V 15.2 H 34.8 V 20.5 H 29.2 V 15.2 H 24.5 V 10.2 H 29.2 Z"
        fill={`url(#${uid}-gold)`}
        stroke="#784b06"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* King crown body */}
      <path
        d="M 21.5 34.5 L 18 24.5 C 17 21 20 18.5 23.8 19.5 C 27 20.2 29.5 22 32 22 C 34.5 22 37 20.2 40.2 19.5 C 44 18.5 47 21 46 24.5 L 42.5 34.5 Z"
        fill={`url(#${uid}-ivory)`}
        stroke="#6e4e24"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Subtle vertical center seam on crown */}
      <line
        x1="32"
        y1="22.5"
        x2="32"
        y2="34"
        stroke="#a38b66"
        strokeWidth="1.5"
        opacity="0.7"
      />
      {/* Golden crown band */}
      <rect
        x="19"
        y="33.2"
        width="26"
        height="5"
        rx="2.5"
        fill={`url(#${uid}-gold)`}
        stroke="#784b06"
        strokeWidth="1.5"
      />
      {/* King sculpted base */}
      <path
        d="M 18 46.5 C 18 42.2 21.5 38.5 24 38 H 40 C 42.5 38.5 46 42.2 46 46.5 Z"
        fill={`url(#${uid}-ivory)`}
        stroke="#6e4e24"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Ivory left specular rim highlight */}
      <path
        d="M 21.5 23.5 L 24 32 M 21 44.5 C 21.8 41.8 23.8 40 26 39.8"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.82"
      />
    </svg>
  );
}
