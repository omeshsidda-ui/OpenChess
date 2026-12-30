import { useId } from 'react';
import type { PlayerAvatarProps } from './types';

/**
 * Canonical 3D shaded Staunton pawn player avatar.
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
        <linearGradient id={`${uid}-bg`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#f3f1ec" />
          <stop offset="100%" stopColor="#dad6cd" />
        </linearGradient>
        <linearGradient
          id={`${uid}-pawn`}
          x1="0.18"
          y1="0.04"
          x2="0.86"
          y2="0.96"
        >
          <stop offset="0%" stopColor="#c9c6bf" />
          <stop offset="52%" stopColor="#9d9a93" />
          <stop offset="100%" stopColor="#726f69" />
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
          stroke="rgba(41, 40, 37, 0.2)"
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
      {/* Soft pawn contact shadow */}
      <ellipse
        cx="32"
        cy="55.8"
        rx="17.5"
        ry="3.4"
        fill="#000000"
        opacity="0.15"
      />
      {/* Sculpted Staunton pawn base */}
      <path
        d="M 15 54.5 C 15 48 20.8 44.2 25 43 L 39 43 C 43.2 44.2 49 48 49 54.5 Q 49 56 46.8 56 H 17.2 Q 15 56 15 54.5 Z"
        fill={`url(#${uid}-pawn)`}
      />
      {/* Tapered pawn trunk */}
      <path
        d="M 23.2 44 C 25.4 37.8 26.8 33 27 29.2 H 37 C 37.2 33 38.6 37.8 40.8 44 Z"
        fill={`url(#${uid}-pawn)`}
      />
      {/* Curved Staunton collar */}
      <path
        d="M 21.5 29.2 Q 32 26.2 42.5 29.2 Q 43.5 31.2 41.5 32.2 H 22.5 Q 20.5 31.2 21.5 29.2 Z"
        fill="#9a9790"
      />
      {/* Spherical pawn head */}
      <circle cx="32" cy="18.6" r="9.8" fill={`url(#${uid}-pawn)`} />
      {/* Specular head & shoulder highlights */}
      <ellipse
        cx="28.6"
        cy="15.2"
        rx="3.4"
        ry="2.2"
        transform="rotate(-26 28.6 15.2)"
        fill="#f0eee9"
        opacity="0.76"
      />
      <path
        d="M 19.2 52.2 C 20.4 48.8 23.2 46.5 26 45.4"
        fill="none"
        stroke="#e8e5df"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.62"
      />
    </svg>
  );
}

/** @deprecated Alias for `PlayerAvatar`. */
export const NeutralPawnAvatar = PlayerAvatar;
