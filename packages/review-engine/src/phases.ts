import { ordinaryGrade } from './grading';
import type { MoveReview, ReviewNode } from './index';

export type Phase = 'Opening' | 'Middlegame' | 'Endgame';
export type PhaseScore = { phase: Phase; white: number[]; black: number[] };

export function moveAccuracy(loss: number) {
  return 100 * Math.exp(-loss / 20);
}

export function average(values: readonly number[]) {
  return values.length
    ? Math.round(
        (10 * values.reduce((sum, value) => sum + value, 0)) / values.length,
      ) / 10
    : null;
}

// A transparent OpenChess convention. Count the material before each decision,
// and keep the endgame boundary stable even if a pawn later promotes.
export function decisionPhases(nodes: readonly ReviewNode[]) {
  const result = new Map<string, Phase>();
  let endgame = false;
  for (let i = 1; i < nodes.length; i++) {
    const [placement, , , , , fullmove] = nodes[i - 1].fen.split(' ');
    const material = [...placement.toLowerCase()].reduce(
      (sum, piece) =>
        sum +
        (piece === 'q'
          ? 9
          : piece === 'r'
            ? 5
            : piece === 'n' || piece === 'b'
              ? 3
              : 0),
      0,
    );
    endgame ||= material <= 20;
    const phase: Phase = endgame
      ? 'Endgame'
      : Number(fullmove) <= 10
        ? 'Opening'
        : 'Middlegame';
    result.set(nodes[i].id, phase);
  }
  return result;
}

export function phaseScores(
  nodes: readonly ReviewNode[],
  moves: Record<string, MoveReview>,
  decisions: ReadonlyMap<string, Phase>,
) {
  const phases = new Map<Phase, PhaseScore>();
  for (let i = 1; i < nodes.length; i++) {
    const turn = nodes[i - 1].fen.split(' ')[1];
    const phase = decisions.get(nodes[i].id)!;
    const move = moves[nodes[i].id];
    if (!move || move.forced || move.label === 'book' || move.loss === null)
      continue;
    const row = phases.get(phase) ?? { phase, white: [], black: [] };
    row[turn === 'w' ? 'white' : 'black'].push(move.loss);
    phases.set(phase, row);
  }
  function assess(losses: number[]) {
    const count = losses.length;
    const mean = count ? losses.reduce((a, b) => a + b, 0) / count : 0;
    return {
      count,
      accuracy: average(losses.map(moveAccuracy)),
      ...(count >= 3 && { assessment: ordinaryGrade(mean) }),
    };
  }
  return [...phases.values()].map(({ phase, white, black }) => ({
    phase,
    white: assess(white),
    black: assess(black),
  }));
}
