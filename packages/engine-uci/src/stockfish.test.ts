import { afterEach, expect, it, vi } from 'vitest';
import { Chess } from 'chess.js';
import { parseInfo } from './stockfish';
import type { PositionEval } from './index';

const info = (depth: number, rank: number, score: string, pv: string) =>
  `info depth ${depth} seldepth 9 multipv ${rank} score ${score} nodes 41 pv ${pv}`;

it('converts Black scores to White, preserves promotions and ignores bounds', () => {
  expect(parseInfo(info(5, 1, 'cp 42', 'a2a1q'), -1)?.line).toEqual({
    cp: -42,
    mate: null,
    depth: 5,
    pv: ['a2a1q'],
  });
  expect(parseInfo(info(4, 2, 'mate -3', 'g8f6'), -1)?.line.mate).toBe(3);
  expect(parseInfo(info(4, 1, 'mate 1', 'd8h4'), -1)?.line.mate).toBe(-1);
  expect(parseInfo(info(4, 1, 'cp 0', 'e7e5'), -1)?.line.cp).toBe(0);
  expect(parseInfo(info(4, 1, 'cp 22 lowerbound', 'g8f6'), 1)).toBeUndefined();
  expect(parseInfo(info(4, 1, 'cp -9', '0000'), 1)).toBeUndefined();
});

async function setup(blocked = false) {
  vi.resetModules();
  const commands: string[] = [];
  const terminate = vi.fn();
  class Engine {
    onmessage!: (event: { data: string }) => void;
    onerror!: (error: ErrorEvent) => void;
    terminate = terminate;
    postMessage(text: string) {
      commands.push(text);
      const emit = (data: string) => this.onmessage({ data });
      if (blocked) return this.onerror({ preventDefault() {} } as ErrorEvent);
      if (text === 'uci') emit('uciok');
      if (text === 'isready') emit('readyok');
      if (!text.startsWith('go ')) return;
      const restrict = text.includes('searchmoves');
      for (const depth of [3, 4, 5]) {
        emit(info(depth, 1, 'cp 30', restrict ? 'a2a3' : 'e2e4'));
        if (!restrict || depth < 5)
          emit(info(depth, 2, 'cp 10', restrict ? 'h2h3' : 'd2d4'));
      }
      emit('bestmove ' + (restrict ? 'a2a3' : 'e2e4'));
    }
  }
  const worker = {
    location: { href: 'https://example.test/OpenChess/worker.js' },
    postMessage: vi.fn(),
    onmessage: null as null | ((event: unknown) => Promise<void>),
  };
  vi.stubGlobal('Worker', Engine);
  vi.stubGlobal('self', worker);
  await import('./worker');
  return {
    commands,
    terminate,
    async run(data: object) {
      await worker.onmessage!({
        data: { fen: new Chess().fen(), depth: 5, budgetMs: 100, ...data },
      });
      return worker.postMessage.mock.lastCall![0].result as PositionEval;
    },
  };
}

afterEach(() => vi.unstubAllGlobals());

it('pairs the deepest shared iteration and retains the prior retry evidence', async () => {
  const { commands, run } = await setup();
  const result = await run({ compareMove: 'a2a3', recommendation: 'h2h3' });
  expect(commands.filter((text) => text.startsWith('go '))).toEqual([
    'go depth 5 movetime 65',
    'go depth 5 movetime 35 searchmoves a2a3 h2h3',
  ]);
  expect(result.candidates).toMatchObject({
    backend: 'stockfish',
    best: { depth: 4, pv: ['e2e4'] },
    runnerUp: { depth: 4, pv: ['d2d4'] },
    played: { depth: 4, pv: ['a2a3'] },
    reference: { depth: 4, pv: ['h2h3'] },
    previous: { best: { depth: 3 }, reference: { depth: 3 } },
  });
  expect(result.comparison).toEqual(result.candidates?.played);
});

it('uses only matching histories and handles repetition and mate zero locally', async () => {
  const { commands, run } = await setup();
  const board = new Chess();
  const cycle = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
  for (const move of cycle) board.move(move);
  await run({ fen: board.fen(), moves: cycle });
  expect(commands).toContain(
    'position fen ' + new Chess().fen() + ' moves ' + cycle.join(' '),
  );
  for (const move of cycle) board.move(move);
  expect(
    await run({ fen: board.fen(), moves: [...cycle, ...cycle] }),
  ).toMatchObject({ cp: 0, depth: 0 });
  board.loadPgn('1. f3 e5 2. g4 Qh4#');
  expect(await run({ fen: board.fen() })).toMatchObject({
    mate: 0,
    cp: null,
    pv: [],
  });
  expect(commands.filter((text) => text.startsWith('go '))).toHaveLength(1);
  await run({ moves: ['e2e4'] });
  expect(commands.at(-2)).toBe('position fen ' + new Chess().fen());
  expect(commands.filter((text) => text === 'uci')).toHaveLength(1);
});

it('terminates a failed engine and falls back for the rest of the review', async () => {
  const { run, terminate, commands } = await setup(true);
  for (let i = 0; i < 2; i++) {
    const result = await run({ compareMove: 'e2e4', depth: 2, budgetMs: 1000 });
    expect(result.candidates?.backend).toBe('wasm');
    expect(result.comparison?.pv[0]).toBe('e2e4');
  }
  expect(terminate).toHaveBeenCalledOnce();
  expect(commands).toEqual(['uci']);
});

it('applies Skill Level and UCI_LimitStrength options and honors weakened bestmove', async () => {
  vi.resetModules();
  const commands: string[] = [];
  class LimitedEngine {
    onmessage!: (event: { data: string }) => void;
    onerror!: (error: ErrorEvent) => void;
    terminate = vi.fn();
    postMessage(text: string) {
      commands.push(text);
      const emit = (data: string) => this.onmessage({ data });
      if (text === 'uci') emit('uciok');
      if (text === 'isready') emit('readyok');
      if (!text.startsWith('go ')) return;
      emit(info(4, 1, 'cp 28', 'e2e4'));
      emit('bestmove b2b3');
    }
  }
  const worker = {
    location: { href: 'https://example.test/OpenChess/worker.js' },
    postMessage: vi.fn(),
    onmessage: null as null | ((event: unknown) => Promise<void>),
  };
  vi.stubGlobal('Worker', LimitedEngine);
  vi.stubGlobal('self', worker);
  await import('./worker');

  const run = async (data: object) => {
    await worker.onmessage!({
      data: { fen: new Chess().fen(), depth: 4, budgetMs: 100, ...data },
    });
    return worker.postMessage.mock.lastCall![0].result as PositionEval;
  };

  const weak = await run({ skillLevel: 0 });
  expect(commands).toContain('setoption name Skill Level value 0');
  expect(weak.pv[0]).toBe('b2b3');

  const elo = await run({ elo: 1600 });
  expect(commands).toContain('setoption name UCI_LimitStrength value true');
  expect(commands).toContain('setoption name UCI_Elo value 1600');
  expect(elo.pv[0]).toBe('b2b3');

  const full = await run({});
  expect(commands).toContain('setoption name UCI_LimitStrength value false');
  expect(commands).toContain('setoption name Skill Level value 20');
  expect(full.pv[0]).toBe('e2e4');
});

it('bounds full-strength analysis and stops the comparison at the last shared depth', async () => {
  const { commands, run } = await setup();
  const result = await run({ depth: 20, compareMove: 'a2a3' });
  expect(commands.filter((text) => text.startsWith('go '))).toEqual([
    'go depth 20 movetime 65 nodes 32500',
    'go depth 5 movetime 35 nodes 17500 searchmoves a2a3',
  ]);
  expect(result.comparison?.depth).toBe(result.depth);
});

it('returns fallback multipv 1 score without killing Stockfish when multipv 2 is omitted under tight budget', async () => {
  vi.resetModules();
  const terminate = vi.fn();
  class SinglePvEngine {
    onmessage!: (event: { data: string }) => void;
    onerror!: (error: ErrorEvent) => void;
    terminate = terminate;
    postMessage(text: string) {
      const emit = (data: string) => this.onmessage({ data });
      if (text === 'uci') emit('uciok');
      if (text === 'isready') emit('readyok');
      if (!text.startsWith('go ')) return;
      emit(info(4, 1, 'cp 35', 'e2e4 e7e5'));
      emit('bestmove e2e4');
    }
  }
  const worker = {
    location: { href: 'https://example.test/OpenChess/worker.js' },
    postMessage: vi.fn(),
    onmessage: null as null | ((event: unknown) => Promise<void>),
  };
  vi.stubGlobal('Worker', SinglePvEngine);
  vi.stubGlobal('self', worker);
  await import('./worker');
  await worker.onmessage!({
    data: {
      fen: new Chess().fen(),
      depth: 10,
      budgetMs: 100,
      compareMove: 'a2a3',
    },
  });
  const result = worker.postMessage.mock.lastCall![0].result as PositionEval;
  expect(result).toEqual({
    cp: 35,
    mate: null,
    pv: ['e2e4', 'e7e5'],
    depth: 4,
    backend: 'stockfish',
  });
  expect(result.comparison).toBeUndefined();
  expect(result.candidates).toBeUndefined();
  expect(terminate).not.toHaveBeenCalled();
});
