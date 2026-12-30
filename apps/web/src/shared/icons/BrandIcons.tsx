import { useId } from 'react';
import knight from '@/shared/assets/openchess-knight.webp';

export function KnightIcon({
  size,
  className = 'library-knight',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <img
      className={className}
      src={knight}
      width={size ?? 26}
      height={size ?? 30}
      alt=""
    />
  );
}

/** Sculpted 3D emerald Staunton pawn badge for the Chess.com PGN import source tile. */
export function ChessComPawnIcon({ size }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const w = size ?? 26;
  const h = size ? Math.round((size * 30) / 26) : 30;
  return (
    <svg aria-hidden="true" viewBox="0 0 36 42" width={w} height={h}>
      <defs>
        <linearGradient
          id={`${uid}-cp-pawn`}
          x1="0.14"
          y1="0.06"
          x2="0.88"
          y2="0.94"
        >
          <stop offset="0%" stopColor="#b0e86b" />
          <stop offset="50%" stopColor="#77b83c" />
          <stop offset="100%" stopColor="#467a1c" />
        </linearGradient>
      </defs>
      {/* Contact shadow */}
      <ellipse cx="18" cy="39" rx="13" ry="2.2" fill="#000000" opacity="0.2" />
      {/* Sculpted base */}
      <path
        d="M 5 36.5 C 5 32 9 29.4 12.5 28.5 H 23.5 C 27 29.4 31 32 31 36.5 Q 31 38.2 29 38.2 H 7 Q 5 38.2 5 36.5 Z"
        fill={`url(#${uid}-cp-pawn)`}
      />
      {/* Trunk */}
      <path
        d="M 11.8 29 C 13.4 24.4 14.4 21 14.6 18 H 21.4 C 21.6 21 22.6 24.4 24.2 29 Z"
        fill={`url(#${uid}-cp-pawn)`}
      />
      {/* Curved collar */}
      <path
        d="M 10.2 17.8 Q 18 15.6 25.8 17.8 Q 26.5 19.4 25 20.2 H 11 Q 9.5 19.4 10.2 17.8 Z"
        fill="#66a62d"
      />
      {/* Head */}
      <circle cx="18" cy="10.2" r="7.2" fill={`url(#${uid}-cp-pawn)`} />
      {/* Specular head & base glints */}
      <ellipse
        cx="15.4"
        cy="7.8"
        rx="2.4"
        ry="1.6"
        transform="rotate(-26 15.4 7.8)"
        fill="#e8ffc4"
        opacity="0.82"
      />
      <path
        d="M 8.5 34.8 C 9.4 32.4 11.2 31 13.4 30.2"
        fill="none"
        stroke="#d8fab2"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  );
}
