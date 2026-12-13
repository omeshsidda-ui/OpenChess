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

function replay(fen: string, pv: string[]) {
  const board = new Chess(fen);
  for (const move of pv) {
    expect(board.isGameOver()).toBe(false);
    expect(board.move(move).lan).toBe(move);
  }
  return board;
}

const controls = [
  ['5r1k/6pp/7N/3Q4/8/8/8/6K1 w - - 2 2', 'd5g8', 'f8g8'],
  ['5r1k/6pp/8/3Q4/8/8/8/6K1 w - - 2 2', 'd5g8', 'h8g8'],
  [
    'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5',
    'f3e5',
    'd6e5',
  ],
  [
    'r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 4 5',
    'f3e5',
    'c6e5',
  ],
  ['6k1/8/8/8/8/8/N2r2PP/7K b - - 0 1', 'd2d1', undefined],
] as const;

it.each(controls)(
  'checks the defense from %s',
  (fen, compareMove, reply) => {
    const result = run({ fen, compareMove, depth: 3, budgetMs: 20000 });
    expect(result.depth).toBe(3);
    expect(result.candidates?.backend).toBe('wasm');
    expect(result.comparison?.pv[1]).toBe(reply);
    const { best, played, runnerUp } = result.candidates!;
    expect(played).toEqual(result.comparison);
    expect(runnerUp!.pv[0]).not.toBe(best.pv[0]);
    for (const line of [best, played, runnerUp!]) {
      expect(line.depth).toBe(result.depth);
      const board = replay(fen, line.pv);
      if (line.mate !== null) expect(board.isCheckmate()).toBe(true);
    }
  },
  30000,
);

it('keeps tied mates distinct and scores a played stalemate at the horizon', () => {
  const fen = '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1';
  const { best, runnerUp, played } = run({
    fen,
    compareMove: 'f7e6',
    depth: 1,
  }).candidates!;
  expect(played).toMatchObject({ cp: 0, mate: null, pv: ['f7e6'] });
  expect(best.pv[0]).not.toBe(runnerUp!.pv[0]);
  for (const line of [best, runnerUp!]) {
    expect(line.mate).toBe(1);
    expect(replay(fen, line.pv).isCheckmate()).toBe(true);
  }
});

it('preserves a single evasion without inferring a second move', () => {
  const board = new Chess();
  board.loadPgn('1. e4 e5 2. f3 Nc6 3. g4 Qh4+');
  const fen = board.fen();
  const result = run({ fen, compareMove: 'e1e2', depth: 2 });
  expect(result.candidates?.legalMoves).toBe(1);
  expect(result.candidates?.runnerUp).toBeUndefined();
  expect(result.comparison?.pv).toEqual(result.pv);
  expect(
    run({ fen, compareMove: 'e1e3', depth: 2 }).candidates,
  ).toBeUndefined();
});

it('uses matching history for the third occurrence and unwinds sibling counts', () => {
  const startFen = '6k1/5p1p/5bp1/8/8/r7/5PPP/3R2K1 w - - 0 1';
  const cycle = ['d1e1', 'a3b3', 'e1d1', 'b3a3'];
  const moves = [...cycle, ...cycle.slice(0, 3)];
  const board = replay(startFen, moves);
  const request = {
    fen: board.fen(),
    startFen,
    moves,
    depth: 2,
    compareMove: 'b3a3',
  };
  expect(run(request).comparison).toMatchObject({ cp: 0, pv: ['b3a3'] });
  expect(run({ ...request, moves: cycle }).comparison!.cp).toBeLessThan(0);
  board.move('b3a3');
  const draw = run({
    ...request,
    fen: board.fen(),
    moves: [...cycle, ...cycle],
    compareMove: 'd1e1',
  });
  expect(draw).toEqual({ depth: 0, cp: 0, mate: null, pv: [] });
});

it('agrees with full-window searches of every root branch for either side', () => {
  for (const fen of [
    '8/8/6P1/7k/4K3/8/8/8 b - - 0 1',
    '8/8/6P1/7k/4K3/8/8/8 w - - 0 1',
  ]) {
    const board = new Chess(fen);
    const results = board
      .moves({ verbose: true })
      .map(
        (move) =>
          run({ fen, compareMove: move.lan, depth: 3, budgetMs: 5000 })
            .candidates!,
      );
    const direction = board.turn() === 'w' ? 1 : -1;
    const scores = results
      .map((r) => r.played.cp!)
      .sort((a, b) => direction * (b - a));
    for (const { best, runnerUp, played } of results) {
      expect([best.cp, runnerUp!.cp]).toEqual(scores.slice(0, 2));
      for (const line of [best, runnerUp!]) {
        if (line.pv[0] === played.pv[0]) expect(line).toEqual(played);
      }
    }
  }
});

it('publishes only a complete iteration when interrupted', () => {
  const request = {
    fen: new Chess().fen(),
    compareMove: 'a2a3',
    budgetMs: 100,
  };
  const now = vi.spyOn(performance, 'now').mockReturnValue(0);
  try {
    const first = run({ ...request, depth: 1 });
    const calls = now.mock.calls.length;
    let tick = 0;
    now.mockImplementation(() => (++tick > calls + 2 ? 101 : 0));
    expect(run({ ...request, depth: 5 })).toEqual(first);
    now.mockReturnValueOnce(0).mockReturnValue(101);
    const empty = run(request);
    expect(empty.depth).toBe(0);
    expect(empty.candidates).toBeUndefined();
    expect(empty.comparison).toBeUndefined();
  } finally {
    now.mockRestore();
  }
});

it('checks the minimax reply of each retained line against a new child search', () => {
  const fen = new Chess().fen();
  const { best, runnerUp, played } = run({
    fen,
    depth: 3,
    compareMove: 'a2a3',
    budgetMs: 10000,
  }).candidates!;
  for (const line of [best, runnerUp!, played]) {
    const child = replay(fen, line.pv.slice(0, 1));
    const response = run({
      fen: child.fen(),
      depth: 2,
      compareMove: line.pv[1],
      budgetMs: 5000,
    });
    expect(response.cp).toBe(line.cp);
    expect(response.comparison!.cp).toBe(response.cp);
  }
});

it('audits accepting the queen separately from declining it', () => {
  const [fen, compareMove] = controls[2];
  const data = run({ fen, compareMove, depth: 4, budgetMs: 10000 }).candidates!;
  const after = new Chess(fen);
  after.move(compareMove);
  expect(data.previous?.best.depth).toBe(3);
  expect(data.defenses?.count).toBe(after.moves().length);
  const lines = data.defenses!.lines;
  expect(lines.find((l) => l.pv[1] === 'g4d1')?.mate).toBe(3);
  expect(lines.some((l) => l.pv[1] === 'd6e5')).toBe(true);
  for (const line of lines) replay(fen, line.pv);
});

it('grades queen offers only with stable compensation and no easy alternative', async () => {
  const { reviewGame } = await import('../../review-engine/src');
  const labels = [];
  for (const fen of [
    '5r1k/6pp/7N/3Q4/8/q7/8/6K1 w - - 2 2',
    controls[0][0],
    controls[2][0],
    controls[3][0],
  ]) {
    const uci = fen.startsWith('5') ? 'd5g8' : 'f3e5';
    const root = run({ fen, compareMove: uci, depth: 4, budgetMs: 5000 });
    const move = new Chess(fen).move(uci);
    const report = reviewGame(
      [
        { id: 'root', fen, san: null, uci: null },
        { id: 'next', fen: move.after, uci, san: move.san },
      ],
      { root, next: run({ fen: move.after, depth: 3 }) },
      undefined,
      {},
    );
    labels.push(report.moves.next.label);
  }
  expect(labels).toEqual(['brilliant', 'best', 'brilliant', 'blunder']);
});

it.each([
  [
    '1r2k1r1/pbppnp1p/1b3P2/8/Q7/B1PB1q2/P4PPP/3R2K1 w - - 0 21',
    'a4d7',
    null,
    'brilliant',
  ],
  [
    'r1bk2nr/p2p1pNp/n2B4/1p1NP2P/6P1/3P1Q2/P1P1K3/q5b1 w - - 1 22',
    'f3f6',
    'f3f7',
    'best',
  ],
])(
  'separates a unique queen sacrifice from another forced mate at %s',
  async (fen, uci, other, label) => {
    const { reviewGame } = await import('../../review-engine/src');
    const root = run({
      fen,
      compareMove: uci,
      depth: other ? 4 : 2,
      budgetMs: 10000,
    });
    expect(root.candidates?.alternativeMate).toBe(other);
    const move = new Chess(fen).move(uci);
    const report = reviewGame(
      [
        { id: 'root', fen, san: null, uci: null },
        { id: 'next', fen: move.after, uci, san: move.san },
      ],
      { root, next: run({ fen: move.after, depth: 2 }) },
      undefined,
      {},
    );
    expect(report.moves.next.label).toBe(label);
  },
);

it('scores both retry roots through the same completed iterations', () => {
  const fen = new Chess().fen();
  const candidates = run({
    fen,
    depth: 3,
    budgetMs: 3000,
    compareMove: 'a2a3',
    recommendation: 'h2h3',
  }).candidates!;
  for (const [depth, pair] of [
    [3, candidates],
    [2, candidates.previous!],
  ] as const) {
    expect(pair.played.depth).toBe(depth);
    expect(pair.reference?.depth).toBe(depth);
    expect(pair.played.pv[0]).toBe('a2a3');
    expect(pair.reference?.pv[0]).toBe('h2h3');
    const independent = run({
      fen,
      depth,
      budgetMs: 3000,
      compareMove: 'h2h3',
    });
    expect(pair.reference?.cp).toBe(independent.comparison?.cp);
  }
});
