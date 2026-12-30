import { Chess, type Color } from 'chess.js';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createEngine } from '@openchess/engine-uci';
import {
  isOnlineGameActive,
  subscribeOnlineGameLock,
} from '@/shared/lib/onlineGameLock';
import { db, type ImportedGame } from '@/shared/data';
import type { BoardSoundsApi } from '@/shared/board/boardSounds';
import {
  START_FEN,
  createClockTicker,
  createLowTimeGuard,
  formatPgnDate,
  parseUciMove,
  remainingClockMs,
  type ChessEngineAdapter,
  type ClockAnchor,
  type MoveLogEntry,
} from '@/shared/board/playGameShared';
import { hapticForMove, triggerHaptic } from '@/shared/lib/nativeMotion';
import {
  createMatchRecovery,
  replayLocalMatch,
  saveLocalResult,
  validMatchClocks,
  watchMatchClock,
} from '@/shared/board/localMatchRecovery';
import { randomId } from '@/shared/lib/randomId';
import {
  detectPassAndPlayOutcome,
  flipModes,
  gameOutcome,
  otherSide,
  timePresets,
  type FlipMode,
  type Outcome,
} from './passAndPlay';

const defaults = {
  white: 'White',
  black: 'Black',
  fen: START_FEN,
  timeId: 'untimed',
  flipMode: 'auto-animated' as FlipMode,
  hints: false,
};
export type PassAndPlaySettings = typeof defaults;

type State = {
  matchId: string | null;
  round: number;
  settings: PassAndPlaySettings;
  status: 'setup' | 'playing' | 'gameover';
  canContinue: boolean;
  fen: string;
  turn: Color;
  moves: MoveLogEntry[];
  clocks: ClockAnchor['snapshot'] | null;
  flipped: boolean;
  outcome: Outcome | null;
  entry: ImportedGame | null;
  saveError: boolean;
  hint?: string;
  hintLoading: boolean;
};

type Options = {
  sounds?: BoardSoundsApi;
  onReviewGame?: (entry: ImportedGame) => void;
  createEngine?: () => ChessEngineAdapter;
  saveGame?: (entry: ImportedGame) => Promise<unknown>;
  recoverMatches?: boolean;
};

const cleanName = (name: string, fallback: string) =>
  name
    .replace(/["\\\r\n]/g, '')
    .trim()
    .slice(0, 24) || fallback;

type PassMatch = Pick<
  State,
  'matchId' | 'settings' | 'moves' | 'clocks' | 'flipped'
>;

function restorePassMatch(snapshot: Partial<PassMatch> | null) {
  if (!snapshot) return null;
  const { matchId, settings, clocks, flipped, moves } = snapshot;
  const time = timePresets.find((preset) => preset.id === settings?.timeId);
  if (
    typeof matchId !== 'string' ||
    !settings ||
    !time ||
    typeof settings.fen !== 'string' ||
    typeof settings.white !== 'string' ||
    typeof settings.black !== 'string' ||
    !Object.hasOwn(flipModes, settings.flipMode) ||
    typeof settings.hints !== 'boolean' ||
    typeof flipped !== 'boolean' ||
    !validMatchClocks(clocks, time.initialMs !== null)
  )
    return null;
  const replay = replayLocalMatch(settings.fen, moves, time.initialMs !== null);
  if (!replay || replay.board.isGameOver()) return null;
  return { matchId, settings, clocks, flipped, time, ...replay };
}

export function createPassAndPlayController(options: Options = {}) {
  const listeners = new Set<() => void>();
  const initial: State = {
    matchId: null,
    round: 0,
    settings: defaults,
    status: 'setup',
    canContinue: false,
    fen: START_FEN,
    turn: 'w',
    moves: [],
    clocks: null,
    flipped: false,
    outcome: null,
    entry: null,
    saveError: false,
    hintLoading: false,
  };
  const recovery = createMatchRecovery<PassMatch>(
    'pass-and-play',
    options.recoverMatches,
  );
  const restored = restorePassMatch(recovery.read());
  let chess = restored?.board ?? new Chess();
  let anchor: ClockAnchor | null = null;
  const lowTimeGuard = createLowTimeGuard(10_000, 10_500);
  let time = restored?.time ?? timePresets[0];
  let state: State = restored
    ? {
        ...initial,
        matchId: restored.matchId,
        settings: restored.settings,
        moves: restored.history,
        clocks: restored.clocks,
        flipped: restored.flipped,
        canContinue: true,
        fen: chess.fen(),
        turn: chess.turn(),
      }
    : initial;
  let engine: ChessEngineAdapter | undefined;
  let hintRequest: AbortController | undefined;
  let callbacks = options;
  const save =
    options.saveGame ?? ((entry: ImportedGame) => db.games.put(entry));

  function saveMatch(newMatch = false, clocks = currentClocks()) {
    if (state.status !== 'playing' && !state.canContinue) return;
    const { matchId, settings, moves, flipped } = state;
    recovery.save({ matchId, settings, moves, clocks, flipped }, newMatch);
  }

  function emit(patch: Partial<State>) {
    state = { ...state, ...patch };
    if (patch.status === 'gameover' || patch.matchId === null) recovery.clear();
    else if (patch.status || patch.moves || patch.flipped !== undefined) {
      // Move and setup updates supply the next clock before the ticker is re-anchored.
      saveMatch(
        typeof patch.matchId === 'string',
        patch.clocks === undefined ? currentClocks() : patch.clocks,
      );
    }
    listeners.forEach((listener) => listener());
  }

  function cancelHint() {
    hintRequest?.abort();
    hintRequest = undefined;
  }

  function disposeEngine() {
    engine?.dispose();
    engine = undefined;
  }

  function syncOnlineLock() {
    if (!isOnlineGameActive()) return;
    cancelHint();
    disposeEngine();
    if (state.hint || state.hintLoading)
      emit({ hint: undefined, hintLoading: false });
  }

  function currentClocks() {
    return anchor
      ? { ...anchor.snapshot, [anchor.turn]: remainingClockMs(anchor) }
      : state.clocks;
  }

  const ticker = createClockTicker({
    onTick: (clocks) => {
      if (anchor && lowTimeGuard.check(anchor.turn, clocks[anchor.turn])) {
        callbacks.sounds?.play('low-time');
        triggerHaptic('warning');
      }
      emit({ clocks });
    },
    onTimeout: (side) => endForSide(side, 'timeout', 'Timeout'),
  });

  function startClock(clocks: State['clocks']) {
    anchor = clocks && {
      snapshot: clocks,
      turn: chess.turn(),
      startedAt: performance.now(),
    };
    ticker.start(anchor);
  }

  function stopClock() {
    ticker.stop();
    anchor = null;
  }

  function finish(
    outcome: Outcome,
    clocks: State['clocks'],
    moves = state.moves,
  ) {
    stopClock();
    cancelHint();
    disposeEngine();
    const { white, black } = state.settings;
    const now = new Date();
    let entry: ImportedGame | null = null;
    if (moves.length) {
      const tags = {
        Event: 'Pass & Play',
        Site: 'OpenChess',
        Date: formatPgnDate(now),
        White: white,
        Black: black,
        Result: outcome.result,
        TimeControl: time.pgn,
        Termination: outcome.termination,
      };
      for (const [key, value] of Object.entries(tags))
        chess.setHeader(key, value);
      entry = {
        id: `pass-and-play-${randomId()}`,
        source: 'pass-and-play',
        white,
        black,
        result: outcome.result,
        pgn: chess.pgn(),
        savedAt: now.getTime(),
        playedAt: now.toISOString(),
        timeControl: time.pgn !== '-' ? time.pgn : undefined,
      };
      const savedEntry = entry;
      void saveLocalResult(savedEntry, save, options.recoverMatches).catch(
        () => {
          if (state.entry === savedEntry) emit({ saveError: true });
        },
      );
    }
    emit({
      status: 'gameover',
      outcome,
      entry,
      clocks,
      moves,
      fen: chess.fen(),
      turn: chess.turn(),
      flipped: moves === state.moves ? state.flipped : orientForTurn(),
      hint: undefined,
      hintLoading: false,
    });
  }

  function endForSide(
    side: Color,
    reason: 'resign' | 'timeout',
    termination: string,
  ) {
    if (state.status !== 'playing') return;
    callbacks.sounds?.play('game-win');
    triggerHaptic('celebrate');
    const clocks = currentClocks();
    if (reason === 'timeout' && clocks) clocks[side] = 0;
    finish(
      gameOutcome(
        otherSide(side),
        reason,
        termination,
        state.settings.white,
        state.settings.black,
      ),
      clocks,
    );
  }

  function checkFlag(clocks: State['clocks']) {
    if (clocks?.[state.turn] !== 0) return false;
    endForSide(state.turn, 'timeout', 'Timeout');
    return true;
  }

  function startGame(settings: PassAndPlaySettings) {
    let board: Chess;
    try {
      board = new Chess(settings.fen);
    } catch {
      return false;
    }
    stopClock();
    cancelHint();
    chess = board;
    time =
      timePresets.find(({ id }) => id === settings.timeId) ?? timePresets[0];
    const clocks =
      time.initialMs === null ? null : { w: time.initialMs, b: time.initialMs };
    lowTimeGuard.reset();
    if (clocks) {
      lowTimeGuard.arm('w', clocks.w);
      lowTimeGuard.arm('b', clocks.b);
    }
    const white = cleanName(settings.white, 'White');
    const black = cleanName(settings.black, 'Black');
    emit({
      ...initial,
      matchId: randomId(),
      round: state.round + 1,
      settings: {
        ...settings,
        fen: chess.fen(),
        timeId: time.id,
        white,
        black,
      },
      status: 'playing',
      fen: chess.fen(),
      turn: chess.turn(),
      flipped: settings.flipMode.startsWith('auto-') && chess.turn() === 'b',
      clocks,
    });
    const outcome = detectPassAndPlayOutcome(chess, white, black);
    if (outcome) finish(outcome, clocks);
    else {
      callbacks.sounds?.play('start');
      startClock(clocks);
    }
    return true;
  }

  function orientForTurn() {
    return state.settings.flipMode.startsWith('auto-')
      ? chess.turn() === 'b'
      : state.flipped;
  }

  function playMove(uci: string) {
    if (state.status !== 'playing') return false;
    const clocks = currentClocks();
    if (checkFlag(clocks)) return false;
    let move;
    try {
      move = chess.move(parseUciMove(uci));
    } catch {
      return false;
    }
    if (clocks) clocks[move.color] += time.incrementMs;
    cancelHint();
    const fen = chess.fen();
    const ply = state.moves.length + 1;
    const moves = [
      ...state.moves,
      {
        id: `${ply}-${uci}`,
        ply,
        san: move.san,
        uci,
        fen,
        clocksAfter: clocks ?? undefined,
      },
    ];
    const outcome = detectPassAndPlayOutcome(
      chess,
      state.settings.white,
      state.settings.black,
    );
    const outcomeKind = outcome ? (outcome.winner ? 'win' : 'draw') : undefined;
    callbacks.sounds?.playMove(
      move.san,
      fen,
      Boolean(outcome),
      outcomeKind ? { outcome: outcomeKind } : undefined,
    );
    triggerHaptic(hapticForMove(move.san, outcomeKind));
    if (outcome) finish(outcome, clocks, moves);
    else {
      emit({
        fen,
        moves,
        clocks,
        turn: chess.turn(),
        flipped: orientForTurn(),
        hint: undefined,
        hintLoading: false,
      });
      startClock(clocks);
    }
    return true;
  }

  function takeback() {
    if (
      state.status !== 'playing' ||
      !state.moves.length ||
      checkFlag(currentClocks())
    )
      return;
    chess.undo();
    cancelHint();
    const moves = state.moves.slice(0, -1);
    const clocks =
      moves.at(-1)?.clocksAfter ??
      (time.initialMs === null
        ? null
        : { w: time.initialMs, b: time.initialMs });
    emit({
      moves,
      clocks,
      fen: chess.fen(),
      turn: chess.turn(),
      flipped: orientForTurn(),
      hint: undefined,
      hintLoading: false,
    });
    startClock(clocks);
  }

  async function requestHint() {
    if (
      !state.settings.hints ||
      state.status !== 'playing' ||
      isOnlineGameActive() ||
      hintRequest
    )
      return;
    const request = new AbortController();
    hintRequest = request;
    emit({ hintLoading: true });
    try {
      engine ??= (options.createEngine ?? createEngine)();
      const {
        pv: [uci],
      } = await engine.evaluate(state.fen, {
        startFen: state.settings.fen,
        moves: state.moves.map((move) => move.uci),
        depth: 12,
        budgetMs: 800,
        signal: request.signal,
      });
      if (
        !request.signal.aborted &&
        !isOnlineGameActive() &&
        chess.moves({ verbose: true }).some((move) => move.lan === uci)
      ) {
        emit({ hint: uci });
      }
    } catch {
      // Hints are optional and may be cancelled or unavailable.
    } finally {
      if (hintRequest === request) {
        hintRequest = undefined;
        disposeEngine();
        emit({ hintLoading: false });
      }
    }
  }

  function pausePlay() {
    if (state.status !== 'playing') return;
    const clocks = currentClocks();
    if (checkFlag(clocks)) return;
    stopClock();
    cancelHint();
    disposeEngine();
    callbacks.sounds?.stop();
    emit({
      status: 'setup',
      canContinue: true,
      clocks,
      hint: undefined,
      hintLoading: false,
    });
  }

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    mount() {
      const unsubscribe = subscribeOnlineGameLock(syncOnlineLock);
      syncOnlineLock();
      const unwatch = watchMatchClock(options.recoverMatches, () =>
        saveMatch(),
      );
      return () => {
        unwatch();
        unsubscribe();
        pausePlay();
        stopClock();
        cancelHint();
        disposeEngine();
      };
    },
    updateCallbacks(next: Options) {
      callbacks = next;
    },
    startGame,
    playMove,
    takeback,
    requestHint,
    pausePlay,
    resumePlay() {
      if (!state.canContinue) return false;
      if (state.clocks) {
        lowTimeGuard.arm('w', state.clocks.w);
        lowTimeGuard.arm('b', state.clocks.b);
      }
      emit({ status: 'playing', canContinue: false });
      startClock(state.clocks);
      return true;
    },
    leavePlay() {
      stopClock();
      lowTimeGuard.reset();
      cancelHint();
      disposeEngine();
      callbacks.sounds?.stop();
      emit({
        ...initial,
        round: state.round,
        hint: undefined,
        settings: state.settings,
      });
    },
    resign(side: Color) {
      if (!checkFlag(currentClocks()))
        endForSide(side, 'resign', 'Resignation');
    },
    agreeDraw() {
      const clocks = currentClocks();
      if (state.status !== 'playing' || checkFlag(clocks)) return;
      callbacks.sounds?.play('game-end');
      triggerHaptic('medium');
      finish(
        gameOutcome(
          null,
          'agreement',
          'Agreement',
          state.settings.white,
          state.settings.black,
        ),
        clocks,
      );
    },
    flipBoard() {
      emit({ flipped: !state.flipped });
    },
    rematch(swap = false) {
      const settings = state.settings;
      startGame(
        swap
          ? { ...settings, white: settings.black, black: settings.white }
          : settings,
      );
    },
    reviewFinishedGame() {
      if (state.entry) {
        disposeEngine();
        callbacks.onReviewGame?.(state.entry);
      }
    },
  };
}

export function usePassAndPlay(options: Options) {
  const [controller] = useState(() => createPassAndPlayController(options));
  controller.updateCallbacks(options);
  useEffect(() => controller.mount(), [controller]);
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  return { ...state, ...controller };
}

export type PassAndPlayControl = ReturnType<typeof usePassAndPlay>;
