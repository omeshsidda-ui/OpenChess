import { Chess } from 'chess.js';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { createEngine } from '@openchess/engine-uci';
import type { useBoardSounds } from '@/shared/board/boardSounds';
import { db, type ImportedGame } from '@/shared/data';
import {
  isOnlineGameActive,
  subscribeOnlineGameLock,
} from '@/features/play-online/lichess';
import {
  START_FEN,
  createClockTicker,
  formatPgnDate,
  remainingClockMs,
  type ClockAnchor,
  type MoveLogEntry,
} from '@/shared/board/playGameShared';
import {
  createMatchRecovery,
  replayLocalMatch,
  saveLocalResult,
  validMatchClocks,
  watchMatchClock,
} from '@/shared/board/localMatchRecovery';
import { randomId } from '@/shared/lib/randomId';
import {
  BOT_PRESETS,
  TIME_CONTROLS,
  getBotPreset,
  getTimeControl,
  parseUciMove,
  randomBotDelayMs,
  selectBotMove,
  type BotEngine,
  type BotPreset,
  type OpeningIndex,
  type TimeControlId,
  type TimeControlPreset,
} from './bots';

type BotSideChoice = 'white' | 'random' | 'black';
type BotPlayMode = 'friendly' | 'challenge';
type BotGameStatus = 'setup' | 'playing' | 'gameover';
type BotGameEndReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient'
  | 'threefold'
  | 'fifty-move'
  | 'resign'
  | 'timeout';

interface BotGameOutcome {
  result: '1-0' | '0-1' | '1/2-1/2';
  winner: 'w' | 'b' | null;
  reason: BotGameEndReason;
  termination: string;
  message: string;
}

export type BotMoveEntry = MoveLogEntry;

interface BotHint {
  uci: string;
  san: string;
  from: string;
  to: string;
}

export interface UseBotGameOptions {
  sounds?: Pick<
    ReturnType<typeof useBoardSounds>,
    'play' | 'playMove' | 'stop'
  >;
  onReviewGame?: (game: ImportedGame) => void;
  createEngine?: () => BotEngine;
  saveGame?: (game: ImportedGame) => Promise<unknown>;
  openingBook?: OpeningIndex | null;
  rng?: () => number;
  recoverMatches?: boolean;
}

export interface BotGameState {
  matchId: string | null;
  saveError: boolean;
  botId: string;
  selectedBot: BotPreset;
  sideChoice: BotSideChoice;
  timeControlId: TimeControlId;
  mode: BotPlayMode;

  status: BotGameStatus;
  paused: boolean;
  canContinue: boolean;
  activeBot: BotPreset;
  activeTimeControl: TimeControlPreset;
  activeMode: BotPlayMode;
  playerColor: 'w' | 'b';
  flipped: boolean;
  fen: string;
  moves: readonly BotMoveEntry[];
  turn: 'w' | 'b';
  botThinking: boolean;
  hint: BotHint | null;
  hintLoading: boolean;
  clocks: { w: number; b: number } | null;
  outcome: BotGameOutcome | null;
  savedGame: ImportedGame | null;
  canTakeback: boolean;
  canHint: boolean;
}

interface RawBotState {
  matchId: string | null;
  saveError: boolean;
  botId: string;
  sideChoice: BotSideChoice;
  timeControlId: TimeControlId;
  mode: BotPlayMode;
  status: BotGameStatus;
  paused: boolean;
  activeBotId: string;
  activeTimeControlId: TimeControlId;
  activeMode: BotPlayMode;
  playerColor: 'w' | 'b';
  flipped: boolean;
  fen: string;
  moves: readonly BotMoveEntry[];
  botThinking: boolean;
  hint: BotHint | null;
  hintLoading: boolean;
  clocks: { w: number; b: number } | null;
  outcome: BotGameOutcome | null;
  savedGame: ImportedGame | null;
}

type BotMatch = Pick<
  RawBotState,
  | 'matchId'
  | 'sideChoice'
  | 'activeBotId'
  | 'activeTimeControlId'
  | 'activeMode'
  | 'playerColor'
  | 'flipped'
  | 'moves'
  | 'clocks'
>;

function restoreBotMatch(
  snapshot: Partial<BotMatch> | null,
): { board: Chess; state: Partial<RawBotState> } | undefined {
  if (!snapshot) return undefined;
  const {
    matchId,
    sideChoice,
    activeBotId,
    activeTimeControlId,
    activeMode,
    playerColor,
    flipped,
    clocks,
  } = snapshot;
  const time = TIME_CONTROLS.find(
    (preset) => preset.id === activeTimeControlId,
  );
  if (
    typeof matchId !== 'string' ||
    !BOT_PRESETS.some((bot) => bot.id === activeBotId) ||
    !time ||
    (sideChoice !== 'white' &&
      sideChoice !== 'black' &&
      sideChoice !== 'random') ||
    (activeMode !== 'friendly' && activeMode !== 'challenge') ||
    (playerColor !== 'w' && playerColor !== 'b') ||
    typeof flipped !== 'boolean' ||
    !validMatchClocks(clocks, time.initialMs !== null)
  )
    return undefined;
  const replay = replayLocalMatch(
    START_FEN,
    snapshot.moves,
    time.initialMs !== null,
  );
  if (!replay || replay.board.isGameOver()) return undefined;
  return {
    board: replay.board,
    state: {
      matchId,
      sideChoice,
      activeBotId,
      botId: activeBotId,
      activeTimeControlId: time.id,
      timeControlId: time.id,
      activeMode,
      mode: activeMode,
      playerColor,
      flipped,
      clocks,
      fen: replay.board.fen(),
      moves: replay.history,
      paused: true,
    },
  };
}

function resolvePlayerColor(
  choice: BotSideChoice,
  rng: () => number,
): 'w' | 'b' {
  if (choice === 'white') return 'w';
  if (choice === 'black') return 'b';
  return rng() < 0.5 ? 'w' : 'b';
}

function buildBotPgn({
  moves,
  bot,
  playerColor,
  timeControl,
  outcome,
  date = new Date(),
}: {
  moves: readonly BotMoveEntry[];
  bot: BotPreset;
  playerColor: 'w' | 'b';
  timeControl: TimeControlPreset;
  outcome: BotGameOutcome;
  date?: Date;
}): string {
  const chess = new Chess();
  for (const entry of moves) {
    chess.move(parseUciMove(entry.uci));
  }
  const botLabel = `${bot.name} (${bot.elo})`;
  const whiteName = playerColor === 'w' ? 'You' : botLabel;
  const blackName = playerColor === 'b' ? 'You' : botLabel;
  chess.setHeader('Event', `Play vs ${bot.name}`);
  chess.setHeader('Site', 'OpenChess');
  chess.setHeader('Date', formatPgnDate(date));
  chess.setHeader('White', whiteName);
  chess.setHeader('Black', blackName);
  chess.setHeader('Result', outcome.result);
  if (playerColor === 'w') chess.setHeader('BlackElo', String(bot.elo));
  else chess.setHeader('WhiteElo', String(bot.elo));
  chess.setHeader('TimeControl', timeControl.pgn);
  chess.setHeader('Termination', outcome.termination);
  return chess.pgn();
}

function detectBoardOutcome(
  chess: Chess,
  playerColor: 'w' | 'b',
  bot: BotPreset,
): BotGameOutcome | null {
  if (!chess.isGameOver()) return null;
  if (chess.isCheckmate()) {
    const winner: 'w' | 'b' = chess.turn() === 'w' ? 'b' : 'w';
    const result = winner === 'w' ? '1-0' : '0-1';
    return {
      result,
      winner,
      reason: 'checkmate',
      termination: 'Checkmate',
      message:
        winner === playerColor
          ? `You defeated ${bot.name} by checkmate!`
          : `${bot.name} won by checkmate.`,
    };
  }
  if (chess.isStalemate()) {
    return {
      result: '1/2-1/2',
      winner: null,
      reason: 'stalemate',
      termination: 'Stalemate',
      message: 'Draw by stalemate.',
    };
  }
  if (chess.isInsufficientMaterial()) {
    return {
      result: '1/2-1/2',
      winner: null,
      reason: 'insufficient',
      termination: 'Insufficient material',
      message: 'Draw by insufficient material.',
    };
  }
  if (chess.isThreefoldRepetition()) {
    return {
      result: '1/2-1/2',
      winner: null,
      reason: 'threefold',
      termination: 'Threefold repetition',
      message: 'Draw by threefold repetition.',
    };
  }
  return {
    result: '1/2-1/2',
    winner: null,
    reason: 'fifty-move',
    termination: 'Fifty-move rule',
    message: 'Draw by the fifty-move rule.',
  };
}

export function formatClockMs(ms: number): string {
  const clamped = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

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

  const recovery = createMatchRecovery<BotMatch>('bot', options.recoverMatches);
  const restored = restoreBotMatch(recovery.read());
  let board = restored?.board ?? new Chess();
  let rawState: RawBotState = {
    matchId: null,
    saveError: false,
    botId: 'pip',
    sideChoice: 'white',
    timeControlId: '10+0',
    mode: 'friendly',
    status: 'setup',
    paused: false,
    activeBotId: 'pip',
    activeTimeControlId: '10+0',
    activeMode: 'friendly',
    playerColor: 'w',
    flipped: false,
    fen: START_FEN,
    moves: [],
    botThinking: false,
    hint: null,
    hintLoading: false,
    clocks: null,
    outcome: null,
    savedGame: null,
    ...restored?.state,
  };

  const listeners = new Set<() => void>();

  function buildState(raw: RawBotState): BotGameState {
    const turn: 'w' | 'b' = raw.fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const playerMoveCount = raw.moves.filter(
      (m) => (m.ply % 2 === 1 ? 'w' : 'b') === raw.playerColor,
    ).length;
    return {
      matchId: raw.matchId,
      saveError: raw.saveError,
      botId: raw.botId,
      selectedBot: getBotPreset(raw.botId),
      sideChoice: raw.sideChoice,
      timeControlId: raw.timeControlId,
      mode: raw.mode,
      status: raw.status,
      paused: raw.paused,
      canContinue: raw.status === 'setup' && raw.paused,
      activeBot: getBotPreset(raw.activeBotId),
      activeTimeControl: getTimeControl(raw.activeTimeControlId),
      activeMode: raw.activeMode,
      playerColor: raw.playerColor,
      flipped: raw.flipped,
      fen: raw.fen,
      moves: raw.moves,
      turn,
      botThinking: raw.botThinking,
      hint: raw.hint,
      hintLoading: raw.hintLoading,
      clocks: raw.clocks,
      outcome: raw.outcome,
      savedGame: raw.savedGame,
      canTakeback:
        raw.activeMode === 'friendly' &&
        raw.status === 'playing' &&
        playerMoveCount >= 1,
      canHint:
        !isOnlineGameActive() &&
        raw.activeMode === 'friendly' &&
        raw.status === 'playing' &&
        turn === raw.playerColor,
    };
  }

  let state: BotGameState = buildState(rawState);

  function saveMatch(newMatch = false) {
    if (state.status !== 'playing' && !state.canContinue) return;
    const {
      matchId,
      sideChoice,
      activeBotId,
      activeTimeControlId,
      activeMode,
      playerColor,
      flipped,
      moves,
    } = rawState;
    const clocks = clockAnchor
      ? {
          ...clockAnchor.snapshot,
          [clockAnchor.turn]: remainingClockMs(clockAnchor),
        }
      : state.clocks;
    recovery.save(
      {
        matchId,
        sideChoice,
        activeBotId,
        activeTimeControlId,
        activeMode,
        playerColor,
        flipped,
        moves,
        clocks,
      },
      newMatch,
    );
  }

  function emit(patch: Partial<RawBotState>) {
    if (disposed) return;
    rawState = { ...rawState, ...patch };
    state = buildState(rawState);
    if (patch.status === 'gameover' || patch.matchId === null) recovery.clear();
    else if (patch.status || patch.moves || patch.flipped !== undefined) {
      saveMatch(typeof patch.matchId === 'string');
    }
    for (const listener of listeners) listener();
  }

  const clockTicker = createClockTicker({
    onTick: (clocks) => {
      if (!clockAnchor || state.status !== 'playing') return;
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
    if (botAbort) {
      botAbort.abort();
      botAbort = null;
    }
    if (hintAbort) {
      hintAbort.abort();
      hintAbort = null;
    }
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

    const pgn = buildBotPgn({
      moves: finalMoves,
      bot: gameBot,
      playerColor: gamePlayerColor,
      timeControl: gameTimeControl,
      outcome: finalOutcome,
    });
    const botLabel = `${gameBot.name} (${gameBot.elo})`;
    const entry: ImportedGame = {
      id: `bot-${randomId()}`,
      source: 'bot',
      pgn,
      white: gamePlayerColor === 'w' ? 'You' : botLabel,
      black: gamePlayerColor === 'b' ? 'You' : botLabel,
      result: finalOutcome.result,
      playedAt: new Date().toISOString(),
      timeControl:
        gameTimeControl.pgn !== '-' ? gameTimeControl.pgn : undefined,
      savedAt: Date.now(),
    };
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
    const winner: 'w' | 'b' = flaggedSide === 'w' ? 'b' : 'w';
    const result = winner === 'w' ? '1-0' : '0-1';
    const finalClocks = clockAnchor
      ? { ...clockAnchor.snapshot, [flaggedSide]: 0 }
      : state.clocks;
    callbacks.sounds?.play('game-end');
    finalizeGame(
      {
        result,
        winner,
        reason: 'timeout',
        termination: 'Time forfeit',
        message:
          winner === state.playerColor
            ? `${state.activeBot.name} ran out of time!`
            : 'You ran out of time.',
      },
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
      startFen: START_FEN,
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
        const elapsed = performance.now() - startedAt;
        const waitMs = Math.max(0, delayTarget - elapsed);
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
      const elapsed = Math.max(0, now - clockAnchor.startedAt);
      const remaining = clockAnchor.snapshot[expectedSide] - elapsed;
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

    if (hintAbort) {
      hintAbort.abort();
      hintAbort = null;
    }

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

    callbacks.sounds?.playMove(played.san, nextFen, Boolean(boardOutcome));

    if (boardOutcome) {
      emit({
        fen: nextFen,
        moves: nextMoves,
        clocks: nextClocks,
        hint: null,
        hintLoading: false,
      });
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

    emit({
      fen: nextFen,
      moves: nextMoves,
      clocks: nextClocks,
      hint: null,
      hintLoading: false,
    });
    scheduleClockTimers();
    maybeScheduleBotTurn();
    return true;
  }

  function startGame(overrides?: {
    botId?: string;
    sideChoice?: BotSideChoice;
    timeControlId?: TimeControlId;
    mode?: BotPlayMode;
  }) {
    if (disposed) return;
    cancelPending();
    clockTicker.stop();

    board = new Chess();
    const nextBotId = overrides?.botId ?? state.botId;
    const nextSide = overrides?.sideChoice ?? state.sideChoice;
    const nextTcId = overrides?.timeControlId ?? state.timeControlId;
    const nextMode = overrides?.mode ?? state.mode;
    const tc = getTimeControl(nextTcId);
    const color = resolvePlayerColor(nextSide, rng);

    let initialClocks: { w: number; b: number } | null = null;
    if (tc.initialMs !== null) {
      initialClocks = { w: tc.initialMs, b: tc.initialMs };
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
      status: 'playing',
      paused: false,
      activeBotId: nextBotId,
      activeTimeControlId: nextTcId,
      activeMode: nextMode,
      playerColor: color,
      flipped: color === 'b',
      fen: START_FEN,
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
    if (hintAbort) {
      hintAbort.abort();
      hintAbort = null;
    }
    const gen = generation;
    const controller = new AbortController();
    hintAbort = controller;
    emit({ hintLoading: true });

    const fenAtRequest = state.fen;
    const movesAtRequest = state.moves.map((m) => m.uci);
    void getEngine()
      .evaluate(fenAtRequest, {
        startFen: START_FEN,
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
        const board = new Chess(fenAtRequest);
        const move = board.move(parseUciMove(bestUci));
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
    const winner: 'w' | 'b' = state.playerColor === 'w' ? 'b' : 'w';
    const result = winner === 'w' ? '1-0' : '0-1';
    callbacks.sounds?.play('game-end');
    finalizeGame(
      {
        result,
        winner,
        reason: 'resign',
        termination: 'Resignation',
        message: `You resigned. ${state.activeBot.name} wins.`,
      },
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
    });
  }

  function pausePlay() {
    if (disposed || state.status !== 'playing') return;
    cancelPending();
    disposeEngine();
    let pausedClocks = state.clocks;
    if (clockAnchor && state.activeTimeControl.initialMs !== null) {
      const remaining = remainingClockMs(clockAnchor, clockAnchor.turn);
      pausedClocks = {
        ...clockAnchor.snapshot,
        [clockAnchor.turn]: remaining,
      };
    }
    clockTicker.stop();
    clockAnchor = null;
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
    if (state.activeTimeControl.initialMs !== null && state.clocks) {
      clockAnchor = {
        snapshot: { ...state.clocks },
        turn: state.turn,
        startedAt: performance.now(),
      };
    } else {
      clockAnchor = null;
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
    callbacks.sounds?.stop();
    emit({
      matchId: null,
      saveError: false,
      status: 'setup',
      paused: false,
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
  const controllerRef = useRef<ReturnType<
    typeof createBotGameController
  > | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = createBotGameController(options);
  }
  const controller = controllerRef.current;

  controller.updateCallbacks({
    sounds: options.sounds,
    onReviewGame: options.onReviewGame,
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
