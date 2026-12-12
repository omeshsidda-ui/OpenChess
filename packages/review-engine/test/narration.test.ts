import { Chess } from 'chess.js';
import { it, expect } from 'vitest';
import { gameRecap, narrate, reviewGame, type ReviewNode } from '../src';

function game(san: string[], fen?: string) {
  const board = new Chess(fen);
  const nodes: ReviewNode[] = [
    { id: '0', uci: null, san: null, fen: board.fen() },
  ];
  for (const text of san) {
    const move = board.move(text);
    nodes.push({
      id: String(nodes.length),
      uci: move.lan,
      san: move.san,
      fen: board.fen(),
    });
  }
  return nodes;
}
const ev = (cp: number, ...pv: string[]) => ({ cp, mate: null, pv, depth: 4 });
const nodes = game(['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#']);
const book = new Set(['1', '2', '3', '4', '5']);
const scores = {
  '5': ev(0, 'g7g6', 'h5f3'),
  '6': { mate: 1, cp: null, pv: ['h5f7'], depth: 4 },
  '7': { mate: 0, cp: null, pv: [], depth: 0 },
};
const report = reviewGame(nodes, scores, book);

it('varies depth by audience while preserving every score, grade and replay', () => {
  const base = structuredClone(report);
  const coach = (elo: string) =>
    narrate(nodes, report, { BlackElo: elo }).moves['6'].coach;
  expect(coach('900')).toContain('queen moves from h5 to f3');
  expect(coach('1200')).toContain('what would you play for White');
  expect(coach('1800')).toContain('Study the line g6 Qf3');
  for (const elo of ['', '0', '?', '900?', '-1', 'Infinity', '9000'])
    expect(coach(elo)).toBe(report.moves['6'].coach);
  const viewed = narrate(
    nodes,
    report,
    { WhiteElo: '900', BlackElo: '1900' },
    { audience: 'White' },
  );
  expect(viewed.moves['6'].coach).toBe(coach('900'));
  expect(viewed.moves['6'].lines).toBe(report.moves['6'].lines);
  expect(viewed.moves['6'].loss).toBe(report.moves['6'].loss);
  expect(viewed.accuracy).toEqual(report.accuracy);
  expect(report).toEqual(base);
});
it('keeps opening context and departure separate from the played mate', () => {
  const opened = narrate(
    nodes,
    report,
    {},
    {
      opening: {
        last: '5',
        name: 'Sample opening',
        departure: '6',
        history: '2W, 1D, 0L.',
      },
    },
  );
  expect(opened.moves['1'].coach).toContain(
    'occupies the center and controls d5',
  );
  expect(opened.moves['5'].coach).toContain(
    'Last book move in Sample opening. 2W, 1D, 0L.',
  );
  expect(opened.moves['6'].coach).toContain('outside the opening book');
  expect(opened.moves['6'].coach).toContain('game continued with Qxf7#');
  expect(opened.moves['6'].label).toBe('blunder');
});
it('separates the recap from a lesson and ignores incomplete reviews', () => {
  const summary = gameRecap(nodes, report, { Result: '0-1' });
  expect(summary).toContain('Black’s biggest drop came with 3...Nf6');
  expect(summary).toContain('4.Qxf7# ended the game in checkmate');
  expect(gameRecap(nodes, reviewGame(nodes, {}), {})).toBeUndefined();
  expect(gameRecap([nodes[0]], reviewGame([], {}), {})).toBeUndefined();
  const early = nodes.slice(0, 3);
  expect(gameRecap(early, reviewGame(early, {}, book), {})).toBe(
    'Every move followed the opening book.',
  );
});
it('tracks clear reversals across neutral scores but never across missing data', () => {
  const short = game(['e4', 'e5', 'Nf3', 'Nc6']);
  const trace = {
    '0': ev(125),
    '1': ev(0),
    '2': ev(-140),
    '3': ev(-50),
    '4': ev(120),
  };
  const completed = reviewGame(short, trace);
  expect(gameRecap(short, completed, {}, trace)).toContain(
    'between sides 2 times',
  );
  expect(
    gameRecap(short, completed, {}, { ...trace, '1': undefined }),
  ).toContain('between sides once');
});
