import { expect, it } from 'vitest';
import { mainline, parseGame } from '@openchess/core';
import { prepareLine, seekLine } from './linePlayback';
import { demoTree, demoEvaluations } from '@/shared/lib/demo';

const nodes = mainline(demoTree);
const played = { source: 'checkmate', moves: ['g8f6', 'h5f7'] } as const;

it('keeps branch selection independent of mainline, reuses existing variations and supports reduced motion', () => {
  const before = structuredClone(demoTree);
  const alternative = prepareLine(
    demoTree,
    nodes,
    nodes[6].id,
    'alternative',
    { source: 'engine', moves: ['g7g6', 'h5g4', 'g8f6'] },
    true,
    demoEvaluations()[nodes[5].id],
  )!;
  expect(alternative.playing).toBe(false);
  expect(alternative.ids[0]).toBe(nodes[5].id);
  expect(alternative.ids[1]).toBe(nodes[5].children[1]);
  expect(alternative.tree.nodes[alternative.ids[2]].san).toBe('Qg4');
  expect(alternative.best?.score).toContain('-0.32');
  expect(demoTree).toEqual(before);
  expect(
    prepareLine(demoTree, nodes, nodes[6].id, 'played', played, false)?.playing,
  ).toBe(false);
});

it('pauses on manual navigation and never advances past the end', () => {
  const start = prepareLine(
    demoTree,
    nodes,
    nodes[6].id,
    'played',
    played,
    true,
  )!;
  expect(start.playing).toBe(true);
  expect(seekLine(start, 0)).toMatchObject({ cursor: 0, playing: false });
  expect(seekLine(start, 99, true)).toMatchObject({
    cursor: 2,
    playing: false,
  });
  expect(seekLine(start, -1)).toMatchObject({ cursor: 0, playing: false });
  expect(start.cursor).toBe(1);
});

it('rejects a wrong played root and illegal suffix without retaining a partial line', () => {
  for (const moves of [['g7g6'], ['g8f6', 'a1a8']])
    expect(
      prepareLine(
        demoTree,
        nodes,
        nodes[6].id,
        'played',
        { source: 'engine', moves },
        true,
      ),
    ).toBeUndefined();
  const tree = parseGame('1. e4 *');
  expect(
    prepareLine(tree, mainline(tree), tree.rootId, 'played', played, true),
  ).toBeUndefined();
});
