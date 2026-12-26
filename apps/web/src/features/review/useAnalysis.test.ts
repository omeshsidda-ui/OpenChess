import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { mainline, parseGame } from '@openchess/core';
import type { PositionEval } from '@openchess/engine-uci';
import {
  resetOnlineGameLockForTests,
  setOnlineGameLock,
} from '@/features/play-online/lichess/onlineGameLock';
import {
  createAnalysisController,
  mergeEvaluation,
  useAnalysis,
} from './useAnalysis';

afterEach(() => {
  resetOnlineGameLockForTests();
});

const best = { cp: 30, mate: null, depth: 3, pv: ['b1c3', 'b8c6', 'g1f3'] };
const played = { cp: 0, mate: null, depth: 3, pv: ['a2a3', 'b8c6', 'g1f3'] };
const result: PositionEval = {
  ...best,
  comparison: played,
  candidates: {
    source: 'openchess-local',
    budgetMs: 280,
    legalMoves: 20,
    best,
    played,
    runnerUp: { ...best, pv: ['g1f3', 'b8c6', 'b1c3'] },
  },
};

it('keeps a local ranking separate from imported scores and deeper sweep lines', () => {
  const previous = { cp: null, mate: -4, depth: 6, pv: ['e2e4'] };
  for (const local of [true, false]) {
    expect(mergeEvaluation(previous, result, local)).toEqual({
      ...previous,
      candidates: result.candidates,
    });
  }
  const imported = { ...previous, depth: 0, pv: [] };
  expect(mergeEvaluation(imported, result, false)).toEqual({
    ...imported,
    pv: best.pv,
    candidates: result.candidates,
  });
  expect(
    mergeEvaluation({ ...imported, pv: ['e2e4'] }, result, false).pv,
  ).toEqual(['e2e4']);
});

it('replaces a sweep atomically and retains an older report on timeout', () => {
  const sweep = { ...best, depth: 2 };
  expect(mergeEvaluation(sweep, result, true)).toBe(result);
  expect(mergeEvaluation(sweep, { ...best, depth: 0, pv: [] }, false)).toBe(
    sweep,
  );
  expect(mergeEvaluation(result, { ...best, depth: 0, pv: [] }, true)).toBe(
    result,
  );
});

it('locks Stockfish analysis whenever an online Lichess game is active', () => {
  function Probe() {
    const analysis = useAnalysis({});
    return createElement('span', null, analysis.locked ? 'locked' : 'unlocked');
  }

  expect(renderToStaticMarkup(createElement(Probe))).toBe(
    '<span>unlocked</span>',
  );
  setOnlineGameLock('test-game', true);
  expect(renderToStaticMarkup(createElement(Probe))).toBe(
    '<span>locked</span>',
  );
  setOnlineGameLock('test-game', false);
  expect(renderToStaticMarkup(createElement(Probe))).toBe(
    '<span>unlocked</span>',
  );
});

it('aborts sweeping analysis immediately on onlineGameLock and blocks start/restore while locked', async () => {
  const nodes = mainline(parseGame('1. e4 e5 2. Nf3 Nc6 *'));
  let evaluateSignal: AbortSignal | undefined;
  let resolveEval!: (value: PositionEval) => void;
  const dispose = vi.fn();
  const evaluate = vi.fn((_fen: string, opts?: { signal?: AbortSignal }) => {
    evaluateSignal = opts?.signal;
    return new Promise<PositionEval>((res) => {
      resolveEval = res;
    });
  });

  const controller = createAnalysisController(
    {},
    {
      createEngine: () => ({ evaluate, dispose }),
      fetchCloudEvaluation: async () => null,
    },
  );
  const unmount = controller.mount();

  const onComplete = vi.fn();
  const runPromise = controller.start(
    nodes,
    new Set(),
    nodes[1].id,
    onComplete,
  );
  expect(controller.getState().status).toBe('sweeping');
  expect(evaluate).toHaveBeenCalledTimes(1);
  expect(evaluateSignal?.aborted).toBe(false);

  // Engaging online game lock aborts the in-flight engine search and resets status to idle
  setOnlineGameLock('live-game', true);
  expect(evaluateSignal?.aborted).toBe(true);
  expect(controller.getState().locked).toBe(true);
  expect(controller.getState().status).toBe('idle');

  resolveEval(best);
  await runPromise;
  expect(onComplete).not.toHaveBeenCalled();
  expect(dispose).toHaveBeenCalled();

  // start() and restore() are blocked while locked
  await controller.start(nodes, new Set(), nodes[1].id, onComplete);
  expect(evaluate).toHaveBeenCalledTimes(1);
  controller.restore({ [nodes[1].id]: best });
  expect(controller.getState().evaluations).toEqual({});
  expect(controller.getState().status).toBe('idle');

  // Releasing lock allows restore() and reset()
  setOnlineGameLock('live-game', false);
  expect(controller.getState().locked).toBe(false);
  controller.restore({ [nodes[1].id]: best });
  expect(controller.getState().status).toBe('complete');
  expect(controller.getState().evaluations[nodes[1].id]).toEqual(best);
  controller.reset();
  expect(controller.getState().status).toBe('idle');
  expect(controller.getState().evaluations).toEqual({});

  unmount();
  controller.dispose();
});
