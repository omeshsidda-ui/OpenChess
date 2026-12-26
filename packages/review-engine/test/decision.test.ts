import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { reviewGame, refinementRoots } from '../src';
import type { CandidateEvidence } from '@openchess/engine-uci/types';

const fen = '5r1k/6pp/7N/3Q4/8/8/8/6K1 w - - 2 2';
const board = new Chess(fen);
const best = { depth: 3, cp: null, mate: 2, pv: ['d5g8', 'f8g8', 'h6f7'] };
const second = {
  depth: 3,
  cp: 549,
  mate: null,
  pv: ['h6f7', 'h8g8', 'f7e5', 'g8h8'],
};
const candidates: CandidateEvidence = {
  source: 'openchess-local',
  parentFen: fen,
  budgetMs: 280,
  legalMoves: board.moves().length,
  best,
  played: best,
  runnerUp: second,
};
const nodes = [
  { id: 'root', fen, san: null, uci: null },
  ...best.pv.map((uci, i) => {
    const { after, san } = board.move(uci);
    return { id: String(i + 1), fen: after, san, uci };
  }),
];

function review(data: CandidateEvidence) {
  return reviewGame(
    nodes,
    {
      root: { ...best, candidates: data },
      '1': { cp: null, mate: 1, pv: ['f8g8', 'h6f7'], depth: 3 },
    },
    new Set(),
    { WhiteElo: '1810', Result: '1-0' },
  );
}
it('records a temporary queen deficit and the searched reply without changing the grade', () => {
  const result = review(candidates);
  expect(result.moves['1'].label).toBe('best');
  expect(result.moves['1'].evidence).toMatchObject({
    rating: { tag: 'WhiteElo', value: 1810 },
    phase: 'Endgame',
    result: '1-0',
    mover: 'w',
    actualReply: 'f8g8',
    tied: false,
    played: {
      reply: 'f8g8',
      material: { trough: -9, net: -9 },
      checks: ['d5g8', 'h6f7'],
    },
  });
  expect(refinementRoots(nodes, result).has(0)).toBe(true);
});

it('rejects stale, partial, mixed or illegal evidence independently of the existing judgment', () => {
  for (const data of [
    { ...candidates, parentFen: board.fen() },
    { ...candidates, played: second },
    { ...candidates, runnerUp: best },
    { ...candidates, runnerUp: undefined },
    { ...candidates, runnerUp: { ...second, depth: 2 } },
    { ...candidates, played: { ...best, pv: ['d5g8', 'h8g8'] } },
    { ...candidates, played: { ...best, mate: -2 } },
  ]) {
    const move = review(data).moves['1'];
    expect(move.evidence).toBeUndefined();
    expect(move.label).toBe('best');
  }
});

it('preserves the prior position, Black rating source, ties and different actual reply', () => {
  const chess = new Chess();
  const line = [
    { id: '0', fen: chess.fen(), uci: null, san: null },
    ...['e2e4', 'e7e5', 'a2a3'].map((uci, i) => {
      const { after, san } = chess.move(uci);
      return { id: String(i + 1), fen: after, uci, san };
    }),
  ];
  const played = { cp: 5, mate: null, pv: ['e7e5', 'g1f3'], depth: 2 };
  const local = {
    ...candidates,
    parentFen: line[1].fen,
    legalMoves: 20,
    best: played,
    played,
    runnerUp: { ...played, pv: ['c7c5', 'g1f3'] },
  };
  const report = reviewGame(
    line,
    { '1': { ...played, candidates: local } },
    new Set(['2']),
    { BlackElo: '1400' },
  );
  expect(report.moves['2'].evidence).toMatchObject({
    beforeOpponentFen: line[0].fen,
    opponentMove: 'e2e4',
    mover: 'b',
    book: true,
    phase: 'Opening',
    rating: { tag: 'BlackElo', value: 1400 },
    result: null,
    tied: true,
    played: { reply: 'g1f3' },
    actualReply: 'a2a3',
  });
});

it('keeps the actual queen capture separate from the searched pawn defense', () => {
  const parent =
    'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5';
  const game = new Chess(parent);
  const count = game.moves().length;
  const line = [
    { id: '0', fen: parent, san: null, uci: null },
    ...['f3e5', 'g4d1'].map((uci, i) => {
      const m = game.move(uci);
      return { id: String(i + 1), uci, san: m.san, fen: m.after };
    }),
  ];
  const played = {
    depth: 3,
    cp: 141,
    mate: null,
    pv: ['f3e5', 'd6e5', 'd1g4'],
  };
  const local = {
    ...candidates,
    parentFen: parent,
    legalMoves: count,
    best: played,
    played,
    runnerUp: { depth: 3, cp: 36, mate: null, pv: ['h2h3', 'g4e6', 'c3d5'] },
  };
  const report = reviewGame(
    line,
    {
      '0': { ...played, candidates: local },
      '1': { ...played, pv: played.pv.slice(1) },
    },
    new Set(),
    {},
  );
  const evidence = report.moves['1'].evidence!;
  expect(evidence.actualReply).toBe('g4d1');
  expect(evidence.played.reply).toBe('d6e5');
  expect(evidence.played.captureReplies).toEqual(
    expect.arrayContaining(['g4d1', 'd6e5']),
  );
  expect(evidence.played.material).toMatchObject({ trough: -2, net: 1 });
  expect(evidence.rating).toBeNull();
  expect(refinementRoots(line, report).has(0)).toBe(true);
});
