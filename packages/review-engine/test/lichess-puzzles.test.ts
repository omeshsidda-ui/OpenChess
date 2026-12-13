import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import cases from '../../../docs/game-review/parity/fixtures/lichess-puzzles.json';
import { moveIdea, replayLine } from '../src/coaching';
import { tacticalIdea } from '../src/tactics';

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

const motifs: Record<string, string> = {
  '002IE': 'pawn forks the queen on d6 and the knight on f6',
  '000Pw': 'knight forks the king on g1 and the queen on c3',
  '000rO': 'bishop forks the king on a5 and the rook on d8',
  '003wQ': 'queen pins the knight on d4 to the king on d2',
  '001xl': 'skewers the king and queen on f4',
  '001m3': 'skewers the king and queen on a1',
  '0039T': 'skewers the king and rook on h1',
};

it.each(cases)(
  'replays Lichess $id after the setup move ($theme)',
  ({ id, fen, moves, theme }) => {
    const board = new Chess(fen);
    const [setup, ...solution] = moves;
    expect(board.move(setup).lan).toBe(setup);
    const line = replayLine(board.fen(), solution, board.turn());
    expect(line?.events.map((event) => event.uci)).toEqual(solution);
    const idea = tacticalIdea(line!);
    const coach = idea ?? moveIdea(line!, 'Middlegame');
    expect(coach).toBeTruthy();
    expect(coach!.split(/[.!?] +/).length).toBeLessThanOrEqual(2);
    // These are first-move facts, not the publisher's theme for a whole
    // combination. For example, 0039T saves the game by skewering a rook.
    if (theme === 'mateIn1') {
      expect(idea).toContain('checkmate');
      expect(board.move(solution[0]).san).toMatch(/#$/);
    } else if (id in motifs) {
      expect(idea).toContain(motifs[id]);
      const [first, reply, take] = line!.events;
      if (idea!.includes('forks') || idea!.includes('skewers')) {
        expect(take.from).toBe(first.to);
        expect(take.captured).toBe(line!.firstBoard.get(take.to)?.type);
        expect(idea).toContain(reply.san);
        expect(idea).toContain(take.san);
      }
    } else {
      expect(idea).toBeUndefined();
      expect(coach).not.toMatch(
        /fork|skewer|pins|checkmate|trapped|overloaded/i,
      );
    }
    if (coach!.includes('forces')) {
      expect(line!.firstBoard.moves()).toEqual([line!.events[1].san]);
    }
    if (theme === 'mateIn1') expect(line?.events[0].checkmate).toBe(true);
  },
);
