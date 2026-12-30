import { useId } from 'react';
import type { PlayerAvatarProps } from './types';

/**
 * Canonical 3D shaded pawn player avatar (Chess.com-style default player avatar).
 * Single source of truth across all Mobile and Desktop screens.
 */
export function PlayerAvatar({
  size = 34,
  radius = 6,
  framed = true,
  className,
}: PlayerAvatarProps) {
  const uid = useId().replace(/:/g, '');
  const isFluid = size === '100%';
  const basePx = isFluid ? 48 : size;
  const rx = radius > 0 && basePx > 0 ? Math.round((radius / basePx) * 64) : 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      style={{ display: 'block' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#efede8" />
          <stop offset="100%" stopColor="#dad7cf" />
        </linearGradient>
        <linearGradient id={`${uid}-pawn`} x1="0.2" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#bebbb5" />
          <stop offset="55%" stopColor="#9d9a94" />
          <stop offset="100%" stopColor="#7c7974" />
        </linearGradient>
      </defs>
      {framed ? (
        <rect
          x="0.75"
          y="0.75"
          width="62.5"
          height="62.5"
          rx={rx}
          fill={`url(#${uid}-bg)`}
          stroke="rgba(41, 40, 37, 0.14)"
          strokeWidth="1.5"
        />
      ) : (
        <rect
          x="0"
          y="0"
          width="64"
          height="64"
          rx={rx}
          fill={`url(#${uid}-bg)`}
        />
      )}
      {/* Soft pawn shadow */}
      <ellipse
        cx="32"
        cy="55.5"
        rx="17"
        ry="3.2"
        fill="#000000"
        opacity="0.12"
      />
      {/* Pawn base */}
      <path
        d="M 15.5 54.5 C 15.5 48.2 21 44.5 25 43.2 L 39 43.2 C 43 44.5 48.5 48.2 48.5 54.5 Z"
        fill={`url(#${uid}-pawn)`}
      />
      {/* Pawn trunk */}
      <path
        d="M 23.5 44.2 C 25.5 38 26.8 33 27 29.2 H 37 C 37.2 33 38.5 38 40.5 44.2 Z"
        fill={`url(#${uid}-pawn)`}
      />
      {/* Collar ring */}
      <rect x="22" y="27.2" width="20" height="4.4" rx="2.2" fill="#9a9791" />
      {/* Spherical pawn head */}
      <circle cx="32" cy="18.8" r="9.6" fill={`url(#${uid}-pawn)`} />
      {/* Specular head highlight */}
      <ellipse
        cx="28.8"
        cy="15.5"
        rx="3.2"
        ry="2.2"
        transform="rotate(-25 28.8 15.5)"
        fill="#e5e3de"
        opacity="0.68"
      />
    </svg>
  );
}

/** @deprecated Alias for `PlayerAvatar`. */
export const NeutralPawnAvatar = PlayerAvatar;
