import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { replayLine } from '../src/coaching';
import { intermediateCheck, kingDecoy, matePattern } from '../src/combinations';

it('requires every off-rank exit to be blocked by a friendly piece', () => {
  expect(matePattern(new Chess('4R1k1/5ppp/8/8/8/8/8/7K b - - 0 1'))).toContain(
    'Back-rank',
  );
  expect(
    matePattern(new Chess('4R1k1/5pp1/8/8/8/8/8/7K b - - 0 1')),
  ).toBeUndefined();
});
it('recognizes a smothered mate and a flight square', () => {
  expect(matePattern(new Chess('6rk/5Npp/8/8/8/8/8/7K b - - 0 1'))).toContain(
    'Smothered',
  );
  expect(
    matePattern(new Chess('7k/5Npp/8/8/8/8/8/7K b - - 0 1')),
  ).toBeUndefined();
});
it('verifies a delayed recapture against the preceding move', () => {
  const fen = '4r1k1/8/8/8/4P3/8/8/1B2R2K b - - 0 1';
  const board = new Chess(fen);
  board.move('e8e4');
  const line = replayLine(board.fen(), ['b1a2', 'g8h8', 'e1e4'], 'w')!;
  expect(intermediateCheck(line, fen, 'e8e4')).toContain('intermediate check');
  expect(intermediateCheck(line, fen, 'e8e3')).toBeUndefined();
});
it('requires a mating continuation to describe a king decoy', () => {
  const root = '6k1/5pp1/2B5/8/1Q6/8/8/4R1K1 w - - 0 1';
  const pv = ['b4f8', 'g8f8', 'e1e8'];
  expect(kingDecoy(replayLine(root, pv, 'w')!)).toContain('decoy');
  expect(kingDecoy(replayLine(root, pv.slice(0, 2), 'w')!)).toBeUndefined();
});
