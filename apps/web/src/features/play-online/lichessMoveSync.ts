import { Chess } from 'chess.js';
import type { ImportedGame } from '@/shared/data';
import { parseUciMove } from '@/shared/board/playGameShared';
import { hapticForMove, triggerHaptic } from '@/shared/lib/nativeMotion';
import {
  LICHESS_ORIGIN,
  abortBoardGame,
  claimBoardVictory,
  makeBoardMove,
  resignBoardGame,
  respondDrawOffer,
  type LichessGameStateEvent,
} from './lichess';
import {
  ACTIVE_SERVER_STATUSES,
  buildOnlinePgn,
  replayMovesFromInitial,
  resolveOnlineOutcome,
} from './lichessGameModel';
import type {
  ClockAnchor,
  ConfirmedSnapshot,
  LichessControllerConfig,
  LichessGameState,
  OnlineMoveEntry,
  PendingOptimisticMove,
  RawLichessGameState,
  ServerStateContext,
} from './lichessGameTypes';

export interface LichessMoveSyncDeps {
  getConfig: () => LichessControllerConfig;
  getState: () => LichessGameState;
  getRawState: () => RawLichessGameState;
  isDisposed: () => boolean;
  hasReceivedFullState: () => boolean;
  hasClock: () => boolean;
  getStreamGeneration: () => number;
  getGameAbortSignal: () => AbortSignal | undefined;
  abortGameStream: () => void;
  getGameCreatedAtMs: () => number | null;
  getFinalizedGameId: () => string | null;
  setFinalizedGameId: (id: string | null) => void;
  getClockAnchor: () => ClockAnchor | null;
  setClockAnchor: (anchor: ClockAnchor | null) => void;
  stopClockTicker: () => void;
  scheduleClockTicker: () => void;
  emit: (patch: Partial<RawLichessGameState>) => void;
  requireToken: (override?: string) => string;
  notifyIfUnauthorized: (error: unknown) => void;
  saveGame: (game: ImportedGame) => Promise<unknown>;
  fetchFn?: typeof fetch;
  inFlightActions: Set<string>;
}

export function createLichessMoveSync(deps: LichessMoveSyncDeps) {
  let serverStateGeneration = 0;
  let pendingMove: PendingOptimisticMove | null = null;
  let recentOptimisticMove: {
    gameId: string;
    ply: number;
    uci: string;
  } | null = null;
  let confirmedSnapshot: ConfirmedSnapshot | null = null;
  let playedStartSoundForGame: string | null = null;
  let initializedOrientationForGame: string | null = null;

  function cancelPendingMove() {
    recentOptimisticMove = null;
    if (pendingMove) {
      pendingMove.abort.abort();
      pendingMove = null;
    }
  }

  function resetGameState() {
    confirmedSnapshot = null;
    playedStartSoundForGame = null;
    deps.setFinalizedGameId(null);
  }

  function applyServerState(
    serverState: LichessGameStateEvent,
    context: ServerStateContext,
  ) {
    const state = deps.getState();
    const config = deps.getConfig();
    serverStateGeneration += 1;
    const prevConfirmedMoves = confirmedSnapshot?.moves ?? state.moves;
    const prevConfirmedCount = prevConfirmedMoves.length;
    const { chess, moves: serverMoves } = replayMovesFromInitial(
      context.initialFen,
      serverState.moves,
    );
    const nextFen = chess.fen();
    const isActive = ACTIVE_SERVER_STATUSES.has(serverState.status);

    const nextClocks = deps.hasClock()
      ? { w: serverState.wtime, b: serverState.btime }
      : null;
    if (serverMoves.length > 0 && nextClocks) {
      const last = serverMoves[serverMoves.length - 1];
      serverMoves[serverMoves.length - 1] = {
        ...last,
        clocksAfter: { ...nextClocks },
      };
    }

    const nextClockAnchor: ClockAnchor | null = nextClocks
      ? {
          snapshot: { ...nextClocks },
          turn: chess.turn(),
          startedAt: performance.now(),
          running: isActive && serverMoves.length >= 2,
        }
      : null;

    confirmedSnapshot = {
      fen: nextFen,
      moves: serverMoves,
      clocks: nextClocks,
      clockAnchor: nextClockAnchor,
      generation: serverStateGeneration,
    };

    let optimisticConfirmedNow = false;
    if (pendingMove) {
      const serverMatch =
        serverMoves.length > pendingMove.basePly &&
        serverMoves[pendingMove.basePly]?.uci === pendingMove.uci;
      if (serverMatch) {
        optimisticConfirmedNow = true;
        pendingMove = null;
      } else if (serverMoves.length > pendingMove.basePly || !isActive) {
        pendingMove.abort.abort();
        pendingMove = null;
      }
    }

    deps.setClockAnchor(nextClockAnchor);

    const outcome = resolveOnlineOutcome(
      serverState,
      context.playerColor,
      context.whitePlayer.name,
      context.blackPlayer.name,
    );

    const drawOffer: { by: 'w' | 'b' } | null = serverState.wdraw
      ? { by: 'w' }
      : serverState.bdraw
        ? { by: 'b' }
        : null;

    const outcomeKind: 'win' | 'lose' | 'draw' | undefined = outcome
      ? !outcome.winner
        ? 'draw'
        : outcome.winner === context.playerColor
          ? 'win'
          : 'lose'
      : undefined;

    if (
      drawOffer &&
      drawOffer.by !== context.playerColor &&
      state.drawOffer?.by !== drawOffer.by &&
      !outcome
    ) {
      config.sounds?.play('draw-offer');
      triggerHaptic('light');
    }

    if (isActive && playedStartSoundForGame !== context.gameId) {
      playedStartSoundForGame = context.gameId;
      config.sounds?.play('start');
    } else if (serverMoves.length > prevConfirmedCount) {
      const lastMove = serverMoves[serverMoves.length - 1];
      const matchedRecentlyConfirmed =
        recentOptimisticMove &&
        recentOptimisticMove.gameId === context.gameId &&
        recentOptimisticMove.ply === serverMoves.length &&
        recentOptimisticMove.uci === lastMove.uci;
      if (matchedRecentlyConfirmed) {
        recentOptimisticMove = null;
      }
      const wasOnlyOurOptimisticMove =
        (optimisticConfirmedNow || Boolean(matchedRecentlyConfirmed)) &&
        serverMoves.length === prevConfirmedCount + 1;
      if (!wasOnlyOurOptimisticMove) {
        config.sounds?.playMove(lastMove.san, lastMove.fen, Boolean(outcome), {
          side: 'opponent',
          outcome: outcomeKind,
        });
        if (outcomeKind) {
          triggerHaptic(hapticForMove(lastMove.san, outcomeKind));
        }
      }
    }

    const shouldInitOrientation =
      context.isFullEvent && initializedOrientationForGame !== context.gameId;
    if (shouldInitOrientation) {
      initializedOrientationForGame = context.gameId;
    }
    const nextFlipped = shouldInitOrientation
      ? context.playerColor === 'b'
      : state.flipped;

    if (outcome) {
      deps.stopClockTicker();
      deps.setClockAnchor(null);
      if (serverMoves.length === prevConfirmedCount) {
        config.sounds?.play(
          outcomeKind === 'win'
            ? 'game-win'
            : outcomeKind === 'lose'
              ? 'game-lose'
              : 'game-end',
        );
        triggerHaptic(outcomeKind === 'win' ? 'celebrate' : 'medium');
      }

      let savedEntry: ImportedGame | null = state.savedGame;
      if (
        deps.getFinalizedGameId() !== context.gameId &&
        serverMoves.length > 0 &&
        outcome.result !== '*'
      ) {
        deps.setFinalizedGameId(context.gameId);
        const createdAt = deps.getGameCreatedAtMs();
        const playedDate = createdAt ? new Date(createdAt) : new Date();
        try {
          const pgn = buildOnlinePgn({
            gameId: context.gameId,
            initialFen: context.initialFen,
            moves: serverMoves,
            white: context.whitePlayer,
            black: context.blackPlayer,
            rated: context.rated,
            speed: context.speed,
            timeControl: context.timeControl,
            outcome,
            date: playedDate,
          });
          savedEntry = {
            id: `lichess:${LICHESS_ORIGIN}/${context.gameId}`,
            source: 'lichess',
            pgn,
            white: context.whitePlayer.name,
            black: context.blackPlayer.name,
            result: outcome.result,
            playedAt: playedDate.toISOString(),
            timeControl: context.timeControl?.pgn,
            url: `${LICHESS_ORIGIN}/${context.gameId}`,
            savedAt: Date.now(),
          };
          void deps.saveGame(savedEntry).catch(() => {});
        } catch {
          savedEntry = null;
        }
      }

      deps.abortGameStream();

      deps.emit({
        status: 'gameover',
        gameId: context.gameId,
        rated: context.rated,
        speed: context.speed,
        timeControl: context.timeControl,
        playerColor: context.playerColor,
        flipped: nextFlipped,
        whitePlayer: context.whitePlayer,
        blackPlayer: context.blackPlayer,
        fen: nextFen,
        moves: serverMoves,
        pendingMoveUci: null,
        clocks: nextClocks,
        drawOffer: null,
        opponentGone: null,
        outcome,
        savedGame: savedEntry,
        openChallenge: null,
        outgoingChallenge: null,
        reconnecting: false,
        error: null,
      });
      return;
    }

    deps.emit({
      status: 'playing',
      gameId: context.gameId,
      rated: context.rated,
      speed: context.speed,
      timeControl: context.timeControl,
      playerColor: context.playerColor,
      flipped: nextFlipped,
      whitePlayer: context.whitePlayer,
      blackPlayer: context.blackPlayer,
      fen: pendingMove ? state.fen : nextFen,
      moves: pendingMove ? state.moves : serverMoves,
      pendingMoveUci: pendingMove?.uci ?? null,
      clocks: nextClocks,
      drawOffer,
      outcome: null,
      savedGame: null,
      openChallenge: null,
      outgoingChallenge: null,
      reconnecting: false,
      error: null,
    });
    deps.scheduleClockTicker();
  }

  function prepareValidatedMove(uci: string) {
    const state = deps.getState();
    const config = deps.getConfig();
    if (
      deps.isDisposed() ||
      state.status !== 'playing' ||
      !deps.hasReceivedFullState() ||
      !state.gameId ||
      !config.token ||
      state.turn !== state.playerColor ||
      pendingMove !== null
    ) {
      return null;
    }
    const chess = new Chess(state.fen);
    try {
      const played = chess.move(parseUciMove(uci));
      if (!played) return null;
      return {
        token: config.token,
        gameId: state.gameId,
        san: played.san,
        normalizedUci: played.from + played.to + (played.promotion ?? ''),
        nextFen: chess.fen(),
        gameOver: chess.isGameOver(),
        checkmate: chess.isCheckmate(),
      };
    } catch {
      return null;
    }
  }

  async function commitValidatedMove(
    move: NonNullable<ReturnType<typeof prepareValidatedMove>>,
  ): Promise<boolean> {
    const state = deps.getState();
    const config = deps.getConfig();
    const baseMoves = state.moves;
    const basePly = baseMoves.length;
    const rollback: ConfirmedSnapshot = confirmedSnapshot ?? {
      fen: state.fen,
      moves: state.moves,
      clocks: state.clocks,
      clockAnchor: deps.getClockAnchor(),
      generation: serverStateGeneration,
    };

    const optimisticEntry: OnlineMoveEntry = {
      id: `m-${basePly + 1}`,
      ply: basePly + 1,
      san: move.san,
      uci: move.normalizedUci,
      fen: move.nextFen,
    };

    const moveAbort = new AbortController();
    const moveRecord: PendingOptimisticMove = {
      uci: move.normalizedUci,
      basePly,
      generation: serverStateGeneration,
      gameGen: deps.getStreamGeneration(),
      rollback,
      abort: moveAbort,
    };
    pendingMove = moveRecord;

    const optimisticOutcome = move.gameOver
      ? move.checkmate
        ? 'win'
        : 'draw'
      : undefined;
    config.sounds?.playMove(move.san, move.nextFen, move.gameOver, {
      side: 'self',
      outcome: optimisticOutcome,
    });
    triggerHaptic(hapticForMove(move.san, optimisticOutcome));

    deps.emit({
      fen: move.nextFen,
      moves: [...baseMoves, optimisticEntry],
      pendingMoveUci: move.normalizedUci,
      error: null,
    });

    try {
      await makeBoardMove(move.token, move.gameId, move.normalizedUci, {
        signal: moveAbort.signal,
        fetchFn: deps.fetchFn,
      });
      if (pendingMove === moveRecord) {
        recentOptimisticMove = {
          gameId: move.gameId,
          ply: basePly + 1,
          uci: move.normalizedUci,
        };
        pendingMove = null;
        if (!deps.isDisposed()) {
          deps.emit({ pendingMoveUci: null });
        }
      }
      return true;
    } catch (error) {
      deps.notifyIfUnauthorized(error);
      if (
        deps.isDisposed() ||
        moveAbort.signal.aborted ||
        pendingMove !== moveRecord ||
        deps.getStreamGeneration() !== moveRecord.gameGen
      ) {
        return false;
      }
      const target = confirmedSnapshot ?? moveRecord.rollback;
      pendingMove = null;
      deps.setClockAnchor(target.clockAnchor);
      deps.getConfig().sounds?.stop();
      deps.getConfig().sounds?.play('illegal');
      triggerHaptic('error');
      deps.emit({
        fen: target.fen,
        moves: target.moves,
        clocks: target.clocks,
        pendingMoveUci: null,
        moveRollbackCount: deps.getRawState().moveRollbackCount + 1,
        error:
          error instanceof Error ? error.message : 'Move rejected by Lichess.',
      });
      deps.scheduleClockTicker();
      return false;
    }
  }

  async function submitPlayerMove(uci: string): Promise<boolean> {
    const validated = prepareValidatedMove(uci);
    if (!validated) return false;
    return commitValidatedMove(validated);
  }

  function playPlayerMove(uci: string): boolean {
    const validated = prepareValidatedMove(uci);
    if (!validated) return false;
    void commitValidatedMove(validated);
    return true;
  }

  async function runBoardAction(
    actionKey: string,
    allowed: boolean,
    fallbackError: string,
    action: (
      token: string,
      gameId: string,
      signal?: AbortSignal,
    ) => Promise<unknown>,
  ): Promise<boolean> {
    const state = deps.getState();
    if (deps.isDisposed() || !allowed || !state.gameId) return false;
    const key = `board:${state.gameId}:${actionKey}`;
    if (deps.inFlightActions.has(key)) return false;
    const gen = deps.getStreamGeneration();
    const signal = deps.getGameAbortSignal();
    deps.inFlightActions.add(key);
    try {
      const token = deps.requireToken();
      await action(token, state.gameId, signal);
      return true;
    } catch (error) {
      if (
        deps.isDisposed() ||
        signal?.aborted ||
        gen !== deps.getStreamGeneration() ||
        (error instanceof Error && error.name === 'AbortError')
      ) {
        return false;
      }
      deps.notifyIfUnauthorized(error);
      deps.emit({
        error: error instanceof Error ? error.message : fallbackError,
      });
      return false;
    } finally {
      deps.inFlightActions.delete(key);
    }
  }

  return {
    cancelPendingMove,
    resetGameState,
    applyServerState,
    playPlayerMove,
    submitPlayerMove,
    resign: () =>
      runBoardAction(
        'resign',
        deps.getState().status === 'playing',
        'Could not resign game.',
        (t, id, signal) =>
          resignBoardGame(t, id, { fetchFn: deps.fetchFn, signal }),
      ),
    abort: () =>
      runBoardAction(
        'abort',
        deps.getState().canAbort,
        'Could not abort game.',
        (t, id, signal) =>
          abortBoardGame(t, id, { fetchFn: deps.fetchFn, signal }),
      ),
    offerDraw: () =>
      runBoardAction(
        'offerDraw',
        deps.getState().status === 'playing',
        'Could not send draw response.',
        (t, id, signal) =>
          respondDrawOffer(t, id, true, { fetchFn: deps.fetchFn, signal }),
      ),
    acceptDraw: () =>
      runBoardAction(
        'acceptDraw',
        deps.getState().status === 'playing',
        'Could not send draw response.',
        (t, id, signal) =>
          respondDrawOffer(t, id, true, { fetchFn: deps.fetchFn, signal }),
      ),
    declineDraw: () =>
      runBoardAction(
        'declineDraw',
        deps.getState().status === 'playing',
        'Could not send draw response.',
        (t, id, signal) =>
          respondDrawOffer(t, id, false, { fetchFn: deps.fetchFn, signal }),
      ),
    claimVictory: () =>
      runBoardAction(
        'claimVictory',
        deps.getState().status === 'playing',
        'Could not claim victory.',
        (t, id, signal) =>
          claimBoardVictory(t, id, { fetchFn: deps.fetchFn, signal }),
      ),
  };
}
