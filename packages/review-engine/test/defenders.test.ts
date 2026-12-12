import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { replayLine } from '../src/coaching';
import { defenderIdea, trappedIdea } from '../src/defenders';

function line(fen: string, ...moves: string[]) {
  const result = replayLine(fen, moves, new Chess(fen).turn());
  expect(result?.events.length).toBe(moves.length);
  return result!;
}

it('removes the only legal defender, but abstains if another rook can recapture', () => {
  const fen = '4rk2/8/8/1B2n3/8/8/8/4R2K w - - 0 1';
  const moves = ['b5e8', 'f8e8', 'e1e5'];
  expect(defenderIdea(line(fen, ...moves))).toContain(
    'removes the defending rook',
  );
  expect(
    defenderIdea(line(fen.replace('1B2n3', '1B2n1r1'), ...moves)),
  ).toBeUndefined();
});

it('distinguishes overload, deflection and a defender that remains on the file', () => {
  const fen = 'n3r3/7k/8/4n3/8/8/8/R3R2K w - - 0 1';
  const moves = ['a1a8', 'e8a8', 'e1e5'];
  expect(defenderIdea(line(fen, ...moves))).toContain('overloaded');
  expect(defenderIdea(line(fen.replace('n3r3', '4r3'), ...moves))).toContain(
    'draws the rook away',
  );
  expect(defenderIdea(line(fen, 'a1a8', 'e8e7', 'e1e5'))).toBeUndefined();
});

it('checks that the intervening piece cuts the actual defensive ray', () => {
  const fen = '4r3/7k/8/4n3/2B5/8/8/4R2K w - - 0 1';
  expect(defenderIdea(line(fen, 'c4e6', 'h7h6', 'e1e5'))).toContain(
    'blocks the rook',
  );
  expect(defenderIdea(line(fen, 'c4d5', 'h7h6', 'e1e5'))).toBeUndefined();
});

it('excludes a defender pinned to the king', () => {
  const fen = 'R3r2k/8/8/1B2n3/8/8/8/4R2K w - - 0 1';
  expect(defenderIdea(line(fen, 'b5e8', 'h8g7', 'e1e5'))).toBeUndefined();
});

it('checks every legal escape before describing a trapped knight', () => {
  const position = 'n5k1/2p4p/1p6/8/8/8/8/5B1K w - - 0 1';
  const attack = ['f1g2', 'h7h6', 'g2a8'];
  expect(trappedIdea(line(position, ...attack))).toContain('no safe square');
  expect(
    trappedIdea(line(position.replace('1p6', '8'), ...attack)),
  ).toBeUndefined();
});
