import { useId } from 'react';

function squareCenter(square: string): [number, number] {
  return [square.charCodeAt(0) - 97 + 0.5, 8 - Number(square[1]) + 0.5];
}

export function BoardArrow({
  move,
  role = 'best',
  flipped,
}: {
  move?: string;
  role?: 'plan' | 'idea' | 'best';
  flipped?: boolean;
}) {
  const marker = useId();
  if (!move || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move)) return null;
  const [x1, y1] = squareCenter(move.slice(0, 2));
  const [x2, y2] = squareCenter(move.slice(2, 4));
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  if (!length) return null;
  return (
    <svg
      className="board-arrow"
      data-role={role}
      data-flipped={flipped}
      viewBox="0 0 8 8"
      aria-hidden="true"
    >
      <defs>
        <marker
          id={marker}
          markerWidth=".48"
          markerHeight=".55"
          refX=".43"
          refY=".275"
          orient="auto"
          markerUnits="userSpaceOnUse"
        >
          <path d="M0 0 .48 .275 0 .55Z" fill="currentColor" />
        </marker>
      </defs>
      <line
        x1={x1}
        y1={y1}
        x2={x2 - (0.1 * dx) / length}
        y2={y2 - (0.1 * dy) / length}
        stroke="currentColor"
        strokeDasharray={role === 'plan' ? '.25 .10' : undefined}
        strokeWidth=".15"
        strokeLinecap="round"
        markerEnd={`url(#${marker})`}
      />
    </svg>
  );
}
