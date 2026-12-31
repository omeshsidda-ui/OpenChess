import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import { createClockTicker } from '@/shared/board/playGameShared';
import {
  resolveDisplayedPosition,
  useLiveMoveBrowser,
} from '@/shared/board/useLiveMoveBrowser';
import type { ImportedGame } from '@/shared/data';
import { fetchBroadcastRound, fetchGamePgnForReview } from './watchApi';
import { useWatchEval, type WatchEvalState } from './watchEval';
import {
  applyBroadcastPgnToLiveState,
  applyLiveGameInitEvent,
  applyStreamFenUpdate,
  applyTvFeaturedEvent,
  buildFallbackWatchPgn,
  buildImportedWatchGame,
  createBroadcastLiveState,
  matchBroadcastPgnToBoard,
  parseBroadcastPgnGame,
} from './watchGameModel';
import {
  abortActiveWatchStream,
  streamBroadcastRoundPgn,
  streamLiveGame,
  streamTvChannel,
  type WatchStreamHandle,
} from './watchStreams';
import type {
  WatchBroadcastBoard,
  WatchLiveGameState,
  WatchStreamStatus,
  WatchTarget,
} from './watchTypes';

export interface LiveWatchGameControl {
  game: WatchLiveGameState | null;
  roundBoards: WatchBroadcastBoard[];
  streamStatus: WatchStreamStatus;
  error: string | null;
  flipped: boolean;
  evalEnabled: boolean;
  evalState: WatchEvalState;
  clocksMs: { w: number; b: number } | undefined;
  displayFen: string;
  displayLastMove: string | undefined;
  viewingLive: boolean;
  browseIndex: number;
  canStepBack: boolean;
  canStepForward: boolean;
  reviewLoading: boolean;
  toggleFlip: () => void;
  toggleEval: () => void;
  selectBoard: (boardId: string) => void;
  stepBack: () => void;
  stepForward: () => void;
  jumpToPly: (index: number) => void;
  jumpToLive: () => void;
  reconnect: () => void;
  openInReview: () => Promise<void>;
}

export interface WatchSoundCursor {
  streamKey: string;
  movesLength: number;
}

/**
 * Plays a board move sound only when a live watch stream appends a new move on the
 * same game while the spectator is active and viewing live (never on initial hydration,
 * channel/board switch, or while scrubbed back in move history).
 */
export function shouldPlayLiveWatchMoveSound(
  prev: WatchSoundCursor | null,
  next: WatchSoundCursor | null,
  isActive: boolean,
  viewingLive: boolean,
): boolean {
  if (!isActive || !viewingLive || !prev || !next) return false;
  return (
    prev.streamKey === next.streamKey && next.movesLength > prev.movesLength
  );
}

/**
 * Unified live spectator controller for Broadcasts, Live TV, and Playing Now games:
 * - Enforces at most 1 open stream at a time
 * - Immediately aborts streams on tab switch (`isActive === false`), unmount, or `document.hidden`
 * - Drives 1 Hz clocks via `createClockTicker`, history scrubbing via `useLiveMoveBrowser`,
 *   anti-cheat-locked local Stockfish eval via `useWatchEval`, and 1-tap Review handoff.
 */
export function useLiveWatchGame({
  target,
  isActive,
  boardSounds,
  onReviewGame,
}: {
  target: WatchTarget | null;
  isActive: boolean;
  boardSounds?: BoardSoundsControl;
  onReviewGame: (pgn: string, entry: ImportedGame) => void;
}): LiveWatchGameControl {
  const [game, setGame] = useState<WatchLiveGameState | null>(null);
  const [roundBoards, setRoundBoards] = useState<WatchBroadcastBoard[]>([]);
  const [streamStatus, setStreamStatus] = useState<WatchStreamStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [evalEnabled, setEvalEnabled] = useState(false);
  const [tickClocks, setTickClocks] = useState<{ w: number; b: number }>();
  const [reconnectNonce, setReconnectNonce] = useState(0);
  const [reviewLoading, setReviewLoading] = useState(false);

  const selectedBoardIdRef = useRef<string | undefined>(target?.gameId);
  const roundBoardsRef = useRef<WatchBroadcastBoard[]>([]);
  const pgnByBoardIdRef = useRef<Map<string, string>>(new Map());
  const roundMetaRef = useRef<{
    tourId: string;
    tourName: string;
    roundId: string;
    roundName: string;
  } | null>(null);

  const targetSource = target?.source;
  const targetTourId = target?.tourId;
  const targetRoundId = target?.roundId;
  const targetGameId = target?.gameId;
  const targetChannel = target?.channel ?? 'best';

  useEffect(() => {
    selectedBoardIdRef.current = targetGameId;
  }, [targetGameId]);

  useEffect(() => {
    if (!isActive || !targetSource) {
      abortActiveWatchStream();
      return;
    }

    let handle: WatchStreamHandle | null = null;
    let cancelled = false;
    const initAbort = new AbortController();

    const startStream = () => {
      if (cancelled || (typeof document !== 'undefined' && document.hidden)) {
        return;
      }

      if (targetSource === 'tv') {
        handle = streamTvChannel(targetChannel, {
          onStatus: (status, msg) => {
            if (cancelled) return;
            setStreamStatus(status);
            setError(msg ?? null);
          },
          onEvent: (event) => {
            if (cancelled) return;
            if (event.t === 'featured') {
              const next = applyTvFeaturedEvent(targetChannel, event.d);
              setGame(next);
              setTickClocks(next.clocksMs);
            } else {
              setGame((prev) => {
                if (!prev) return prev;
                const next = applyStreamFenUpdate(prev, event.d);
                setTickClocks(next.clocksMs);
                return next;
              });
            }
          },
        });
        return;
      }

      if (targetSource === 'game' && targetGameId) {
        handle = streamLiveGame(targetGameId, {
          onStatus: (status, msg) => {
            if (cancelled) return;
            setStreamStatus(status);
            setError(msg ?? null);
          },
          onEvent: (event) => {
            if (cancelled) return;
            if (event.kind === 'init') {
              const next = applyLiveGameInitEvent(event.data);
              setGame(next);
              setTickClocks(next.clocksMs);
            } else {
              setGame((prev) => {
                if (!prev) return prev;
                const next = applyStreamFenUpdate(prev, event.data);
                setTickClocks(next.clocksMs);
                return next;
              });
            }
          },
        });
        return;
      }

      if (targetSource === 'broadcast' && targetRoundId) {
        setStreamStatus('connecting');
        setError(null);
        pgnByBoardIdRef.current.clear();

        void fetchBroadcastRound(targetRoundId, { signal: initAbort.signal })
          .then((roundData) => {
            if (cancelled || initAbort.signal.aborted) return;
            if (!roundData) {
              setStreamStatus('error');
              setError('Broadcast round not found.');
              return;
            }
            roundMetaRef.current = {
              tourId: targetTourId ?? roundData.tourId,
              tourName: roundData.tourName,
              roundId: roundData.round.id,
              roundName: roundData.round.name,
            };
            roundBoardsRef.current = roundData.games;
            setRoundBoards(roundData.games);

            const initialBoard =
              roundData.games.find(
                (b) => b.id === selectedBoardIdRef.current,
              ) ?? roundData.games[0];
            if (initialBoard) {
              selectedBoardIdRef.current = initialBoard.id;
              const liveState = createBroadcastLiveState({
                tourId: roundMetaRef.current.tourId,
                tourName: roundMetaRef.current.tourName,
                roundId: roundMetaRef.current.roundId,
                roundName: roundMetaRef.current.roundName,
                board: initialBoard,
              });
              setGame(liveState);
              setTickClocks(liveState.clocksMs);
            }

            if (typeof document !== 'undefined' && document.hidden) {
              setStreamStatus('paused');
              return;
            }

            handle = streamBroadcastRoundPgn(targetRoundId, {
              onStatus: (status, msg) => {
                if (cancelled) return;
                setStreamStatus(status);
                setError(msg ?? null);
              },
              onEvent: (rawPgn) => {
                if (cancelled) return;
                const parsed = parseBroadcastPgnGame(rawPgn);
                if (!parsed) return;

                const boards = roundBoardsRef.current;
                const matched = boards.find((b) =>
                  matchBroadcastPgnToBoard(b, parsed),
                );
                if (matched) {
                  pgnByBoardIdRef.current.set(matched.id, rawPgn);
                  const updatedBoard: WatchBroadcastBoard = {
                    ...matched,
                    fen: parsed.fen,
                    lastMove: parsed.lastMove ?? matched.lastMove,
                    status: parsed.result,
                    white: {
                      ...matched.white,
                      clockMs: parsed.white.clockMs ?? matched.white.clockMs,
                    },
                    black: {
                      ...matched.black,
                      clockMs: parsed.black.clockMs ?? matched.black.clockMs,
                    },
                    openingName: parsed.openingName ?? matched.openingName,
                    eco: parsed.eco ?? matched.eco,
                    pgn: rawPgn,
                  };
                  const nextBoards = boards.map((b) =>
                    b.id === matched.id ? updatedBoard : b,
                  );
                  roundBoardsRef.current = nextBoards;
                  setRoundBoards(nextBoards);

                  if (matched.id === selectedBoardIdRef.current) {
                    setGame((prev) => {
                      if (!prev) return prev;
                      const next = applyBroadcastPgnToLiveState(prev, parsed);
                      setTickClocks(next.clocksMs);
                      return next;
                    });
                  }
                } else if (
                  !selectedBoardIdRef.current &&
                  roundMetaRef.current
                ) {
                  // Fallback when round JSON had no boards yet but stream emitted one
                  const synthId = `stream-${parsed.white.name}-${parsed.black.name}`;
                  selectedBoardIdRef.current = synthId;
                  pgnByBoardIdRef.current.set(synthId, rawPgn);
                  const base = createBroadcastLiveState({
                    tourId: roundMetaRef.current.tourId,
                    tourName: roundMetaRef.current.tourName,
                    roundId: roundMetaRef.current.roundId,
                    roundName: roundMetaRef.current.roundName,
                    board: {
                      id: synthId,
                      name: `${parsed.white.name} - ${parsed.black.name}`,
                      fen: parsed.fen,
                      status: parsed.result,
                      white: parsed.white,
                      black: parsed.black,
                      pgn: rawPgn,
                    },
                  });
                  const hydrated = applyBroadcastPgnToLiveState(base, parsed);
                  setGame(hydrated);
                  setTickClocks(hydrated.clocksMs);
                }
              },
            });
          })
          .catch((err: unknown) => {
            if (cancelled || initAbort.signal.aborted) return;
            setStreamStatus('error');
            setError(
              err instanceof Error
                ? err.message
                : 'Could not load broadcast round.',
            );
          });
      }
    };

    const startTimer = window.setTimeout(startStream, 0);

    const handleVisibility = () => {
      if (document.hidden) {
        handle?.close();
        handle = null;
        abortActiveWatchStream();
        setStreamStatus('paused');
      } else if (!cancelled && isActive) {
        startStream();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      initAbort.abort();
      handle?.close();
      handle = null;
      abortActiveWatchStream();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }, [
    isActive,
    targetSource,
    targetTourId,
    targetRoundId,
    targetGameId,
    targetChannel,
    reconnectNonce,
  ]);

  // Smooth 1 Hz local ticking between server clock updates
  const clockAnchor = game?.clockAnchor ?? null;
  useEffect(() => {
    if (!isActive || !clockAnchor) return;
    const ticker = createClockTicker({
      onTick: (next) => setTickClocks(next),
    });
    ticker.start(clockAnchor);
    return () => ticker.stop();
  }, [isActive, clockAnchor]);

  const moveLog = useMemo(() => game?.moves ?? [], [game?.moves]);
  const initialFen =
    game?.initialFen ??
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const browser = useLiveMoveBrowser({
    movesLength: moveLog.length,
    resetKey: game?.streamKey ?? 'watch-empty',
  });

  const soundCursorRef = useRef<WatchSoundCursor | null>(null);
  const soundApiRef = useRef(boardSounds);
  useEffect(() => {
    soundApiRef.current = boardSounds;
  }, [boardSounds]);

  useEffect(() => {
    if (!game) {
      soundCursorRef.current = null;
      return;
    }
    const nextCursor: WatchSoundCursor = {
      streamKey: game.streamKey,
      movesLength: game.moves.length,
    };
    const prevCursor = soundCursorRef.current;
    soundCursorRef.current = nextCursor;
    if (
      shouldPlayLiveWatchMoveSound(
        prevCursor,
        nextCursor,
        isActive,
        browser.isLive,
      )
    ) {
      const latest = game.moves.at(-1);
      if (latest) {
        const finished = game.status !== '*' && game.status !== 'started';
        soundApiRef.current?.playMove?.(latest.san, game.fen, finished);
      }
    }
  }, [game, isActive, browser.isLive]);
  const displayed = resolveDisplayedPosition(
    moveLog,
    initialFen,
    browser.displayedPly,
  );
  const displayFen =
    moveLog.length === 0 ? (game?.fen ?? displayed.fen) : displayed.fen;
  const displayLastMove =
    moveLog.length === 0
      ? game?.lastMove
      : (displayed.move?.uci ?? game?.lastMove);

  const evalState = useWatchEval(
    displayFen,
    evalEnabled,
    isActive && Boolean(game),
  );

  const selectBoard = useCallback((boardId: string) => {
    const board = roundBoardsRef.current.find((b) => b.id === boardId);
    const meta = roundMetaRef.current;
    if (!board || !meta) return;
    selectedBoardIdRef.current = board.id;
    let nextState = createBroadcastLiveState({
      tourId: meta.tourId,
      tourName: meta.tourName,
      roundId: meta.roundId,
      roundName: meta.roundName,
      board,
    });
    const cachedPgn = pgnByBoardIdRef.current.get(board.id) ?? board.pgn;
    if (cachedPgn) {
      const parsed = parseBroadcastPgnGame(cachedPgn);
      if (parsed) {
        nextState = applyBroadcastPgnToLiveState(nextState, parsed);
      }
    }
    setGame(nextState);
    setTickClocks(nextState.clocksMs);
  }, []);

  const openInReview = useCallback(async () => {
    if (!game) return;
    abortActiveWatchStream();
    if (game.pgn) {
      onReviewGame(game.pgn, buildImportedWatchGame(game, game.pgn));
      return;
    }
    if (game.gameId && (game.source === 'tv' || game.source === 'game')) {
      setReviewLoading(true);
      try {
        const exportedPgn = await fetchGamePgnForReview(game.gameId);
        onReviewGame(exportedPgn, buildImportedWatchGame(game, exportedPgn));
      } catch {
        const fallback = buildFallbackWatchPgn(game);
        onReviewGame(fallback, buildImportedWatchGame(game, fallback));
      } finally {
        setReviewLoading(false);
      }
      return;
    }
    const fallback = buildFallbackWatchPgn(game);
    onReviewGame(fallback, buildImportedWatchGame(game, fallback));
  }, [game, onReviewGame]);

  const clocksMs = tickClocks ?? game?.clocksMs;

  return {
    game,
    roundBoards,
    streamStatus,
    error,
    flipped,
    evalEnabled: evalEnabled && !evalState.lockedByOnlineGame,
    evalState,
    clocksMs,
    displayFen,
    displayLastMove,
    viewingLive: browser.isLive,
    browseIndex: browser.displayedPly - 1,
    canStepBack: browser.canGoBack,
    canStepForward: browser.canGoForward,
    reviewLoading,
    toggleFlip: useCallback(() => setFlipped((f) => !f), []),
    toggleEval: useCallback(() => setEvalEnabled((e) => !e), []),
    selectBoard,
    stepBack: browser.goBack,
    stepForward: browser.goForward,
    jumpToPly: browser.jumpTo,
    jumpToLive: browser.jumpToLive,
    reconnect: useCallback(() => setReconnectNonce((n) => n + 1), []),
    openInReview,
  };
}
