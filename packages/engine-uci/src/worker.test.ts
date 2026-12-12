import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Chess } from 'chess.js';
import type { PositionEval } from './index';

let run: (request: Record<string, unknown>) => PositionEval;
beforeAll(async () => {
  const worker = {
    onmessage: null as
      null | ((event: { data: Record<string, unknown> }) => void),
    postMessage: vi.fn(),
  };
  vi.stubGlobal('self', worker);
  await import('./worker');
  run = (request) => {
    worker.postMessage.mockClear();
    worker.onmessage!({ data: request });
    const message = worker.postMessage.mock.calls[0][0] as {
      result?: PositionEval;
      error?: string;
    };
    if (!message.result) throw new Error(message.error);
    return message.result;
  };
});
describe('worker search', () => {
  it('finds mate and expresses it from White’s perspective', () => {
    const result = run({
      fen: '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1',
      budgetMs: 500,
    });
    expect(result.mate).toBe(1);
    const chess = new Chess('7k/5Q2/6K1/8/8/8/8/8 w - - 0 1');
    chess.move({
      from: result.pv[0].slice(0, 2),
      to: result.pv[0].slice(2, 4),
    });
    expect(chess.isCheckmate()).toBe(true);
  });
  it('returns a legal principal variation and a completed depth', () => {
    const chess = new Chess();
    const result = run({ fen: chess.fen(), depth: 2, budgetMs: 1000 });
    expect(result.depth).toBe(2);
    for (const move of result.pv)
      expect(
        chess.move({
          from: move.slice(0, 2),
          to: move.slice(2, 4),
          promotion: move.slice(4) || undefined,
        }),
      ).toBeTruthy();
  });
  it('scores a terminal draw as zero', () => {
    expect(run({ fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' }).cp).toBe(0);
  });
});

it('compares a played alternative at the same depth and retains White mate signs', () => {
  const chess = new Chess();
  chess.loadPgn('1. f3 e5 2. g4');
  const result = run({
    fen: chess.fen(),
    depth: 2,
    budgetMs: 5000,
    compareMove: 'b8c6',
  });
  expect(result.mate).toBe(-1);
  expect(result.pv[0]).toBe('d8h4');
  expect(result.comparison?.depth).toBe(result.depth);
  expect(result.comparison?.pv[0]).toBe('b8c6');
  expect(result.comparison?.mate).toBeNull();
  chess.move('Qh4#');
  expect(run({ fen: chess.fen() })).toMatchObject({
    mate: 0,
    cp: null,
    pv: [],
  });
});
