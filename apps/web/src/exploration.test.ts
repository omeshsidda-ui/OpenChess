import { it, expect } from 'vitest';
import { mainline, parseGame } from '@openchess/core';
import { historyTo, exploreMove, startExploration } from './exploration';
import { seekLine } from './linePlayback';
import { decodeShare, encodeShare } from './data/share';

const pgn = '1. e4 e5 2. Nf3 *';
it('branches privately even after stepping back onto an existing game move', () => {
  const original = parseGame(pgn);
  const parent = mainline(original)[1];
  const start = startExploration(original, parent.id);
  const a = exploreMove(exploreMove(start, 'e7e5'), 'd2d4');
  const b = exploreMove(seekLine(a, 0), 'c7c5');
  expect(historyTo(a.tree, a.ids[a.cursor])).toEqual(['e2e4', 'e7e5', 'd2d4']);
  expect(historyTo(b.tree, b.ids[b.cursor])).toEqual(['e2e4', 'c7c5']);
  expect(b.ids).toHaveLength(2);
  expect(original).toEqual(parseGame(pgn));
  expect(() => exploreMove(start, 'd2d4')).toThrow();
});

it('shares only the chosen moves and orientation with the original PGN and ply', async () => {
  const line = { moves: ['c7c5', 'g1f3'], flipped: true };
  expect(await decodeShare(await encodeShare(pgn, 1, line))).toEqual({
    pgn,
    ply: 1,
    line,
  });
  await expect(
    encodeShare(pgn, 1, { ...line, moves: ['bogus'] }),
  ).rejects.toThrow();
  await expect(
    encodeShare(pgn, 1, { ...line, moves: Array(101).fill('a2a3') }),
  ).rejects.toThrow();
});
