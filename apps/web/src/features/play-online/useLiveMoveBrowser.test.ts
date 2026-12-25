import { describe, expect, it } from 'vitest';
import {
  LIVE_CURSOR,
  jumpMoveBrowser,
  reconcileMoveBrowserCursor,
  resolveDisplayedPosition,
  stepMoveBrowserBack,
  stepMoveBrowserForward,
} from './useLiveMoveBrowser';
import { START_FEN } from '@/shared/board/playGameShared';

describe('useLiveMoveBrowser pure helpers', () => {
  it('steps back from live, through ply 0, and forward back to live', () => {
    const back1 = stepMoveBrowserBack(LIVE_CURSOR, 4);
    expect(back1).toEqual({ pinnedPly: 3, hasUnseenLiveMove: false });

    const backTo0 = stepMoveBrowserBack(
      { pinnedPly: 1, hasUnseenLiveMove: false },
      4,
    );
    expect(backTo0).toEqual({ pinnedPly: 0, hasUnseenLiveMove: false });
    expect(stepMoveBrowserBack(backTo0, 4)).toEqual(backTo0);

    const fwdTo3 = stepMoveBrowserForward(
      { pinnedPly: 2, hasUnseenLiveMove: true },
      4,
    );
    expect(fwdTo3).toEqual({ pinnedPly: 3, hasUnseenLiveMove: true });

    const fwdToLive = stepMoveBrowserForward(fwdTo3, 4);
    expect(fwdToLive).toEqual(LIVE_CURSOR);
    expect(stepMoveBrowserForward(LIVE_CURSOR, 4)).toEqual(LIVE_CURSOR);
  });

  it('auto-jumps to live when a new move arrives while 1 ply behind', () => {
    const oneBehind = { pinnedPly: 3, hasUnseenLiveMove: false };
    expect(reconcileMoveBrowserCursor(oneBehind, 4, 5)).toEqual(LIVE_CURSOR);
  });

  it('stays pinned and flags unseen move when 2+ plies behind', () => {
    const deep = { pinnedPly: 2, hasUnseenLiveMove: false };
    expect(reconcileMoveBrowserCursor(deep, 5, 6)).toEqual({
      pinnedPly: 2,
      hasUnseenLiveMove: true,
    });
  });

  it('clamps cleanly back to live when moves shrink below pinnedPly', () => {
    expect(
      reconcileMoveBrowserCursor(
        { pinnedPly: 4, hasUnseenLiveMove: true },
        6,
        3,
      ),
    ).toEqual(LIVE_CURSOR);
  });

  it('jumps to clamped plies and returns live when targeting head', () => {
    expect(jumpMoveBrowser(-2, 4, LIVE_CURSOR)).toEqual({
      pinnedPly: 0,
      hasUnseenLiveMove: false,
    });
    expect(jumpMoveBrowser(2, 4, LIVE_CURSOR)).toEqual({
      pinnedPly: 2,
      hasUnseenLiveMove: false,
    });
    expect(jumpMoveBrowser(4, 4, { pinnedPly: 1, hasUnseenLiveMove: true })).toEqual(
      LIVE_CURSOR,
    );
  });

  it('resolves initialFen at ply 0 and accurate parentFen for later plies', () => {
    const moves = [
      { id: 'm-1', ply: 1, san: 'e4', uci: 'e2e4', fen: 'fen-1' },
      { id: 'm-2', ply: 2, san: 'd5', uci: 'd7d5', fen: 'fen-2' },
    ];
    expect(resolveDisplayedPosition(moves, START_FEN, 0)).toEqual({
      fen: START_FEN,
      move: undefined,
      parentFen: undefined,
    });
    expect(resolveDisplayedPosition(moves, START_FEN, 1)).toEqual({
      fen: 'fen-1',
      move: moves[0],
      parentFen: START_FEN,
    });
    expect(resolveDisplayedPosition(moves, START_FEN, 2)).toEqual({
      fen: 'fen-2',
      move: moves[1],
      parentFen: 'fen-1',
    });
  });
});
