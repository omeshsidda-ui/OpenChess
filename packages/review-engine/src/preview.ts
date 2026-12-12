import type { CoachingLine, Evaluation, ReviewNode } from './index';
import { replayLine } from './coaching';
import { drawingDefense } from './drawing-defense';
import { PIECE_NAMES } from './pieces';
import { decisionPhases } from './phases';
import { positionalIdea } from './position';
import { tacticalIdea, threatenedTargets, formatTargets } from './tactics';

// A score belongs to a specific searched line. Do not borrow the played
// child's score, or a score attached to a different provider variation.
export function bestPreview(
  nodes: readonly ReviewNode[],
  index: number,
  line: CoachingLine,
  evaluation?: Evaluation,
) {
  const parent = nodes[index - 1],
    played = nodes[index];
  if (!parent || !played || line.moves[0] === played.uci) return;
  const side = parent.fen.split(' ')[1] === 'w' ? 'w' : 'b';
  const replay = replayLine(parent.fen, line.moves, side);
  if (!replay || replay.events.length !== line.moves.length) return;
  const [first, reply] = replay.events;
  if (line.source === 'tablebase') {
    const defense = drawingDefense(parent.fen, first.uci);
    if (!defense?.draws) return;
    return { idea: defense.explanation, score: 'Verified draw' };
  }
  let score: string | undefined;
  if (
    evaluation &&
    evaluation.depth > 0 &&
    evaluation.pv.length === line.moves.length &&
    evaluation.pv.every((move, i) => move === line.moves[i])
  ) {
    if (replay.finalBoard.isCheckmate()) {
      const winner = replay.finalBoard.turn() === 'b' ? 'White' : 'Black';
      const mate =
        (winner === 'White' ? 1 : -1) * Math.ceil(line.moves.length / 2);
      if (evaluation.mate === mate && evaluation.cp === null)
        score = first.checkmate
          ? 'Checkmate'
          : `${winner} mates in ${Math.ceil((line.moves.length - 1) / 2)} in this line`;
    } else if (
      evaluation.mate === null &&
      evaluation.cp !== null &&
      Number.isFinite(evaluation.cp)
    ) {
      const pawns = evaluation.cp / 100;
      score = `Line estimate ${pawns > 0 ? '+' : ''}${pawns.toFixed(2)} for White`;
    }
  }
  const phase = decisionPhases(nodes.slice(0, index + 1)).get(played.id)!;
  let idea = tacticalIdea(replay) ?? positionalIdea(replay, phase);
  if (!idea) {
    const targets = threatenedTargets(
      replay.firstBoard,
      first.to,
      first.side,
      first.promotion ?? first.piece,
    );
    if (first.check)
      idea = `${first.san} gives check and requires an immediate response.`;
    else if (first.captured)
      idea = `${first.san} takes the ${PIECE_NAMES[first.captured]} on ${first.capturedSquare}.`;
    else if (targets.length)
      idea = `${first.san} attacks ${formatTargets(targets)}.`;
    else if (reply)
      idea = `After ${first.san}, the engine expects ${reply.san}.`;
    else idea = `The engine recommends ${first.san}.`;
  }
  return { idea, score };
}
