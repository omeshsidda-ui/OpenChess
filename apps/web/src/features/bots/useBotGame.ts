import { Chess } from 'chess.js';
import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import { createEngine } from '@openchess/engine-uci';
import { db } from '@/shared/data';
import {
  isOnlineGameActive,
  subscribeOnlineGameLock,
} from '@/shared/lib/onlineGameLock';
import {
  START_FEN,
  createClockTicker,
  createLowTimeGuard,
  formatClockMs,
  parseUciMove,
  remainingClockMs,
  type ClockAnchor,
} from '@/shared/board/playGameShared';
import { buildOddsFen, type OddsPresetId } from '@/shared/board/oddsPresets';
import { hapticForMove, triggerHaptic } from '@/shared/lib/nativeMotion';
import {
  createMatchRecovery,
  saveLocalResult,
  watchMatchClock,
} from '@/shared/board/localMatchRecovery';
import { randomId } from '@/shared/lib/randomId';
import {
  getTimeControl,
  randomBotDelayMs,
  selectBotMove,
  type BotEngine,
  type BotPreset,
  type TimeControlId,
  type TimeControlPreset,
} from './bots';
import {
  buildBotGameState,
  buildBotResignOutcome,
  buildBotSavedGame,
  buildBotTimeoutOutcome,
  createInitialRawBotState,
  detectBoardOutcome,
  resolvePlayerColor,
  restoreBotMatch,
  type BotGameOutcome,
  type BotGameState,
  type BotMatch,
  type BotMoveEntry,
  type BotOddsTarget,
  type BotPlayMode,
  type BotSideChoice,
  type RawBotState,
  type UseBotGameOptions,
} from './botGameModel';

export { formatClockMs };
export type { BotGameState, BotMoveEntry, UseBotGameOptions };

export function createBotGameController(options: UseBotGameOptions = {}) {
  const makeEngine = options.createEngine ?? createEngine;
  const saveGame = options.saveGame ?? ((entry) => db.games.put(entry));
  const openingBook = options.openingBook;
  const rng = options.rng ?? Math.random;

  let callbacks: Pick<UseBotGameOptions, 'sounds' | 'onReviewGame'> = {
    sounds: options.sounds,
    onReviewGame: options.onReviewGame,
  };

  let engine: BotEngine | null = null;
  let disposed = false;
  let generation = 0;
  let botAbort: AbortController | null = null;
  let hintAbort: AbortController | null = null;
  let botTimer: ReturnType<typeof setTimeout> | null = null;
  let clockAnchor: ClockAnchor | null = null;
  const lowTimeGuard = createLowTimeGuard(10_000, 10_500);

  function playerOutcome(
    winner: 'w' | 'b' | null,
    playerColor: 'w' | 'b',
  ): 'win' | 'lose' | 'draw' {
    if (!winner) return 'draw';
    return winner === playerColor ? 'win' : 'lose';
  }

  const recovery = createMatchRecovery<BotMatch>('bot', options.recoverMatches);
  const restored = restoreBotMatch(recovery.read());
  let board = restored?.board ?? new Chess();
  let rawState: RawBotState = createInitialRawBotState(restored?.state);

  const listeners = new Set<() => void>();
  let state: BotGameState = buildBotGameState(rawState, isOnlineGameActive());

  function saveMatch(newMatch = false) {
    if (state.status !== 'playing' && !state.canContinue) return;
    const clocks = clockAnchor
      ? {
          ...clockAnchor.snapshot,
          [clockAnchor.turn]: remainingClockMs(clockAnchor),
        }
      : state.clocks;
    recovery.save(
      {
        matchId: rawState.matchId,
        sideChoice: rawState.sideChoice,
        activeBotId: rawState.activeBotId,
        activeTimeControlId: rawState.activeTimeControlId,
        activeMode: rawState.activeMode,
        activeOddsPresetId: rawState.activeOddsPresetId,
        activeOddsTarget: rawState.activeOddsTarget,
        startFen: rawState.startFen,
        playerColor: rawState.playerColor,
        flipped: rawState.flipped,
        moves: rawState.moves,
        clocks,
      },
      newMatch,
    );
  }

  function emit(patch: Partial<RawBotState>) {
    if (disposed) return;
    rawState = { ...rawState, ...patch };
    state = buildBotGameState(rawState, isOnlineGameActive());
    if (patch.status === 'gameover' || patch.matchId === null) recovery.clear();
    else if (patch.status || patch.moves || patch.flipped !== undefined) {
      saveMatch(typeof patch.matchId === 'string');
    }
    for (const listener of listeners) listener();
  }

  const clockTicker = createClockTicker({
    onTick: (clocks) => {
      if (!clockAnchor || state.status !== 'playing') return;
      if (
        clockAnchor.turn === state.playerColor &&
        lowTimeGuard.check(state.playerColor, clocks[state.playerColor])
      ) {
        callbacks.sounds?.play('low-time');
        triggerHaptic('warning');
      }
      emit({ clocks });
    },
    onTimeout: (flaggedSide) => {
      handleTimeout(flaggedSide);
    },
  });

  function scheduleClockTimers() {
    clockTicker.stop();
    if (disposed || state.status !== 'playing' || !clockAnchor) return;
    clockTicker.start(clockAnchor);
  }

  function cancelPending() {
    generation += 1;
    botAbort?.abort();
    botAbort = null;
    hintAbort?.abort();
    hintAbort = null;
    if (botTimer !== null) {
      clearTimeout(botTimer);
      botTimer = null;
    }
  }

  function getEngine(): BotEngine {
    if (!engine) engine = makeEngine();
    return engine;
  }

  function disposeEngine() {
    engine?.dispose();
    engine = null;
  }

  function finalizeGame(
    finalOutcome: BotGameOutcome,
    finalMoves: readonly BotMoveEntry[],
    gameBot: BotPreset,
    gamePlayerColor: 'w' | 'b',
    gameTimeControl: TimeControlPreset,
    finalClocks: { w: number; b: number } | null,
  ) {
    cancelPending();
    disposeEngine();
    clockTicker.stop();
    clockAnchor = null;

    const entry = buildBotSavedGame({
      moves: finalMoves,
      bot: gameBot,
      playerColor: gamePlayerColor,
      timeControl: gameTimeControl,
      outcome: finalOutcome,
      startFen: state.startFen,
    });
    void saveLocalResult(entry, saveGame, options.recoverMatches).catch(() => {
      if (state.savedGame === entry) emit({ saveError: true });
    });
    emit({
      status: 'gameover',
      botThinking: false,
      hint: null,
      hintLoading: false,
      clocks: finalClocks,
      outcome: finalOutcome,
      savedGame: entry,
    });
  }

  function handleTimeout(flaggedSide: 'w' | 'b') {
    if (disposed || state.status !== 'playing') return;
    if (clockAnchor && remainingClockMs(clockAnchor, flaggedSide) > 0) {
      scheduleClockTimers();
      return;
    }
    const finalClocks = clockAnchor
      ? { ...clockAnchor.snapshot, [flaggedSide]: 0 }
      : state.clocks;
    const outcomeKind = flaggedSide === state.playerColor ? 'lose' : 'win';
    callbacks.sounds?.play(outcomeKind === 'win' ? 'game-win' : 'game-lose');
    triggerHaptic(outcomeKind === 'win' ? 'celebrate' : 'medium');
    finalizeGame(
      buildBotTimeoutOutcome(flaggedSide, state.playerColor, state.activeBot),
      state.moves,
      state.activeBot,
      state.playerColor,
      state.activeTimeControl,
      finalClocks,
    );
  }

  function maybeScheduleBotTurn() {
    if (disposed || state.status !== 'playing') return;
    const botColor: 'w' | 'b' = state.playerColor === 'w' ? 'b' : 'w';
    if (state.turn !== botColor) return;

    const gen = generation;
    const controller = new AbortController();
    botAbort = controller;
    emit({ botThinking: true });

    const startedAt = performance.now();
    const delayTarget = randomBotDelayMs(rng);
    const activeFen = state.fen;
    const activeMoves = state.moves;
    const activeBot = state.activeBot;

    void selectBotMove({
      fen: activeFen,
      startFen: state.startFen,
      moves: activeMoves.map((m) => m.uci),
      ply: activeMoves.length,
      bot: activeBot,
      engine: getEngine(),
      signal: controller.signal,
      book: openingBook,
      rng,
    })
      .then((chosen) => {
        if (disposed || controller.signal.aborted || generation !== gen) return;
        const waitMs = Math.max(
          0,
          delayTarget - (performance.now() - startedAt),
        );
        const commitMove = () => {
          botTimer = null;
          if (disposed || controller.signal.aborted || generation !== gen) {
            return;
          }
          if (botAbort === controller) botAbort = null;
          emit({ botThinking: false });
          applyValidatedMove(chosen.uci, botColor);
        };
        if (waitMs === 0) commitMove();
        else botTimer = setTimeout(commitMove, waitMs);
      })
      .catch(() => {
        if (disposed || controller.signal.aborted || generation !== gen) return;
        if (botAbort === controller) botAbort = null;
        emit({ botThinking: false });
      });
  }

  function applyValidatedMove(uci: string, expectedSide: 'w' | 'b'): boolean {
    if (disposed || state.status !== 'playing') return false;
    if (board.turn() !== expectedSide) return false;

    let played;
    try {
      played = board.move(parseUciMove(uci));
    } catch {
      return false;
    }
    if (!played) return false;

    let nextClocks = state.clocks;
    if (clockAnchor && state.activeTimeControl.initialMs !== null) {
      const now = performance.now();
      const remaining =
        clockAnchor.snapshot[expectedSide] -
        Math.max(0, now - clockAnchor.startedAt);
      if (remaining <= 0) {
        board.undo();
        handleTimeout(expectedSide);
        return false;
      }
      const nextSnapshot = {
        ...clockAnchor.snapshot,
        [expectedSide]: remaining + state.activeTimeControl.incrementMs,
      };
      clockAnchor = {
        snapshot: nextSnapshot,
        turn: board.turn(),
        startedAt: now,
      };
      nextClocks = nextSnapshot;
    }

    hintAbort?.abort();
    hintAbort = null;

    const nextEntry: BotMoveEntry = {
      id: `m-${state.moves.length + 1}`,
      ply: state.moves.length + 1,
      san: played.san,
      uci: played.from + played.to + (played.promotion ?? ''),
      fen: board.fen(),
      clocksAfter: nextClocks ?? undefined,
    };
    const nextMoves = [...state.moves, nextEntry];
    const nextFen = board.fen();
    const boardOutcome = detectBoardOutcome(
      board,
      state.playerColor,
      state.activeBot,
    );

    const side = expectedSide === state.playerColor ? 'self' : 'opponent';
    const outcomeKind = boardOutcome
      ? playerOutcome(boardOutcome.winner, state.playerColor)
      : undefined;
    callbacks.sounds?.playMove(played.san, nextFen, Boolean(boardOutcome), {
      side,
      outcome: outcomeKind,
    });
    if (side === 'self' || boardOutcome) {
      triggerHaptic(hapticForMove(played.san, outcomeKind));
    }
    emit({
      fen: nextFen,
      moves: nextMoves,
      clocks: nextClocks,
      hint: null,
      hintLoading: false,
    });

    if (boardOutcome) {
      finalizeGame(
        boardOutcome,
        nextMoves,
        state.activeBot,
        state.playerColor,
        state.activeTimeControl,
        nextClocks,
      );
      return true;
    }

    scheduleClockTimers();
    maybeScheduleBotTurn();
    return true;
  }

  function startGame(overrides?: {
    botId?: string;
    sideChoice?: BotSideChoice;
    timeControlId?: TimeControlId;
    mode?: BotPlayMode;
    oddsPresetId?: OddsPresetId;
    oddsTarget?: BotOddsTarget;
  }) {
    if (disposed) return;
    cancelPending();
    clockTicker.stop();

    const nextBotId = overrides?.botId ?? state.botId;
    const nextSide = overrides?.sideChoice ?? state.sideChoice;
    const nextTcId = overrides?.timeControlId ?? state.timeControlId;
    const nextMode = overrides?.mode ?? state.mode;
    const nextOddsPresetId = overrides?.oddsPresetId ?? state.oddsPresetId;
    const nextOddsTarget = overrides?.oddsTarget ?? state.oddsTarget;
    const tc = getTimeControl(nextTcId);
    const color = resolvePlayerColor(nextSide, rng);
    const giverColor: 'w' | 'b' =
      nextOddsTarget === 'bot' ? (color === 'w' ? 'b' : 'w') : color;
    const nextStartFen = buildOddsFen(nextOddsPresetId, giverColor);
    board = new Chess(nextStartFen);

    let initialClocks: { w: number; b: number } | null = null;
    lowTimeGuard.reset();
    if (tc.initialMs !== null) {
      initialClocks = { w: tc.initialMs, b: tc.initialMs };
      lowTimeGuard.arm(color, tc.initialMs);
      clockAnchor = {
        snapshot: { ...initialClocks },
        turn: 'w',
        startedAt: performance.now(),
      };
    } else {
      clockAnchor = null;
    }

    emit({
      matchId: randomId(),
      saveError: false,
      botId: nextBotId,
      sideChoice: nextSide,
      timeControlId: nextTcId,
      mode: nextMode,
      oddsPresetId: nextOddsPresetId,
      oddsTarget: nextOddsTarget,
      status: 'playing',
      paused: false,
      activeBotId: nextBotId,
      activeTimeControlId: nextTcId,
      activeMode: nextMode,
      activeOddsPresetId: nextOddsPresetId,
      activeOddsTarget: nextOddsTarget,
      playerColor: color,
      flipped: color === 'b',
      startFen: nextStartFen,
      fen: nextStartFen,
      moves: [],
      botThinking: false,
      hint: null,
      hintLoading: false,
      clocks: initialClocks,
      outcome: null,
      savedGame: null,
    });

    callbacks.sounds?.play('start');
    scheduleClockTimers();
    maybeScheduleBotTurn();
  }

  function playPlayerMove(uci: string): boolean {
    return applyValidatedMove(uci, state.playerColor);
  }

  function takeback(): boolean {
    if (
      disposed ||
      state.status !== 'playing' ||
      state.activeMode !== 'friendly'
    ) {
      return false;
    }
    const pliesToPop = state.turn === state.playerColor ? 2 : 1;
    if (state.moves.length < pliesToPop) return false;

    cancelPending();
    clockTicker.stop();
    callbacks.sounds?.stop();

    for (let ply = 0; ply < pliesToPop; ply++) board.undo();
    const nextMoves = state.moves.slice(0, state.moves.length - pliesToPop);
    const nextFen = board.fen();

    let restoredClocks: { w: number; b: number } | null = null;
    if (state.activeTimeControl.initialMs !== null) {
      const base = nextMoves.at(-1)?.clocksAfter ?? {
        w: state.activeTimeControl.initialMs,
        b: state.activeTimeControl.initialMs,
      };
      restoredClocks = { ...base };
      clockAnchor = {
        snapshot: { ...base },
        turn: state.playerColor,
        startedAt: performance.now(),
      };
    } else {
      clockAnchor = null;
    }

    emit({
      fen: nextFen,
      moves: nextMoves,
      botThinking: false,
      hint: null,
      hintLoading: false,
      clocks: restoredClocks,
    });
    scheduleClockTimers();
    return true;
  }

  function requestHint() {
    if (
      disposed ||
      isOnlineGameActive() ||
      state.status !== 'playing' ||
      state.activeMode !== 'friendly' ||
      state.turn !== state.playerColor
    ) {
      return;
    }
    hintAbort?.abort();
    const gen = generation;
    const controller = new AbortController();
    hintAbort = controller;
    emit({ hintLoading: true });

    const fenAtRequest = state.fen;
    const movesAtRequest = state.moves.map((m) => m.uci);
    void getEngine()
      .evaluate(fenAtRequest, {
        startFen: state.startFen,
        moves: movesAtRequest,
        depth: 12,
        budgetMs: 800,
        signal: controller.signal,
      })
      .then((result) => {
        if (
          disposed ||
          controller.signal.aborted ||
          generation !== gen ||
          state.fen !== fenAtRequest
        ) {
          return;
        }
        const bestUci = result.pv[0];
        if (!bestUci) return;
        const probe = new Chess(fenAtRequest);
        const move = probe.move(parseUciMove(bestUci));
        if (move) {
          emit({
            hint: {
              uci: bestUci,
              san: move.san,
              from: move.from,
              to: move.to,
            },
            hintLoading: false,
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (hintAbort === controller) {
          hintAbort = null;
          if (!disposed && state.hintLoading) emit({ hintLoading: false });
        }
      });
  }

  function resign() {
    if (disposed || state.status !== 'playing') return;
    callbacks.sounds?.play('game-lose');
    triggerHaptic('medium');
    finalizeGame(
      buildBotResignOutcome(state.playerColor, state.activeBot),
      state.moves,
      state.activeBot,
      state.playerColor,
      state.activeTimeControl,
      state.clocks,
    );
  }

  function rematch() {
    if (disposed) return;
    startGame({
      botId: state.activeBot.id,
      sideChoice: state.sideChoice,
      timeControlId: state.activeTimeControl.id,
      mode: state.activeMode,
      oddsPresetId: state.activeOddsPresetId,
      oddsTarget: state.activeOddsTarget,
    });
  }

  function pausePlay() {
    if (disposed || state.status !== 'playing') return;
    cancelPending();
    disposeEngine();
    let pausedClocks = state.clocks;
    if (clockAnchor && state.activeTimeControl.initialMs !== null) {
      pausedClocks = {
        ...clockAnchor.snapshot,
        [clockAnchor.turn]: remainingClockMs(clockAnchor, clockAnchor.turn),
      };
    }
    clockTicker.stop();
    clockAnchor = null;
    lowTimeGuard.reset();
    callbacks.sounds?.stop();
    emit({
      status: 'setup',
      paused: true,
      botThinking: false,
      hintLoading: false,
      clocks: pausedClocks,
    });
  }

  function resumePlay(): boolean {
    if (disposed || !state.paused) return false;
    clockAnchor =
      state.activeTimeControl.initialMs !== null && state.clocks
        ? {
            snapshot: { ...state.clocks },
            turn: state.turn,
            startedAt: performance.now(),
          }
        : null;
    if (state.clocks) {
      lowTimeGuard.arm(state.playerColor, state.clocks[state.playerColor]);
    }
    emit({ status: 'playing', paused: false });
    scheduleClockTimers();
    maybeScheduleBotTurn();
    return true;
  }

  function leavePlay() {
    if (disposed) return;
    cancelPending();
    disposeEngine();
    clockTicker.stop();
    clockAnchor = null;
    lowTimeGuard.reset();
    callbacks.sounds?.stop();
    emit({
      matchId: null,
      saveError: false,
      status: 'setup',
      paused: false,
      startFen: START_FEN,
      fen: START_FEN,
      moves: [],
      botThinking: false,
      hint: null,
      hintLoading: false,
      clocks: null,
      outcome: null,
      savedGame: null,
    });
  }

  function reviewFinishedGame(): boolean {
    const entry = state.savedGame;
    if (disposed || !entry) return false;
    cancelPending();
    disposeEngine();
    clockTicker.stop();
    callbacks.sounds?.stop();
    callbacks.onReviewGame?.(entry);
    return true;
  }

  function handleLockChange() {
    if (disposed) return;
    if (isOnlineGameActive()) {
      cancelPending();
      disposeEngine();
      if (
        state.botThinking ||
        state.hint !== null ||
        state.hintLoading ||
        state.canHint
      ) {
        emit({ botThinking: false, hint: null, hintLoading: false });
      }
    } else {
      emit({});
    }
  }

  let unsubscribeLock = subscribeOnlineGameLock(handleLockChange);

  function mount() {
    unsubscribeLock();
    unsubscribeLock = subscribeOnlineGameLock(handleLockChange);
    handleLockChange();
    const unwatch = watchMatchClock(options.recoverMatches, () => saveMatch());
    return () => {
      unwatch();
      unsubscribeLock();
      cancelPending();
      clockTicker.stop();
      clockAnchor = null;
      disposeEngine();
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    unsubscribeLock();
    cancelPending();
    clockTicker.stop();
    clockAnchor = null;
    disposeEngine();
    listeners.clear();
  }

  return {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    updateCallbacks(next: Pick<UseBotGameOptions, 'sounds' | 'onReviewGame'>) {
      callbacks = next;
    },
    mount,
    setBotId: (botId: string) => emit({ botId }),
    setSideChoice: (sideChoice: BotSideChoice) => emit({ sideChoice }),
    setTimeControlId: (timeControlId: TimeControlId) => emit({ timeControlId }),
    setMode: (mode: BotPlayMode) => emit({ mode }),
    setOddsPresetId: (oddsPresetId: OddsPresetId) => emit({ oddsPresetId }),
    setOddsTarget: (oddsTarget: BotOddsTarget) => emit({ oddsTarget }),
    flipBoard: () => emit({ flipped: !state.flipped }),
    startGame,
    playPlayerMove,
    takeback,
    requestHint,
    resign,
    rematch,
    pausePlay,
    resumePlay,
    leavePlay,
    reviewFinishedGame,
    dispose,
  };
}

export function useBotGame(options: UseBotGameOptions = {}) {
  const [controller] = useState(() => createBotGameController(options));

  useLayoutEffect(() => {
    controller.updateCallbacks({
      sounds: options.sounds,
      onReviewGame: options.onReviewGame,
    });
  });

  useEffect(() => controller.mount(), [controller]);

  const state = useSyncExternalStore(controller.subscribe, controller.getState);

  return {
    ...state,
    getState: controller.getState,
    setBotId: controller.setBotId,
    setSideChoice: controller.setSideChoice,
    setTimeControlId: controller.setTimeControlId,
    setMode: controller.setMode,
    setOddsPresetId: controller.setOddsPresetId,
    setOddsTarget: controller.setOddsTarget,
    flipBoard: controller.flipBoard,
    startGame: controller.startGame,
    playPlayerMove: controller.playPlayerMove,
    takeback: controller.takeback,
    requestHint: controller.requestHint,
    resign: controller.resign,
    rematch: controller.rematch,
    pausePlay: controller.pausePlay,
    resumePlay: controller.resumePlay,
    leavePlay: controller.leavePlay,
    reviewFinishedGame: controller.reviewFinishedGame,
  };
}

export type BotGameControl = ReturnType<typeof useBotGame>;
export type PlayBotsStep = 'pick' | 'options';
