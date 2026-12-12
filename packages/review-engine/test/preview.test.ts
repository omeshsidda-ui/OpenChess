import { expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { bestPreview, type CoachingLine } from '../src';

function decision(fen: string, uci: string) {
  const board = new Chess(fen);
  const move = board.move(uci);
  return [
    { id: '0', uci: null, san: null, fen },
    { id: '1', uci, san: move.san, fen: board.fen() },
  ];
}
it('explains the queen attack and quotes only the matching searched variation', () => {
  const board = new Chess();
  for (const move of ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5']) board.move(move);
  const nodes = decision(board.fen(), 'g8f6');
  const line: CoachingLine = { moves: ['g7g6', 'h5g4'], source: 'engine' };
  const score = { depth: 4, pv: line.moves, cp: -32, mate: null };
  expect(bestPreview(nodes, 1, line, score)).toEqual({
    idea: 'g6 attacks the queen on h5.',
    score: 'Line estimate -0.32 for White',
  });
  for (const invalid of [
    { ...score, pv: ['g7g6', 'h5f3'] },
    { ...score, depth: 0 },
    { ...score, cp: NaN },
    { ...score, mate: -1 },
  ])
    expect(bestPreview(nodes, 1, line, invalid)?.score).toBeUndefined();
  expect(
    bestPreview(nodes, 1, { ...line, moves: ['g7g6', 'a1a8'] }, score),
  ).toBeUndefined();
});
it('keeps a verified drawing alternative separate from the engine', () => {
  const nodes = decision('8/8/3k2P1/8/8/8/6K1/8 b - - 0 1', 'd6d7');
  expect(
    bestPreview(nodes, 1, {
      moves: ['d6e7', 'g6g7', 'e7f7'],
      source: 'tablebase',
    })?.score,
  ).toBe('Verified draw');
});
