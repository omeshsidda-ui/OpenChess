import { ordinaryGrade } from './grading';
import type { MoveReview, ReviewNode } from './index';

export type Phase = 'Opening' | 'Middlegame' | 'Endgame';
export type PhaseScore = { phase: Phase; white: number[]; black: number[] };

export function moveAccuracy(loss: number) {
  if (loss <= 0) return 100;
  return Math.max(0, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669);
}

// Public methodology: https://lichess.org/page/accuracy. Use the same
// rolling White win probabilities for both sides. Book and forced plies
// supply context but do not earn accuracy. Reset the window across gaps.
export function gameAccuracy(
  nodes: readonly ReviewNode[],
  moves: Record<string, MoveReview>,
  scores: readonly (number | null)[],
) {
  const width = Math.max(2, Math.min(8, Math.round((nodes.length - 1) / 10)));
  function sideAccuracy(turn: string) {
    let weighted = 0,
      weights = 0,
      reciprocal = 0,
      count = 0;
    let start = 0;
    for (let i = 1; i < nodes.length; i++) {
      if (scores[i - 1] === null) start = i;
      const move = moves[nodes[i].id];
      if (
        move.loss === null ||
        move.label === 'book' ||
        move.forced ||
        nodes[i - 1].fen.split(' ')[1] !== turn
      )
        continue;
      const window = scores
        .slice(Math.max(start, i + 1 - width), i + 1)
        .filter((x) => x !== null);
      const mean =
        window.reduce((sum, x) => sum + x, 0) / Math.max(1, window.length);
      const variance =
        window.reduce((sum, x) => sum + (x - mean) ** 2, 0) /
        Math.max(1, window.length);
      // Give quiet moves nonzero weight and bound the effect of a single swing.
      const weight = Math.max(0.5, Math.min(12, Math.sqrt(variance)));
      const accuracy = moveAccuracy(move.loss);
      weights += weight;
      weighted += accuracy * weight;
      // Regularize the reciprocal by one percentage point. Near zero,
      // tiny search differences would otherwise dominate an entire game.
      reciprocal += 1 / (accuracy + 1);
      count++;
    }
    return count
      ? average([weighted / weights, Math.max(0, count / reciprocal - 1)])
      : null;
  }
  return { white: sideAccuracy('w'), black: sideAccuracy('b') };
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
