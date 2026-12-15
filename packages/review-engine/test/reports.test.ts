import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { reviewGame, type Evaluation, type ReviewNode } from '../src';
import { ordinaryGrade } from '../src/grading';
import { gameRating } from '../src/performance';

it('uses the higher band at each shared boundary and reserves Best for verified choices', () => {
  expect(
    [0, 1.99, 2, 4.99, 5, 9.99, 10, 19.99, 20, 100].map((x) =>
      ordinaryGrade(x),
    ),
  ).toEqual([
    'excellent',
    'excellent',
    'good',
    'good',
    'inaccuracy',
    'inaccuracy',
    'mistake',
    'mistake',
    'blunder',
    'blunder',
  ]);
  expect(ordinaryGrade(0, true)).toBe('best');
});

const tags = { WhiteElo: '1500', BlackElo: '1500', Result: '1-0' };
const low = Array(8).fill(2),
  high = Array(8).fill(12);
it('estimates relative performance symmetrically and accounts for exposure', () => {
  const a = gameRating(tags, { w: low, b: high })!;
  const b = gameRating(tags, { w: high, b: low })!;
  expect(a.white).toBeGreaterThan(1500);
  expect(a.black).toBeLessThan(1500);
  expect([a.white, a.black]).toEqual([b.black, b.white]);
  expect(gameRating(tags, { w: [...low, 2], b: high })).toEqual(a);
  expect(gameRating(tags, { w: low, b: low })).toMatchObject({
    white: 1500,
    black: 1500,
  });
});
it('withholds game rating for thin, incomplete or unreliable inputs', () => {
  const cases: Record<string, string>[] = [
    { WhiteElo: '?' },
    { WhiteElo: '0' },
    { BlackElo: '1901' },
    { WhiteTitle: 'BOT' },
    { Result: '*' },
  ];
  for (const overrides of cases)
    expect(
      gameRating({ ...tags, ...overrides }, { w: low, b: high }),
    ).toBeUndefined();
  expect(gameRating(tags, { w: low.slice(1), b: high })).toBeUndefined();
  expect(
    gameRating(tags, { w: Array(8).fill(0), b: Array(8).fill(0) }),
  ).toBeUndefined();
});

function fixture(pgn: string) {
  const board = new Chess();
  board.loadPgn(pgn);
  const nodes: ReviewNode[] = [
    { id: '0', fen: new Chess().fen(), uci: null, san: null },
  ];
  for (const move of board.history({ verbose: true }))
    nodes.push({
      id: String(nodes.length),
      fen: move.after,
      san: move.san,
      uci: move.lan,
    });
  return nodes;
}
function score(cp: number): Evaluation {
  return { cp, depth: 4, pv: [], mate: null };
}
it('separates per-phase judgments from accuracy and suppresses incomplete estimates', () => {
  const nodes = fixture(
    '1. a3 a6 2. h3 h6 3. Nf3 Nf6 4. d4 d5 5. c4 e6 6. Nc3 Be7 7. Bf4 O-O 8. e3 c5',
  );
  const evaluations = Object.fromEntries(
    nodes.map(({ id }, i) => [
      id,
      i % 2 ? { ...score(0), pv: [nodes[i + 1].uci!] } : score(120),
    ]),
  );
  const full = reviewGame(nodes, evaluations, undefined, tags);
  expect(full.rating?.count).toBe(8);
  expect(full.phases[0].white.assessment).toBe('mistake');
  expect(full.phases[0].black.assessment).toBe('excellent');
  expect(full.accuracy.black).toBe(100);
  expect(full.accuracy.white).toBeLessThan(100);
  expect(
    reviewGame(nodes, { ...evaluations, 4: undefined }, undefined, tags).rating,
  ).toBeUndefined();
  expect(
    reviewGame(nodes, evaluations, new Set(['1']), tags).rating,
  ).toBeUndefined();
});
it('leaves a forced reply out of both accuracy and phase samples', () => {
  const nodes = fixture('1. e4 e5 2. f3 Nc6 3. g4 Qh4+ 4. Ke2');
  const report = reviewGame(nodes, { 6: score(0), 7: score(-200) });
  expect(report.moves['7']).toMatchObject({
    forced: true,
    label: 'best',
    loss: 0,
  });
  expect(report.accuracy.white).toBeNull();
  expect(report.phases).toEqual([]);
});
it('rejects malformed loss samples', () => {
  for (const invalid of [NaN, Infinity, -1, 101])
    expect(gameRating(tags, { w: [...low, invalid], b: high })).toBeUndefined();
});

it('weighs a large swing more heavily than quiet moves and bounds extreme losses', () => {
  const nodes = fixture('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6');
  const report = reviewGame(nodes, {
    0: score(0),
    1: score(0),
    2: score(0),
    3: score(0),
    4: score(0),
    5: score(-500),
    6: score(-500),
  });
  expect(report.accuracy.black).toBe(100);
  expect(report.accuracy.white).toBeLessThan(report.phases[0].white.accuracy!);
  expect(report.accuracy.white).toBeGreaterThan(0);
  const extreme = reviewGame(nodes.slice(0, 2), {
    0: score(10000),
    1: score(-10000),
  });
  expect(extreme.accuracy).toEqual({ white: 0, black: null });
});
