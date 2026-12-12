import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { replayLine } from '../src/coaching';
import { positionalIdea } from '../src/position';
import { reviewGame } from '../src';
import type { Phase } from '../src/phases';

function explain(fen: string, move: string, phase: Phase = 'Endgame') {
  const result = replayLine(fen, [move], new Chess(fen).turn());
  expect(result).toBeTruthy();
  return positionalIdea(result!, phase);
}

it('identifies passed pawns on either wing, including black, and checks adjacent files', () => {
  expect(explain('7k/8/8/P7/8/8/8/7K w - - 0 1', 'a5a6')).toContain(
    '2 squares from a8',
  );
  expect(explain('k7/8/8/8/8/7p/8/K7 b - - 0 1', 'h3h2')).toContain(
    '1 square from h1',
  );
  expect(explain('7k/1p6/8/P7/8/8/8/7K w - - 0 1', 'a5a6')).toBeUndefined();
  expect(explain('7k/8/P7/8/P7/8/8/7K w - - 0 1', 'a4a5')).toBeUndefined();
});

it('does not present a capturable double push as an uncontested passer', () => {
  expect(explain('7k/8/8/8/1p6/8/P7/7K w - - 0 1', 'a2a4')).toBeUndefined();
});

it('describes a pawn duo and king support without promising promotion', () => {
  expect(explain('7k/3p4/8/8/4P3/3P4/8/K7 w - - 0 1', 'd3d4')).toContain(
    'side by side',
  );
  expect(explain('7k/8/8/4P3/8/2K5/8/8 w - - 0 1', 'c3d4')).toContain(
    'protects the passed pawn',
  );
  expect(explain('7k/8/8/4p3/8/1K6/8/8 w - - 0 1', 'b3c3')).toContain(
    'closer to the opposing',
  );
});

it('distinguishes direct opposition from diagonal placement and a blocked square', () => {
  expect(explain('8/8/4k3/8/8/4K3/P7/8 w - - 0 1', 'e3e4')).toContain(
    'direct opposition',
  );
  expect(explain('8/8/4k3/8/8/4K3/P7/8 w - - 0 1', 'e3d4')).toBeUndefined();
  expect(explain('8/8/4k3/4P3/8/4K3/P7/8 w - - 0 1', 'e3e4')).not.toContain(
    'opposition',
  );
});

it('checks both sides for pawn blockers on a rook file', () => {
  const fen = '6k1/8/8/8/8/8/8/R6K w - - 0 1';
  expect(explain(fen, 'a1e1')).toContain('open e-file');
  expect(explain(fen.replace('6k1/8', '6k1/4p3'), 'a1e1')).toContain(
    'half-open',
  );
  expect(explain(fen.replace('8/R6K', '4P3/R6K'), 'a1e1')).toBeUndefined();
});

it('identifies development and the actual castled pawn shield', () => {
  expect(explain(new Chess().fen(), 'g1f3', 'Opening')).toContain(
    'controls d4 and e5',
  );
  const fen = '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1';
  expect(explain(fen, 'e1g1', 'Opening')).toContain('behind the pawns');
  expect(explain(fen.replace('5PPP', '6PP'), 'e1g1', 'Opening')).not.toContain(
    'behind the pawns',
  );
});

it('explains the recommendation without changing the grade or score', () => {
  const board = new Chess();
  const root = { id: '0', fen: board.fen(), san: null, uci: null };
  const played = board.move('a3');
  const nodes = [
    root,
    { id: '1', fen: board.fen(), san: played.san, uci: played.lan },
  ];
  const scores = {
    '0': { cp: 100, mate: null, pv: ['g1f3', 'd7d5'], depth: 4 },
    '1': { cp: -50, mate: null, pv: [], depth: 4 },
  };
  const baseline = reviewGame(nodes, scores);
  const completed = reviewGame(nodes, scores, new Set(), {});
  expect(completed.moves['1'].coach).toContain(
    'Consider Nf3. This develops the knight',
  );
  expect(completed.moves['1'].label).toBe(baseline.moves['1'].label);
  expect(completed.accuracy).toEqual(baseline.accuracy);
});
