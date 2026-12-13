/** Internal negamax scores favor the player at the root. */
export type SearchLine = { score: number; pv: string[] };

/** Visit each legal root move once, in preferred order. The callback searches
 * the child with window (-Infinity, -floor) and returns its own perspective.
 * Throwing on timeout discards the entire iteration. */
export function rankRoot<T>(
  moves: readonly T[],
  uci: (move: T) => string,
  child: (move: T, floor: number) => SearchLine,
  played?: string,
  recommendation?: string,
) {
  let best: SearchLine | undefined;
  let runnerUp: SearchLine | undefined;
  let reference: SearchLine | undefined;
  let comparison: SearchLine | undefined;
  for (const move of moves) {
    const key = uci(move);
    // Sweep needs only first place. Refinement must prove second place too.
    const threshold = played ? runnerUp : best;
    const floor =
      key === played || key === recommendation
        ? -Infinity
        : (threshold?.score ?? -Infinity);
    const reply = child(move, floor);
    const score = -reply.score;
    // A fail-low is only an upper bound. Equality cannot displace the earlier
    // exact line. A tie for first still beats a strictly lower second place.
    if (score <= floor) continue;
    const line = { score, pv: [key, ...reply.pv] };
    if (key === recommendation) reference = line;
    if (key === played) comparison = line;
    if (!best || score > best.score) {
      runnerUp = best;
      best = line;
    } else if (!runnerUp || score > runnerUp.score) {
      runnerUp = line;
    }
  }
  if (!best) return undefined;
  return { ...best, comparison, reference, runnerUp: comparison && runnerUp };
}
