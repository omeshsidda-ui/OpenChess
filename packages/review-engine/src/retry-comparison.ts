import type { CandidateEvidence, LineScore } from '@openchess/engine-uci/types';
import { replayLine } from './coaching';

type Ranking = Pick<CandidateEvidence, 'best' | 'played' | 'reference'>;

// A short local search is evidence for practice, never an adjudication.
// Keep a wide ungraded band between plausible alternatives and clear losses.
function assess(
  fen: string,
  move: string,
  recommendation: string,
  ranking: Ranking,
  depth: number,
) {
  const { best, played, reference } = ranking;
  if (!reference || played.pv[0] !== move || reference.pv[0] !== recommendation)
    return;
  const side = fen.split(' ')[1] === 'w' ? 'w' : 'b';
  const sign = side === 'w' ? 1 : -1;
  function inspect(line: LineScore) {
    if (line.depth !== depth || !line.pv.length) return;
    const replay = replayLine(fen, line.pv, side);
    if (!replay || replay.events.length !== line.pv.length) return;
    const end = replay.events.at(-1)!;
    if (line.mate !== null) {
      if (
        line.cp !== null ||
        !end.checkmate ||
        line.mate !==
          (end.side === 'w' ? 1 : -1) * Math.ceil(replay.events.length / 2)
      )
        return;
    } else if (
      !Number.isFinite(line.cp) ||
      end.checkmate ||
      replay.events.length < 2
    )
      return;
    return replay.events;
  }
  const events = inspect(played);
  if (!events || !inspect(reference) || !inspect(best)) return;
  const [attempt, reply] = events;
  if (!reply) return;
  if (played.mate !== null && played.mate * sign > 0)
    return { outcome: 'winningMate', attempt, reply };
  if (
    played.mate !== null &&
    played.mate * sign < 0 &&
    (reference.mate === null || reference.mate * sign > 0)
  ) {
    return { outcome: 'mate', attempt, reply };
  }
  if (
    depth < 3 ||
    played.cp === null ||
    reference.cp === null ||
    best.cp === null
  )
    return;
  const loss = sign * (reference.cp - played.cp);
  const gap = sign * (best.cp - played.cp);
  if (gap < 0 || gap < loss) return;
  if (gap <= 20 && sign * best.cp >= -200)
    return { outcome: 'close', attempt, reply };
  if (loss >= 100 && sign * played.cp <= 200 && sign * reference.cp >= -200)
    return { outcome: 'worse', attempt, reply };
}

export function compareRetry(
  fen: string,
  move: string,
  recommendation: string,
  evidence: CandidateEvidence,
) {
  if (evidence.source !== 'openchess-local' || evidence.parentFen !== fen)
    return;
  const depth = evidence.best.depth;
  if (!Number.isInteger(depth) || depth < 2) return;
  const result = assess(fen, move, recommendation, evidence, depth);
  if (!result) return;
  const { outcome, attempt, reply } = result;
  // A legal checkmate on the very next move can be checked directly.
  if (!reply.checkmate) {
    if (depth < 4 || !evidence.previous) return;
    const prior = assess(
      fen,
      move,
      recommendation,
      evidence.previous,
      depth - 1,
    );
    if (prior?.outcome !== outcome) return;
  }
  if (outcome === 'winningMate') {
    return {
      accepted: true,
      verified: false,
      explanation: `Good alternative. The engine found a forced mate after ${attempt.san}.`,
    };
  }
  if (outcome === 'close') {
    return {
      accepted: true,
      verified: false,
      explanation: `Good alternative. ${attempt.san} stayed close to the top move at both search depths.`,
    };
  }
  const opponent = reply.side === 'w' ? 'White' : 'Black';
  const detail = reply.checkmate
    ? 'and checkmate immediately'
    : outcome === 'mate'
      ? 'and threaten mate'
      : 'with a better position than after the recommendation';
  return {
    accepted: false,
    verified: false,
    explanation: `After ${attempt.san}, ${opponent} can play ${reply.san} ${detail}.`,
    punishment: evidence.played.pv.slice(1, 6),
  };
}
