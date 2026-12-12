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
