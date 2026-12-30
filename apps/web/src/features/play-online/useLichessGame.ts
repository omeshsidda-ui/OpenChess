import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import { db } from '@/shared/data';
import {
  START_FEN,
  createClockTicker,
  createLowTimeGuard,
} from '@/shared/board/playGameShared';
import { triggerHaptic } from '@/shared/lib/nativeMotion';
import {
  LichessApiError,
  setOnlineGameLock,
  streamEvents,
  streamGame,
  type LichessAccountEvent,
  type LichessGameStreamEvent,
} from './lichess';
import {
  buildLichessGameState,
  formatTimeControl,
  resolvePlayerColorFromFull,
  summarizePlayer,
} from './lichessGameModel';
import type {
  ClockAnchor,
  LichessControllerConfig,
  LichessGameState,
  OnlineGameStatus,
  RawLichessGameState,
  UseLichessGameOptions,
} from './lichessGameTypes';
import { createLichessMatchmaking } from './lichessMatchmaking';
import { createLichessMoveSync } from './lichessMoveSync';

export type {
  LichessGameState,
  LichessPlayerSummary,
  UseLichessGameOptions,
} from './lichessGameTypes';

let nextControllerInstance = 0;

export function createLichessGameController(
  options: UseLichessGameOptions = {},
) {
  const saveGame = options.saveGame ?? ((entry) => db.games.put(entry));
  const fetchFn = options.fetchFn;
  const lockOwnerId = `lichess-game-${++nextControllerInstance}`;

  let config: LichessControllerConfig = {
    token: options.token ?? null,
    username: options.username ?? null,
    sounds: options.sounds,
    onReviewGame: options.onReviewGame,
    onOnlineGameActiveChange: options.onOnlineGameActiveChange,
    onUnauthorized: options.onUnauthorized,
  };

  let disposed = false;
  let streamGeneration = 0;
  let lastOnlineActive = false;
  const inFlightActions = new Set<string>();

  let eventAbort: AbortController | null = null;
  let eventToken: string | null = null;
  let gameAbort: AbortController | null = null;
  let clockAnchor: ClockAnchor | null = null;
  const lowTimeGuard = createLowTimeGuard(10_000, 10_500);
  let lowTimeGameId: string | null = null;
  let receivedFullState = false;
  let currentInitialFen = START_FEN;
  let hasClock = false;
  let finalizedGameId: string | null = null;
  let preferredColorHint: 'w' | 'b' | null = null;
  let gameCreatedAtMs: number | null = null;

  let rawState: RawLichessGameState = {
    status: 'idle',
    gameId: null,
    rated: false,
    speed: null,
    timeControl: null,
    playerColor: 'w',
    flipped: false,
    whitePlayer: null,
    blackPlayer: null,
    fen: START_FEN,
    moves: [],
    pendingMoveUci: null,
    moveRollbackCount: 0,
    clocks: null,
    drawOffer: null,
    opponentGone: null,
    outcome: null,
    savedGame: null,
    openChallenge: null,
    outgoingChallenge: null,
    incomingChallenges: [],
    reconnecting: false,
    error: null,
  };

  const listeners = new Set<() => void>();

  let state: LichessGameState = buildLichessGameState(
    rawState,
    receivedFullState,
    currentInitialFen,
  );

  function syncLock(onlineActive: boolean) {
    setOnlineGameLock(lockOwnerId, onlineActive);
    if (onlineActive !== lastOnlineActive) {
      lastOnlineActive = onlineActive;
      config.onOnlineGameActiveChange?.(onlineActive);
    }
  }

  function emit(patch: Partial<RawLichessGameState>) {
    if (disposed) return;
    rawState = { ...rawState, ...patch };
    state = buildLichessGameState(
      rawState,
      receivedFullState,
      currentInitialFen,
    );
    syncLock(state.onlineGameActive);
    for (const listener of listeners) listener();
  }

  const clockTicker = createClockTicker({
    onTick: (clocks) => {
      if (
        disposed ||
        state.status !== 'playing' ||
        !clockAnchor ||
        !clockAnchor.running
      ) {
        clockTicker.stop();
        return;
      }
      if (lowTimeGameId !== state.gameId) {
        lowTimeGameId = state.gameId;
        lowTimeGuard.reset();
        lowTimeGuard.arm(state.playerColor, clocks[state.playerColor]);
      } else if (
        clockAnchor.turn === state.playerColor &&
        lowTimeGuard.check(state.playerColor, clocks[state.playerColor])
      ) {
        config.sounds?.play('low-time');
        triggerHaptic('warning');
      }
      emit({ clocks });
    },
  });

  function scheduleClockTicker() {
    clockTicker.stop();
    if (
      disposed ||
      state.status !== 'playing' ||
      !clockAnchor ||
      !clockAnchor.running
    ) {
      return;
    }
    clockTicker.start(clockAnchor);
  }

  function requireToken(override?: string): string {
    const token = override ?? config.token;
    if (!token) {
      throw new Error('Sign in with Lichess to play online.');
    }
    return token;
  }

  function resolveTokenOrEmit(
    override?: string,
    fallbackStatus?: OnlineGameStatus,
  ): string | null {
    const token = override ?? config.token;
    if (!token) {
      emit({
        ...(fallbackStatus ? { status: fallbackStatus } : {}),
        error: 'Sign in with Lichess to play online.',
      });
      return null;
    }
    return token;
  }

  function notifyIfUnauthorized(error: unknown) {
    if (error instanceof LichessApiError && error.status === 401) {
      config.onUnauthorized?.();
    }
  }

  const moveSync = createLichessMoveSync({
    getConfig: () => config,
    getState: () => state,
    getRawState: () => rawState,
    isDisposed: () => disposed,
    hasReceivedFullState: () => receivedFullState,
    hasClock: () => hasClock,
    getStreamGeneration: () => streamGeneration,
    getGameAbortSignal: () => gameAbort?.signal,
    abortGameStream: () => {
      if (gameAbort) {
        gameAbort.abort();
        gameAbort = null;
      }
    },
    getGameCreatedAtMs: () => gameCreatedAtMs,
    getFinalizedGameId: () => finalizedGameId,
    setFinalizedGameId: (id) => {
      finalizedGameId = id;
    },
    getClockAnchor: () => clockAnchor,
    setClockAnchor: (anchor) => {
      clockAnchor = anchor;
    },
    stopClockTicker: () => clockTicker.stop(),
    scheduleClockTicker,
    emit,
    requireToken,
    notifyIfUnauthorized,
    saveGame,
    fetchFn,
    inFlightActions,
  });

  function stopGameStreamInternal() {
    streamGeneration += 1;
    receivedFullState = false;
    currentInitialFen = START_FEN;
    moveSync.cancelPendingMove();
    clockTicker.stop();
    clockAnchor = null;
    if (gameAbort) {
      gameAbort.abort();
      gameAbort = null;
    }
  }

  function stopEventStream() {
    eventToken = null;
    if (eventAbort) {
      eventAbort.abort();
      eventAbort = null;
    }
  }

  const matchmaking = createLichessMatchmaking({
    getConfig: () => config,
    getState: () => state,
    isDisposed: () => disposed,
    emit,
    requireToken,
    resolveTokenOrEmit,
    notifyIfUnauthorized,
    startEventStream,
    stopGameStreamInternal,
    fetchFn,
    inFlightActions,
  });

  function handleGameStreamEvent(
    event: LichessGameStreamEvent,
    fallbackGameId: string,
  ) {
    if (disposed) return;
    try {
      if (event.type === 'gameFull') {
        if (event.variant?.key && event.variant.key !== 'standard') {
          throw new Error('Only standard chess games are supported.');
        }
        receivedFullState = true;
        currentInitialFen =
          !event.initialFen || event.initialFen === 'startpos'
            ? START_FEN
            : event.initialFen;
        const playerColor = resolvePlayerColorFromFull(
          event,
          config.username,
          preferredColorHint,
        );
        const whitePlayer = summarizePlayer(event.white, 'White');
        const blackPlayer = summarizePlayer(event.black, 'Black');
        const timeControl = formatTimeControl(event.clock, event.speed);
        hasClock = Boolean(event.clock);
        gameCreatedAtMs = event.createdAt || Date.now();
        moveSync.applyServerState(event.state, {
          gameId: event.id || fallbackGameId,
          initialFen: currentInitialFen,
          playerColor,
          whitePlayer,
          blackPlayer,
          rated: event.rated,
          speed: event.speed || null,
          timeControl,
          isFullEvent: true,
        });
        return;
      }

      if (event.type === 'gameState') {
        moveSync.applyServerState(event, {
          gameId: state.gameId || fallbackGameId,
          initialFen: currentInitialFen,
          playerColor: state.playerColor,
          whitePlayer: state.whitePlayer ?? { name: 'White' },
          blackPlayer: state.blackPlayer ?? { name: 'Black' },
          rated: state.rated,
          speed: state.speed,
          timeControl: state.timeControl,
          isFullEvent: false,
        });
        return;
      }

      if (event.type === 'opponentGone') {
        emit({
          opponentGone: event.gone
            ? {
                gone: true,
                claimWinInSeconds: event.claimWinInSeconds,
              }
            : null,
        });
      }
    } catch (error) {
      stopGameStreamInternal();
      emit({
        status: 'idle',
        gameId: null,
        reconnecting: false,
        pendingMoveUci: null,
        clocks: null,
        drawOffer: null,
        opponentGone: null,
        error:
          error instanceof Error
            ? error.message
            : 'Unsupported game state received from Lichess.',
      });
    }
  }

  function handleAccountEvent(event: LichessAccountEvent) {
    if (disposed) return;
    if (event.type === 'gameStart') {
      const gameId = event.game.gameId || event.game.id;
      if (!gameId) return;
      matchmaking.stopSeekInternal();
      const colorHint =
        event.game.color === 'white'
          ? 'w'
          : event.game.color === 'black'
            ? 'b'
            : null;
      if (
        finalizedGameId === gameId ||
        (state.gameId === gameId && state.status === 'gameover')
      ) {
        return;
      }
      if (state.gameId !== gameId || state.status !== 'playing') {
        void connectToGame(gameId, { colorHint });
      }
      return;
    }

    if (event.type === 'challenge') {
      const self = config.username?.trim().toLowerCase();
      const isOutgoing =
        self && event.challenge.challenger?.id?.toLowerCase() === self;
      if (isOutgoing) {
        emit({ outgoingChallenge: event.challenge });
      } else {
        const filtered = state.incomingChallenges.filter(
          (c) => c.id !== event.challenge.id,
        );
        emit({ incomingChallenges: [...filtered, event.challenge] });
      }
      return;
    }

    if (
      event.type === 'challengeCanceled' ||
      event.type === 'challengeDeclined'
    ) {
      const id = event.challenge.id;
      emit({
        incomingChallenges: state.incomingChallenges.filter((c) => c.id !== id),
        outgoingChallenge:
          state.outgoingChallenge?.id === id ? null : state.outgoingChallenge,
        ...(state.status === 'challenging' && state.outgoingChallenge?.id === id
          ? {
              status: 'idle' as const,
              error:
                event.type === 'challengeDeclined'
                  ? 'Challenge was declined.'
                  : 'Challenge was canceled.',
            }
          : {}),
      });
    }
  }

  function startEventStream(tokenOverride?: string): Promise<void> {
    if (disposed) return Promise.resolve();
    const token = resolveTokenOrEmit(tokenOverride);
    if (!token) return Promise.resolve();
    if (eventAbort && !eventAbort.signal.aborted && eventToken === token) {
      return Promise.resolve();
    }
    stopEventStream();
    eventToken = token;
    const controller = new AbortController();
    eventAbort = controller;
    return streamEvents(
      token,
      {
        onEvent: handleAccountEvent,
        onConnect: () => {
          if (!disposed && eventAbort === controller) {
            emit({ reconnecting: false });
          }
        },
        onDisconnect: () => {
          if (!disposed && eventAbort === controller) {
            emit({ reconnecting: true });
          }
        },
      },
      {
        signal: controller.signal,
        fetchFn,
        baseBackoffMs: options.streamBaseBackoffMs,
        maxBackoffMs: options.streamMaxBackoffMs,
      },
    )
      .catch((error) => {
        if (
          disposed ||
          controller.signal.aborted ||
          (error instanceof Error && error.name === 'AbortError')
        ) {
          return;
        }
        notifyIfUnauthorized(error);
        emit({
          reconnecting: false,
          error:
            error instanceof Error
              ? error.message
              : 'Lichess event stream disconnected.',
        });
      })
      .finally(() => {
        if (eventAbort === controller) {
          eventAbort = null;
          eventToken = null;
        }
      });
  }

  async function connectToGame(
    gameId: string,
    opts: { token?: string; colorHint?: 'w' | 'b' | null } = {},
  ): Promise<void> {
    if (disposed) return;
    const token = resolveTokenOrEmit(opts.token, 'idle');
    if (!token) return;
    matchmaking.stopSeekInternal();
    matchmaking.stopChallengeInternal();
    stopGameStreamInternal();

    preferredColorHint = opts.colorHint ?? null;
    moveSync.resetGameState();
    receivedFullState = false;
    currentInitialFen = START_FEN;
    hasClock = false;
    gameCreatedAtMs = null;

    const gen = ++streamGeneration;
    const controller = new AbortController();
    gameAbort = controller;
    const initialColor = opts.colorHint ?? 'w';

    emit({
      status: 'playing',
      gameId,
      rated: false,
      speed: null,
      timeControl: null,
      playerColor: initialColor,
      flipped: initialColor === 'b',
      whitePlayer: null,
      blackPlayer: null,
      openChallenge: null,
      outgoingChallenge: null,
      fen: START_FEN,
      moves: [],
      pendingMoveUci: null,
      clocks: null,
      drawOffer: null,
      opponentGone: null,
      outcome: null,
      savedGame: null,
      reconnecting: false,
      error: null,
    });

    try {
      await streamGame(
        token,
        gameId,
        {
          onConnect: () => {
            if (!disposed && gen === streamGeneration) {
              emit({ reconnecting: false, error: null });
            }
          },
          onDisconnect: () => {
            if (!disposed && gen === streamGeneration) {
              emit({ reconnecting: true });
            }
          },
          onEvent: (event) => {
            if (!disposed && gen === streamGeneration) {
              handleGameStreamEvent(event, gameId);
            }
          },
        },
        {
          signal: controller.signal,
          fetchFn,
          baseBackoffMs: options.streamBaseBackoffMs,
          maxBackoffMs: options.streamMaxBackoffMs,
        },
      );
    } catch (error) {
      if (
        disposed ||
        controller.signal.aborted ||
        gen !== streamGeneration ||
        (error instanceof Error && error.name === 'AbortError')
      ) {
        return;
      }
      notifyIfUnauthorized(error);
      const fatalClientError =
        error instanceof LichessApiError &&
        error.status >= 400 &&
        error.status < 500 &&
        error.status !== 429;
      const shouldReleaseLock = !receivedFullState || fatalClientError;
      if (shouldReleaseLock && gameAbort === controller) {
        gameAbort = null;
        clockTicker.stop();
        clockAnchor = null;
      }
      emit({
        ...(shouldReleaseLock
          ? {
              status: 'idle' as const,
              gameId: null,
              pendingMoveUci: null,
              clocks: null,
              drawOffer: null,
              opponentGone: null,
            }
          : {}),
        reconnecting: false,
        error:
          error instanceof Error
            ? error.message
            : 'Lost connection to Lichess game.',
      });
    }
  }

  function leaveGame() {
    if (disposed) return;
    matchmaking.stopSeekInternal();
    matchmaking.stopChallengeInternal();
    stopGameStreamInternal();
    config.sounds?.stop();
    moveSync.resetGameState();
    emit({
      status: 'idle',
      gameId: null,
      rated: false,
      speed: null,
      timeControl: null,
      whitePlayer: null,
      blackPlayer: null,
      fen: START_FEN,
      moves: [],
      pendingMoveUci: null,
      clocks: null,
      drawOffer: null,
      opponentGone: null,
      outcome: null,
      savedGame: null,
      openChallenge: null,
      outgoingChallenge: null,
      reconnecting: false,
      error: null,
    });
  }

  function reviewFinishedGame(): boolean {
    const entry = state.savedGame;
    if (disposed || !entry) return false;
    matchmaking.stopSeekInternal();
    matchmaking.stopChallengeInternal();
    stopGameStreamInternal();
    config.sounds?.stop();
    config.onReviewGame?.(entry);
    return true;
  }

  function cleanup() {
    matchmaking.stopSeekInternal();
    matchmaking.stopChallengeInternal();
    stopGameStreamInternal();
    stopEventStream();
    inFlightActions.clear();
    syncLock(false);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cleanup();
    listeners.clear();
  }

  return {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    updateConfig(
      next: Pick<
        UseLichessGameOptions,
        | 'token'
        | 'username'
        | 'sounds'
        | 'onReviewGame'
        | 'onOnlineGameActiveChange'
        | 'onUnauthorized'
      >,
    ) {
      config = {
        token: next.token ?? null,
        username: next.username ?? null,
        sounds: next.sounds,
        onReviewGame: next.onReviewGame,
        onOnlineGameActiveChange: next.onOnlineGameActiveChange,
        onUnauthorized: next.onUnauthorized,
      };
    },
    cleanup,
    startEventStream,
    stopEventStream,
    startSeek: matchmaking.startSeek,
    cancelSeek: matchmaking.cancelSeek,
    createOpenChallengeLink: matchmaking.createOpenChallengeLink,
    challengeUser: matchmaking.challengeUser,
    acceptIncomingChallenge: matchmaking.acceptIncomingChallenge,
    declineIncomingChallenge: matchmaking.declineIncomingChallenge,
    cancelOutgoingChallenge: matchmaking.cancelOutgoingChallenge,
    connectToGame,
    playPlayerMove: moveSync.playPlayerMove,
    submitPlayerMove: moveSync.submitPlayerMove,
    resign: moveSync.resign,
    abort: moveSync.abort,
    offerDraw: moveSync.offerDraw,
    acceptDraw: moveSync.acceptDraw,
    declineDraw: moveSync.declineDraw,
    claimVictory: moveSync.claimVictory,
    flipBoard: () => emit({ flipped: !state.flipped }),
    leaveGame,
    reviewFinishedGame,
    dispose,
  };
}

export function useLichessGame(options: UseLichessGameOptions = {}) {
  const [controller] = useState(() => createLichessGameController(options));

  useLayoutEffect(() => {
    controller.updateConfig({
      token: options.token,
      username: options.username,
      sounds: options.sounds,
      onReviewGame: options.onReviewGame,
      onOnlineGameActiveChange: options.onOnlineGameActiveChange,
      onUnauthorized: options.onUnauthorized,
    });
  });

  useEffect(() => {
    return () => {
      controller.cleanup();
    };
  }, [controller]);

  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getState,
    controller.getState,
  );

  return {
    ...state,
    startEventStream: controller.startEventStream,
    stopEventStream: controller.stopEventStream,
    startSeek: controller.startSeek,
    cancelSeek: controller.cancelSeek,
    createOpenChallengeLink: controller.createOpenChallengeLink,
    challengeUser: controller.challengeUser,
    acceptIncomingChallenge: controller.acceptIncomingChallenge,
    declineIncomingChallenge: controller.declineIncomingChallenge,
    cancelOutgoingChallenge: controller.cancelOutgoingChallenge,
    connectToGame: controller.connectToGame,
    playPlayerMove: controller.playPlayerMove,
    submitPlayerMove: controller.submitPlayerMove,
    resign: controller.resign,
    abort: controller.abort,
    offerDraw: controller.offerDraw,
    acceptDraw: controller.acceptDraw,
    declineDraw: controller.declineDraw,
    claimVictory: controller.claimVictory,
    flipBoard: controller.flipBoard,
    leaveGame: controller.leaveGame,
    reviewFinishedGame: controller.reviewFinishedGame,
  };
}
