import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import cases from '../../../docs/game-review/parity/fixtures/lichess-puzzles.json';
import { replayLine } from '../src/coaching';

it('covers six themes with two puzzles for each side per theme', () => {
  const counts = new Map<string, number>();
  for (const { theme, fen } of cases) {
    const key = theme + new Chess(fen).turn();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  expect(counts.size).toBe(12);
  expect([...counts.values()]).toEqual(Array(12).fill(2));
  expect(new Set(cases.map((p) => p.id)).size).toBe(24);
});

it.each(cases)(
  'replays Lichess $id after the setup move ($theme)',
  ({ fen, moves, theme }) => {
    const board = new Chess(fen);
    const [setup, ...solution] = moves;
    expect(board.move(setup).lan).toBe(setup);
    const line = replayLine(board.fen(), solution, board.turn());
    expect(line?.events.map((event) => event.uci)).toEqual(solution);
    if (theme === 'mateIn1') expect(line?.events[0].checkmate).toBe(true);
  },
);
