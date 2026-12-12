import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { teachingMarks } from '../src';

it('marks only the legal reply from the current position and its real targets', () => {
  const board = new Chess();
  for (const san of ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6']) board.move(san);
  const fen = board.fen();
  expect(teachingMarks(fen, { opponent: true, next: 'h5f7' })).toMatchObject([
    { role: 'plan', square: 'h5', arrow: 'h5f7' },
    { role: 'danger', square: 'f7' },
    { role: 'danger', square: 'e8' },
  ]);
  expect(teachingMarks(fen, { opponent: true, next: 'g7g6' })).toEqual([]);
  expect(teachingMarks(fen, { opponent: true, next: 'h5f7q' })).toEqual([]);
});

it('distinguishes a teaching target from a move in the line', () => {
  const board = new Chess();
  for (const san of ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5']) board.move(san);
  const last = { fen: board.fen(), move: 'g7g6', better: true };
  board.move('g6');
  expect(teachingMarks(board.fen(), { last })).toMatchObject([
    { role: 'idea', square: 'g6' },
    { role: 'concept', square: 'h5' },
  ]);
  expect(
    teachingMarks(board.fen(), { last: { ...last, move: 'g8f6' } }),
  ).toEqual([]);
  expect(teachingMarks(board.fen(), { next: 'h5g4' })).toMatchObject([
    { role: 'idea', arrow: 'h5g4' },
  ]);
});
it('identifies the captured pawn for en passant', () => {
  const board = new Chess();
  for (const san of ['e4', 'a6', 'e5', 'd5']) board.move(san);
  expect(
    teachingMarks(board.fen(), { next: 'e5d6', opponent: true }),
  ).toMatchObject([
    { role: 'plan', square: 'e5' },
    { role: 'danger', square: 'd5' },
  ]);
});
