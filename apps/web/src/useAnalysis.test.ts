import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it } from 'vitest';
import type { PositionEval } from '@openchess/engine-uci';
import {
  resetOnlineGameLockForTests,
  setOnlineGameLock,
} from './lichess/onlineGameLock';
import { mergeEvaluation, useAnalysis } from './useAnalysis';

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

  expect(renderToStaticMarkup(createElement(Probe))).toBe('<span>unlocked</span>');
  setOnlineGameLock('test-game', true);
  expect(renderToStaticMarkup(createElement(Probe))).toBe('<span>locked</span>');
  setOnlineGameLock('test-game', false);
  expect(renderToStaticMarkup(createElement(Probe))).toBe('<span>unlocked</span>');
});
