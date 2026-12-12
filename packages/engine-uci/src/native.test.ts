import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { createSearch } from './native';

it('matches legal move counts across castling, pins, en passant and promotions', () => {
  const kernel = createSearch(() => false);
  for (const [fen, depth] of [
    [new Chess().fen(), 4],
    ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3],
    ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4],
    ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3],
    ['8/8/8/3Pp3/4k3/8/8/4K3 w - e6 0 2', 3],
  ] as const) {
    const board = new Chess(fen);
    kernel.prepare(board.fen(), []);
    expect(kernel.perft(depth), fen).toBe(board.perft(depth));
  }
});

it('unwinds repeated timeouts and can immediately reuse the instance', () => {
  let expire = true;
  const kernel = createSearch(() => expire);
  const fen = new Chess().fen();
  for (let i = 0; i < 80; i++) {
    kernel.prepare(fen, []);
    expect(kernel.search('e2e4', 6, Infinity)).toBeUndefined();
  }
  expire = false;
  kernel.prepare(fen, []);
  const reply = kernel.search('e2e4', 2, Infinity)!;
  expect(reply.pv.length).toBeGreaterThanOrEqual(2);
  const board = new Chess();
  for (const move of ['e2e4', ...reply.pv])
    expect(board.move(move).lan).toBe(move);
});

it('preserves all promotion choices and distinguishes mate, insufficient material', () => {
  const kernel = createSearch(() => false);
  const fen = '7k/P7/6K1/8/8/8/8/8 w - - 0 1';
  kernel.prepare(fen, []);
  for (const piece of ['n', 'b', 'q', 'r']) {
    const move = 'a7a8' + piece;
    const board = new Chess(fen);
    board.move(move);
    const result = kernel.search(move, 1, Infinity)!;
    expect(board.isGameOver()).toBe(true);
    expect(result.score).toBe(board.isCheckmate() ? -99999 : 0);
    expect(result.pv).toEqual([]);
  }
});

it('agrees on pinned and available en passant after a double push', () => {
  for (const rook of [true, false]) {
    const board = new Chess(
      (rook ? 'k3r3' : 'k7') + '/3p4/8/4P3/8/8/8/4K3 b - - 0 1',
    );
    const kernel = createSearch(() => false);
    kernel.prepare(board.fen(), []);
    expect(kernel.perft(3)).toBe(board.perft(3));
    board.move('d5');
    expect(board.fen().split(' ')[3]).toBe(rook ? '-' : 'd6');
    kernel.prepare(board.fen(), []);
    expect(kernel.perft(2)).toBe(board.perft(2));
  }
});

it('gives checkmate precedence over the fifty-move draw', () => {
  const kernel = createSearch(() => false);
  kernel.prepare('7k/5Q2/6K1/8/8/8/8/8 w - - 99 1', []);
  expect(kernel.search('f7g7', 2, Infinity)).toEqual({ score: -99999, pv: [] });
  expect(kernel.search('f7f6', 2, Infinity)).toEqual({ score: 0, pv: [] });
});

it('finds a second mating attack beginning with a quiet queen move', () => {
  const kernel = createSearch(() => false);
  kernel.prepare(
    'r1bk2nr/p2p1pNp/n2B4/1p1NP2P/6P1/3P1Q2/P1P1K3/q5b1 w - - 1 22',
    [],
  );
  expect(kernel.otherMate('f3f6')).toBe('f3f7');
  kernel.prepare(
    '1r2k1r1/pbppnp1p/1b3P2/8/Q7/B1PB1q2/P4PPP/3R2K1 w - - 0 21',
    [],
  );
  expect(kernel.otherMate('a4d7')).toBeNull();
  kernel.prepare(new Chess().fen(), []);
  expect(kernel.otherMate('e2e4')).toBeNull();
});
