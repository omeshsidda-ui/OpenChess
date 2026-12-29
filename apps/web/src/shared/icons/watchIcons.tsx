import { useId } from 'react';
import type { IconProps } from './types';

/**
 * Monochrome Chess.com-style Binoculars glyph for the 5-tab mobile bottom bar
 * and Desktop sidebar (inherits currentColor so active/inactive states stay crisp).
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
      {/* Left & right angled barrels */}
      <path
        d="M5.2 6.2C5.5 4.9 6.6 4 7.9 4H9.4C10.3 4 11 4.7 11 5.6V9.2H13V5.6C13 4.7 13.7 4 14.6 4H16.1C17.4 4 18.5 4.9 18.8 6.2L21.1 14.4C21.5 16.9 19.6 19.3 17 19.3C14.7 19.3 12.9 17.6 12.8 15.3V12.8H11.2V15.3C11.1 17.6 9.3 19.3 7 19.3C4.4 19.3 2.5 16.9 2.9 14.4L5.2 6.2Z"
        fill="currentColor"
      />
      {/* Lens ring cutouts */}
      <circle cx="7.1" cy="15.1" r="2.2" fill="var(--canvas, #201f1d)" />
      <circle cx="16.9" cy="15.1" r="2.2" fill="var(--canvas, #201f1d)" />
      {/* Subtle lens specular dots */}
      <circle cx="6.4" cy="14.3" r="0.65" fill="currentColor" opacity="0.55" />
      <circle cx="16.2" cy="14.3" r="0.65" fill="currentColor" opacity="0.55" />
    </svg>
  );
}

/**
 * 3D cel-shaded Chess.com-style Binoculars icon (slate-charcoal barrels,
 * metallic bridge, glowing sky-blue lenses with crisp specular reflections).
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
          <stop offset="0%" stopColor="#727c88" />
          <stop offset="48%" stopColor="#464d56" />
          <stop offset="100%" stopColor="#2b3036" />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8a95a3" />
          <stop offset="100%" stopColor="#3c424a" />
        </linearGradient>
        <radialGradient id={`${uid}-lens`} cx="0.35" cy="0.32" r="0.72">
          <stop offset="0%" stopColor="#d9f4ff" />
          <stop offset="45%" stopColor="#6ec2f0" />
          <stop offset="85%" stopColor="#2e7cb5" />
          <stop offset="100%" stopColor="#1b4d78" />
        </radialGradient>
      </defs>
      {/* Contact shadow */}
      <ellipse cx="32" cy="54" rx="24" ry="4.5" fill="#000000" opacity="0.22" />
      {/* Center bridge & focus wheel */}
      <rect x="25" y="21" width="14" height="14" rx="3" fill="#353b42" />
      <rect x="28.5" y="16" width="7" height="11" rx="2.5" fill="#5e6773" />
      <line
        x1="32"
        y1="17.5"
        x2="32"
        y2="25.5"
        stroke="#272b30"
        strokeWidth="1.5"
      />
      {/* Left & right angled barrels */}
      <path
        d="M 14.5 16.5 Q 15.5 12 20.5 12 H 26 Q 29 12 29 15.5 L 28.5 39 H 7.5 Z"
        fill={`url(#${uid}-body)`}
      />
      <path
        d="M 49.5 16.5 Q 48.5 12 43.5 12 H 38 Q 35 12 35 15.5 L 35.5 39 H 56.5 Z"
        fill={`url(#${uid}-body)`}
      />
      {/* Left & right objective rings */}
      <circle
        cx="18"
        cy="39.5"
        r="13.5"
        fill={`url(#${uid}-rim)`}
        stroke="#262b30"
        strokeWidth="1.4"
      />
      <circle
        cx="46"
        cy="39.5"
        r="13.5"
        fill={`url(#${uid}-rim)`}
        stroke="#262b30"
        strokeWidth="1.4"
      />
      {/* Inner lens bezels */}
      <circle cx="18" cy="39.5" r="10.2" fill="#23282e" />
      <circle cx="46" cy="39.5" r="10.2" fill="#23282e" />
      {/* Sky-blue glass lenses */}
      <circle cx="18" cy="39.5" r="8.4" fill={`url(#${uid}-lens)`} />
      <circle cx="46" cy="39.5" r="8.4" fill={`url(#${uid}-lens)`} />
      {/* Specular lens glints */}
      <ellipse
        cx="14.8"
        cy="36.2"
        rx="3.1"
        ry="1.8"
        transform="rotate(-32 14.8 36.2)"
        fill="#ffffff"
        opacity="0.72"
      />
      <ellipse
        cx="42.8"
        cy="36.2"
        rx="3.1"
        ry="1.8"
        transform="rotate(-32 42.8 36.2)"
        fill="#ffffff"
        opacity="0.72"
      />
    </svg>
  );
}

/** 3D warm-gold tournament trophy for Events Today section headers. */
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
        <linearGradient id={`${uid}-gold`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#ffe57f" />
          <stop offset="52%" stopColor="#f5b82e" />
          <stop offset="100%" stopColor="#c47d0e" />
        </linearGradient>
        <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7c5333" />
          <stop offset="100%" stopColor="#4c311d" />
        </linearGradient>
      </defs>
      {/* Cup handles */}
      <path
        d="M 18 16 H 12 Q 9 16 9 21 C 9 28 14 32 20 32"
        fill="none"
        stroke="#d99416"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M 46 16 H 52 Q 55 16 55 21 C 55 28 50 32 44 32"
        fill="none"
        stroke="#d99416"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      {/* Main gold cup */}
      <path
        d="M 17 11 H 47 V 24 C 47 34 40.5 40.5 32 40.5 C 23.5 40.5 17 34 17 24 Z"
        fill={`url(#${uid}-gold)`}
        stroke="#b5710b"
        strokeWidth="1.2"
      />
      {/* Stem */}
      <rect x="28" y="39.5" width="8" height="9" rx="2" fill="#d69116" />
      <rect x="22" y="46.5" width="20" height="4.5" rx="2" fill="#f0b027" />
      {/* Base */}
      <rect
        x="17"
        y="50"
        width="30"
        height="8"
        rx="2.5"
        fill={`url(#${uid}-wood)`}
      />
      {/* Highlight */}
      <path
        d="M 22.5 15.5 V 26.5"
        stroke="#fff7cc"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

/** 3D violet chess pawn with dual broadcast radio waves for Streamers section headers. */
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
        <linearGradient id={`${uid}-violet`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c4a6ff" />
          <stop offset="55%" stopColor="#8e62e8" />
          <stop offset="100%" stopColor="#5e38b5" />
        </linearGradient>
      </defs>
      {/* Broadcast arcs */}
      <path
        d="M 41 18 A 14 14 0 0 1 41 36"
        fill="none"
        stroke="#a884f5"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M 47 12 A 22 22 0 0 1 47 42"
        fill="none"
        stroke="#7b52d6"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Chess pawn silhouette */}
      <circle cx="24" cy="20" r="8.5" fill={`url(#${uid}-violet)`} />
      <rect
        x="16"
        y="28.5"
        width="16"
        height="4.5"
        rx="2.2"
        fill={`url(#${uid}-violet)`}
      />
      <path d="M 18.5 33 H 29.5 L 34 48 H 14 Z" fill={`url(#${uid}-violet)`} />
      <rect x="10.5" y="47.5" width="27" height="7" rx="3.5" fill="#5e38b5" />
    </svg>
  );
}

/** 3D emerald pawn in metallic monitor frame for Broadcast Schedule section headers. */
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
        <linearGradient id={`${uid}-screen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#eff4ea" />
          <stop offset="100%" stopColor="#ccd6c3" />
        </linearGradient>
        <linearGradient id={`${uid}-pawn`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#9cd45a" />
          <stop offset="100%" stopColor="#5c8f2b" />
        </linearGradient>
      </defs>
      {/* Monitor frame */}
      <rect
        x="8"
        y="10"
        width="48"
        height="36"
        rx="6"
        fill="#44484d"
        stroke="#6c7178"
        strokeWidth="1.5"
      />
      <rect
        x="12"
        y="14"
        width="40"
        height="28"
        rx="3"
        fill={`url(#${uid}-screen)`}
      />
      {/* Stand */}
      <rect x="27" y="46" width="10" height="5" fill="#4f5459" />
      <rect x="19" y="50" width="26" height="4.5" rx="2.2" fill="#3a3e42" />
      {/* Green pawn centered in display */}
      <circle cx="32" cy="23.5" r="5.2" fill={`url(#${uid}-pawn)`} />
      <path d="M 27.5 29 H 36.5 L 39 39.5 H 25 Z" fill={`url(#${uid}-pawn)`} />
    </svg>
  );
}

/** Compact crimson live-signal badge icon for Streamer rows. */
export function LiveSignalIcon({ size = 24, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      className={className}
      aria-hidden="true"
    >
      <rect x="1" y="1" width="26" height="26" rx="6" fill="#d94238" />
      <circle cx="11.5" cy="14" r="2.2" fill="#ffffff" />
      <path
        d="M 15.2 10.6 A 5 5 0 0 1 15.2 17.4"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M 18.2 8 A 8.6 8.6 0 0 1 18.2 20"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}
