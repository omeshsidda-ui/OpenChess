import { useCallback, useEffect, useRef, useState } from 'react';
import type { MoveLogEntry } from '@/shared/board/playGameShared';

export interface MoveBrowserCursor {
  pinnedPly: number | null;
  hasUnseenLiveMove: boolean;
}

export interface LiveMoveBrowser {
  /** 0..moves.length ply currently rendered on the board. */
  displayedPly: number;
  /** True when following the live head of the game. */
  isLive: boolean;
  /** True when new moves arrived while pinned 2+ plies behind. */
  hasUnseenLiveMove: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  goBack: () => void;
  goForward: () => void;
  jumpTo: (ply: number) => void;
  jumpToLive: () => void;
}

export const LIVE_CURSOR: MoveBrowserCursor = {
  pinnedPly: null,
  hasUnseenLiveMove: false,
};

/**
 * Reconcile a move-browser cursor after movesLength changes.
 * - If pinned at most 1 ply behind the previous head and a new move arrives,
 *   auto-follow back to live so players stay responsive on the clock.
 * - If pinned 2+ plies behind, keep the studied ply and flag hasUnseenLiveMove.
 * - If moves shrink below pinnedPly, clamp cleanly back to live.
 */
export function reconcileMoveBrowserCursor(
  cursor: MoveBrowserCursor,
  prevLength: number,
  nextLength: number,
): MoveBrowserCursor {
  if (cursor.pinnedPly === null) {
    return cursor.hasUnseenLiveMove ? LIVE_CURSOR : cursor;
  }
  if (cursor.pinnedPly >= nextLength) {
    return LIVE_CURSOR;
  }
  if (nextLength > prevLength) {
    const depthBefore = prevLength - cursor.pinnedPly;
    if (depthBefore <= 1) return LIVE_CURSOR;
    return cursor.hasUnseenLiveMove
      ? cursor
      : { pinnedPly: cursor.pinnedPly, hasUnseenLiveMove: true };
  }
  return cursor;
}

export function stepMoveBrowserBack(
  cursor: MoveBrowserCursor,
  totalMoves: number,
): MoveBrowserCursor {
  const current =
    cursor.pinnedPly === null ? totalMoves : Math.min(cursor.pinnedPly, totalMoves);
  if (current <= 0) return cursor;
  return {
    pinnedPly: current - 1,
    hasUnseenLiveMove: cursor.hasUnseenLiveMove,
  };
}

export function stepMoveBrowserForward(
  cursor: MoveBrowserCursor,
  totalMoves: number,
): MoveBrowserCursor {
  if (cursor.pinnedPly === null) return cursor;
  const next = cursor.pinnedPly + 1;
  if (next >= totalMoves) return LIVE_CURSOR;
  return {
    pinnedPly: next,
    hasUnseenLiveMove: cursor.hasUnseenLiveMove,
  };
}

export function jumpMoveBrowser(
  ply: number,
  totalMoves: number,
  cursor: MoveBrowserCursor,
): MoveBrowserCursor {
  const clamped = Math.max(0, Math.min(ply, totalMoves));
  if (clamped >= totalMoves) return LIVE_CURSOR;
  return {
    pinnedPly: clamped,
    hasUnseenLiveMove: cursor.hasUnseenLiveMove,
  };
}

export function resolveDisplayedPosition(
  moves: readonly MoveLogEntry[],
  initialFen: string,
  displayedPly: number,
): {
  fen: string;
  move: MoveLogEntry | undefined;
  parentFen: string | undefined;
} {
  if (displayedPly <= 0 || moves.length === 0) {
    return { fen: initialFen, move: undefined, parentFen: undefined };
  }
  const index = Math.min(displayedPly, moves.length) - 1;
  const move = moves[index];
  const parentFen = index > 0 ? moves[index - 1]?.fen : initialFen;
  return { fen: move.fen, move, parentFen };
}

export function useLiveMoveBrowser({
  movesLength,
  resetKey,
}: {
  movesLength: number;
  resetKey: string | number | null;
}): LiveMoveBrowser {
  const [cursor, setCursor] = useState<MoveBrowserCursor>(LIVE_CURSOR);
  const prevLengthRef = useRef(movesLength);
  const prevResetKeyRef = useRef(resetKey);

  useEffect(() => {
    if (prevResetKeyRef.current !== resetKey) {
      prevResetKeyRef.current = resetKey;
      prevLengthRef.current = movesLength;
      setCursor(LIVE_CURSOR);
      return;
    }
    const prevLength = prevLengthRef.current;
    prevLengthRef.current = movesLength;
    if (prevLength !== movesLength) {
      setCursor((current) =>
        reconcileMoveBrowserCursor(current, prevLength, movesLength),
      );
    }
  }, [movesLength, resetKey]);

  const displayedPly =
    cursor.pinnedPly === null
      ? movesLength
      : Math.max(0, Math.min(cursor.pinnedPly, movesLength));
  const isLive = cursor.pinnedPly === null || displayedPly >= movesLength;

  const goBack = useCallback(() => {
    setCursor((current) => stepMoveBrowserBack(current, movesLength));
  }, [movesLength]);

  const goForward = useCallback(() => {
    setCursor((current) => stepMoveBrowserForward(current, movesLength));
  }, [movesLength]);

  const jumpTo = useCallback(
    (ply: number) => {
      setCursor((current) => jumpMoveBrowser(ply, movesLength, current));
    },
    [movesLength],
  );

  const jumpToLive = useCallback(() => {
    setCursor(LIVE_CURSOR);
  }, []);

  return {
    displayedPly,
    isLive,
    hasUnseenLiveMove: !isLive && cursor.hasUnseenLiveMove,
    canGoBack: displayedPly > 0,
    canGoForward: !isLive,
    goBack,
    goForward,
    jumpTo,
    jumpToLive,
  };
}
