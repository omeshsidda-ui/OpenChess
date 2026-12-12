import type { Color } from 'chess.js';

// A relative, one-game estimate. Each expected point conceded is evidence
// for the opponent. One prior game at the PGN rating odds regularizes near-
// perfect play. No external pool or result-based rating update is involved.
export function gameRating(
  tags: Readonly<Record<string, string>>,
  losses: Record<Color, number[]>,
) {
  const white = Number(tags.WhiteElo),
    black = Number(tags.BlackElo);
  if (
    ![tags.WhiteElo, tags.BlackElo].every((t) => /^[1-9]\d{0,3}$/.test(t)) ||
    !['1-0', '0-1', '1/2-1/2'].includes(tags.Result) ||
    [tags.WhiteTitle, tags.BlackTitle].some(
      (t) => t?.toUpperCase() === 'BOT',
    ) ||
    Math.abs(white - black) > 400
  )
    return;
  const count = Math.min(losses.w.length, losses.b.length);
  if (
    count < 8 ||
    [losses.w, losses.b].some((values) =>
      values.some((loss) => !Number.isFinite(loss) || loss < 0 || loss > 100),
    )
  )
    return;
  // Equalize exposure when the sides made unequal numbers of decisions.
  const conceded = (values: number[]) =>
    (count * values.reduce((a, b) => a + b, 0)) / (100 * values.length);
  const w = conceded(losses.w),
    b = conceded(losses.b);
  if (w + b === 0) return;
  const expected = 1 / (1 + 10 ** ((black - white) / 400));
  const odds = (expected + b) / (1 - expected + w);
  const midpoint = (white + black) / 2;
  const halfGap = 200 * Math.log10(odds);
  const rounded = (n: number) => 10 * Math.round(n / 10);
  const estimate = {
    white: rounded(midpoint + halfGap),
    black: rounded(midpoint - halfGap),
  };
  if (Math.min(estimate.white, estimate.black) <= 0) return;
  return { ...estimate, baseline: { white, black }, count };
}
