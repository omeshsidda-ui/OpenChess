// Percentage points on the OpenChess outcome scale. At a shared boundary
// the larger loss band wins. A zero caused by clipping is not proof of Best.
export function ordinaryGrade(loss: number, isBest = false) {
  if (isBest) return 'best';
  if (loss < 2) return 'excellent';
  if (loss < 5) return 'good';
  if (loss < 10) return 'inaccuracy';
  if (loss < 20) return 'mistake';
  return 'blunder';
}

// Same mover, same scale throughout. A large numerical drop can still
// leave a clear win, especially when a mate score turns into centipawns.
export function winPercent(cp: number) {
  return 100 / (1 + Math.exp(-0.00368208 * cp));
}

export function decisionGrade(
  loss: number,
  best: boolean,
  remaining: number | null,
) {
  const grade = ordinaryGrade(loss, best);
  return grade === 'blunder' &&
    remaining !== null &&
    remaining >= winPercent(180)
    ? 'mistake'
    : grade;
}
