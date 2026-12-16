import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import puzzles from '../../../docs/game-review/parity/fixtures/lichess-puzzles.json';
import { replayLine } from '../src/coaching';
import { reviewedSkills, reviewGame, type ReviewNode } from '../src';
import { tacticalSkills } from '../src/skills';

function fixture(id: string) {
  const { fen, moves } = puzzles.find((item) => item.id === id)!;
  const board = new Chess(fen);
  board.move(moves[0]);
  return { board, solution: moves.slice(1) };
}

function tactics(board: Chess, uci: string) {
  return tacticalSkills(replayLine(board.fen(), [uci], board.turn())!);
}

it.each([
  ['000Pw', 'fork', 'king on g1 and the queen on c3'],
  ['000rO', 'fork', 'king on a5 and the rook on d8'],
  ['003wQ', 'pin', 'knight on d4 to the king on d2'],
])('verifies the exact targets in puzzle %s', (id, skill, targets) => {
  const { board, solution } = fixture(id);
  expect(tactics(board, solution[0])).toContainEqual({
    skill,
    detail: expect.stringContaining(targets),
  });
});

it.each([
  ['002IE', 'fork'], // The queen can capture the pawn, ending the fork.
  ['0017R', 'fork'], // The publisher tags the combination, not its first move.
  ['0018S', 'pin'],
  ['001xl', 'fork'], // A skewer attacks the second target only after the king moves.
  ['0039T', 'pin'],
  ['001KR', 'fork'], // The game is already over after mate.
  ['001Oo', 'hanging'], // The tempting first capture is immediately recaptured.
])('does not award %s under the %s skill', (id, skill) => {
  const { board, solution } = fixture(id);
  expect(tactics(board, solution[0]).map((item) => item.skill)).not.toContain(
    skill,
  );
});

it('credits a hanging piece on the actual capture ply in 000rO', () => {
  const { board, solution } = fixture('000rO');
  expect(tactics(board, solution[0]).map((item) => item.skill)).not.toContain(
    'hanging',
  );
  for (const move of solution.slice(0, 2)) board.move(move);
  expect(tactics(board, solution[2])).toContainEqual({
    skill: 'hanging',
    detail: expect.stringContaining('rook on d8'),
  });
});

it('rejects a fork when the other target can capture the forking knight', () => {
  const board = new Chess('4k3/8/3qb2r/8/7N/8/8/4K3 w - - 0 1');
  expect(tactics(board, 'h4f5').map((item) => item.skill)).not.toContain(
    'fork',
  );
});

it('recognizes first development, actual castling and exact indexed moves by side', () => {
  const board = new Chess();
  const nodes: ReviewNode[] = [
    { id: '0', fen: board.fen(), san: null, uci: null },
  ];
  for (const san of [
    'Nf3',
    'Nf6',
    'Ng1',
    'Ng8',
    'Nf3',
    'Nc6',
    'g3',
    'd6',
    'Bg2',
    'e6',
    'O-O',
  ]) {
    const move = board.move(san);
    nodes.push({
      id: String(nodes.length),
      fen: board.fen(),
      san: move.san,
      uci: move.lan,
    });
  }
  const book = new Set(['1', '2']);
  const report = reviewGame(
    nodes,
    Object.fromEntries(
      nodes.map((node) => [node.id, { cp: 0, mate: null, pv: [], depth: 8 }]),
    ),
    book,
  );
  expect(
    reviewedSkills(nodes, report, book, 'w').map(({ nodeId, skill }) => [
      nodeId,
      skill,
    ]),
  ).toEqual([
    ['1', 'opening'],
    ['1', 'development'],
    ['9', 'development'],
    ['11', 'castling'],
  ]);
  expect(
    reviewedSkills(nodes, report, new Set(), 'w').some(
      ({ skill }) => skill === 'opening',
    ),
  ).toBe(false);
  const mismatched = nodes.map((node) =>
    node.id === '11' ? { ...node, fen: nodes[10].fen } : node,
  );
  expect(
    reviewedSkills(mismatched, report, book, 'w').some(
      ({ skill }) => skill === 'castling',
    ),
  ).toBe(false);
  report.moves['11'].label = 'blunder';
  expect(
    reviewedSkills(nodes, report, book, 'w').some(
      ({ skill }) => skill === 'castling',
    ),
  ).toBe(false);
});

it('does not reward an equal recapture as a hanging piece or count repeated decisions twice', () => {
  const board = new Chess();
  const nodes: ReviewNode[] = [
    { id: '0', fen: board.fen(), uci: null, san: null },
  ];
  for (const san of [
    'Nf3',
    'Nf6',
    'Ng1',
    'Ng8',
    'Nf3',
    'Nc6',
    'e4',
    'e5',
    'Bb5',
    'a6',
    'Bxc6',
    'dxc6',
  ]) {
    const move = board.move(san);
    nodes.push({
      id: String(nodes.length),
      fen: move.after,
      san,
      uci: move.lan,
    });
  }
  const book = new Set(['1', '5']);
  const scores = Object.fromEntries(
    nodes.map((n) => [n.id, { cp: 0, mate: null, pv: [], depth: 10 }]),
  );
  const skills = reviewedSkills(nodes, reviewGame(nodes, scores, book), book);
  expect(
    skills.filter((m) => m.skill === 'opening').map((m) => m.nodeId),
  ).toEqual(['1']);
  expect(skills.filter((m) => m.skill === 'hanging')).toEqual([]);
});
