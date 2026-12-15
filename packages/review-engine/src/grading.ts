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
  // Near the boundary distinguish conceding a small edge with an
  // equal game from crossing into a clearly lost position.
  if (grade === 'mistake' && remaining !== null) {
    if (
      loss >= 12 &&
      remaining <= winPercent(-180) &&
      (loss >= 15 || loss + remaining >= winPercent(-100))
    )
      return 'blunder';
    if (loss < 12 && remaining >= winPercent(-50)) return 'inaccuracy';
  }
  return grade === 'blunder' &&
    remaining !== null &&
    remaining >= winPercent(180)
    ? 'mistake'
    : grade;
}

// A missed conversion leaves the mover in the game. Require an error
// that created the edge, or a decisive win given back to equality.
export function missedConversion(
  best: number,
  played: number,
  opponentLoss: number | null | undefined,
  earlier: number | null | undefined,
) {
  const opportunity =
    (opponentLoss ?? 0) >= 10 && (earlier == null || earlier < winPercent(180));
  return (
    played > winPercent(-180) &&
    played <= winPercent(50) &&
    ((opportunity && best >= winPercent(130)) ||
      (best >= winPercent(300) && played >= winPercent(-50)))
  );
}
