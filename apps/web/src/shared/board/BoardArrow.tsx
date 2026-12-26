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
  if (!move || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move)) return null;
  const [x1, y1] = squareCenter(move.slice(0, 2));
  const [x2, y2] = squareCenter(move.slice(2, 4));
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  if (!length) return null;

  const knight = Math.abs(dx * dy) === 2;
  const longFile = Math.abs(dx) > Math.abs(dy);
  const tailX = knight ? (longFile ? Math.sign(dx) : 0) : dx / length;
  const tailY = knight ? (longFile ? 0 : Math.sign(dy)) : dy / length;
  const headX = knight ? (longFile ? 0 : Math.sign(dx)) : tailX;
  const headY = knight ? (longFile ? Math.sign(dy) : 0) : tailY;

  const tipX = x2 - 0.12 * headX;
  const tipY = y2 - 0.12 * headY;
  const headAngle = (Math.atan2(headY, headX) * 180) / Math.PI;
  let shaft = `M ${x1 + 0.36 * tailX} ${y1 + 0.36 * tailY}`;
  if (knight) {
    const cornerX = longFile ? x2 : x1;
    const cornerY = longFile ? y1 : y2;
    const radius = 0.18;
    shaft += ` L ${cornerX - radius * tailX} ${cornerY - radius * tailY}`;
    shaft += ` Q ${cornerX} ${cornerY} ${cornerX + radius * headX} ${cornerY + radius * headY}`;
  }
  shaft += ` L ${tipX - 0.23 * headX} ${tipY - 0.23 * headY}`;

  return (
    <svg
      className="board-arrow"
      data-role={role}
      data-flipped={flipped}
      viewBox="0 0 8 8"
      aria-hidden="true"
    >
      <path
        d={shaft}
        fill="none"
        stroke="currentColor"
        strokeWidth=".16"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 0 0 L -.34 -.21 L -.34 .21 Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth=".035"
        strokeLinejoin="round"
        transform={`translate(${tipX} ${tipY}) rotate(${headAngle})`}
      />
    </svg>
  );
}
