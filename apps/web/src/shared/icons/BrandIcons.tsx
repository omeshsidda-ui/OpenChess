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

export function ChessComPawnIcon({ size }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 38"
      width={size ?? 26}
      height={size ? Math.round((size * 30) / 26) : 30}
      fill="currentColor"
    >
      <circle cx="16" cy="8" r="7" />
      <path d="M9 14h14q4 2 0 5H9q-4-3 0-5m3 5h8q0 7 7 11H5q7-4 7-11M5 31h22q3 0 3 5H2q0-5 3-5" />
    </svg>
  );
}
