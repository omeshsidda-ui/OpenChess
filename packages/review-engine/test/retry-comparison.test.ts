import { it, expect } from 'vitest';
import { Chess } from 'chess.js';
import type { CandidateEvidence } from '@openchess/engine-uci/types';
import { gradeRetry } from '../src';

function sample(
  loss: number,
  black = false,
  priorLoss = loss,
): CandidateEvidence {
  const board = new Chess();
  if (black) board.move('e4');
  function ranking(depth: number, gap: number) {
    const reference = {
      depth,
      cp: 0,
      mate: null,
      pv: black ? ['e7e5', 'g1f3'] : ['e2e4', 'e7e5'],
    };
    const played = {
      depth,
      cp: black ? gap : -gap,
      mate: null,
      pv: black ? ['c7c5', 'g1f3'] : ['d2d4', 'd7d5'],
    };
    return { reference, best: reference, played, runnerUp: played };
  }
  return {
    source: 'openchess-local',
    parentFen: board.fen(),
    budgetMs: 280,
    legalMoves: 20,
    ...ranking(4, loss),
    previous: ranking(3, priorLoss),
  };
}

function grade(evidence: CandidateEvidence) {
  return gradeRetry(
    evidence.parentFen!,
    evidence.played.pv[0],
    evidence.reference!.pv[0],
    evidence,
  );
}

it.each([true, false])(
  'compares alternatives from the mover perspective (black=%s)',
  (black) => {
    expect(grade(sample(20, black))).toMatchObject({
      accepted: true,
      verified: false,
    });
    const worse = sample(100, black);
    expect(grade(worse)).toMatchObject({
      accepted: false,
      punishment: worse.played.pv.slice(1),
    });
    expect(grade(sample(50, black)).uncertain).toBe(true);
    expect(grade(sample(10, black, 110)).uncertain).toBe(true);
    expect(grade(sample(150, black, 5)).uncertain).toBe(true);
  },
);

it('requires matching roots, consecutive depths and legal replies', () => {
  const data = sample(10);
  const run = () => gradeRetry(new Chess().fen(), 'd2d4', 'e2e4', data);
  data.previous!.played.depth = 2;
  expect(run().uncertain).toBe(true);
  data.previous!.played.depth = 3;
  data.played.pv[1] = 'd7d4';
  expect(run().uncertain).toBe(true);
  data.played.pv[1] = 'd7d5';
  data.reference!.pv[0] = 'a2a3';
  expect(run().uncertain).toBe(true);
  data.reference!.pv[0] = 'e2e4';
  data.parentFen = sample(20, true).parentFen;
  expect(run().uncertain).toBe(true);
});

it('does not reward matching a recommendation when the new leader is stronger', () => {
  const data = sample(10);
  data.best = { ...data.best, cp: 115, pv: ['g1f3', 'd7d5'] };
  expect(grade(data).uncertain).toBe(true);
});

it('checks a mating reply against the actual attempt before offering replay', () => {
  const board = new Chess();
  for (const san of ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5']) board.move(san);
  const best = { depth: 2, cp: -10, mate: null, pv: ['g7g6', 'h5f3'] };
  const data: CandidateEvidence = {
    ...sample(0),
    parentFen: board.fen(),
    best,
    reference: best,
    previous: undefined,
    played: { depth: 2, cp: null, mate: 1, pv: ['g8f6', 'h5f7'] },
  };
  expect(grade(data).punishment).toEqual(['h5f7']);
  data.played.mate = -1;
  expect(grade(data).uncertain).toBe(true);
  data.played.mate = 1;
  data.played.pv[1] = 'h5f3';
  expect(grade(data).uncertain).toBe(true);
});
