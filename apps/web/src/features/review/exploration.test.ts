import { it, expect, afterEach } from 'vitest';
import { mainline, parseGame } from '@openchess/core';
import { historyTo, exploreMove, startExploration } from './exploration';
import { seekLine } from './linePlayback';
import { decodeShare, encodeShare } from '@/shared/data/share';
import {
  isOnlineGameActive,
  resetOnlineGameLockForTests,
  setOnlineGameLock,
} from '@/features/play-online/lichess/onlineGameLock';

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

afterEach(() => {
  resetOnlineGameLockForTests();
});

it('toggles practice turn parity when branching from a move and exposes onlineGameLock state cleanly', () => {
  const original = parseGame(pgn);
  const practiceLine = {
    ...startExploration(original, original.nodes[original.rootId].id),
    practice: 'player' as const,
  };
  const afterPlayer = exploreMove(practiceLine, 'e2e4');
  expect(afterPlayer.practice).toBe('engine');
  const afterEngine = exploreMove(afterPlayer, 'c7c5');
  expect(afterEngine.practice).toBe('player');
  expect(
    historyTo(afterEngine.tree, afterEngine.ids[afterEngine.cursor]),
  ).toEqual(['e2e4', 'c7c5']);

  expect(isOnlineGameActive()).toBe(false);
  setOnlineGameLock('play-online', true);
  expect(isOnlineGameActive()).toBe(true);
});
