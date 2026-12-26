import { Chess } from 'chess.js';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { useBoardSounds } from '@/shared/board/boardSounds';
import { parseUciMove } from '@/features/bots/bots';
import { db, type ImportedGame } from '@/shared/data';
import {
  START_FEN,
  createClockTicker,
  formatPgnDate,
  type ClockAnchor as BaseClockAnchor,
  type MoveLogEntry,
} from '@/shared/board/playGameShared';
import {
  LICHESS_ORIGIN,
  LichessApiError,
  acceptChallenge,
  abortBoardGame,
  cancelChallenge,
  claimBoardVictory,
  createOpenChallenge,
  createSeek,
  createUserChallenge,
  declineChallenge,
  makeBoardMove,
  resignBoardGame,
  respondDrawOffer,
  setOnlineGameLock,
  streamEvents,
  streamGame,
  type ChallengeClockParams,
  type CreateSeekParams,
  type DeclineChallengeReason,
  type LichessAccountEvent,
  type LichessChallenge,
  type LichessGameFullEvent,
  type LichessGamePlayer,
  type LichessGameStateEvent,
  type LichessGameStatus,
  type LichessGameStreamEvent,
} from './lichess';

type OnlineGameStatus =
  'idle' | 'seeking' | 'challenging' | 'playing' | 'gameover';

type OnlineMoveEntry = MoveLogEntry;

export interface LichessPlayerSummary {
  id?: string;
  name: string;
  title?: string;
  rating?: number;
  provisional?: boolean;
}

interface OnlineTimeControl {
  initialMs: number;
  incrementMs: number;
  pgn: string;
  label: string;
}

interface OnlineGameOutcome {
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  winner: 'w' | 'b' | null;
  reason: LichessGameStatus;
  termination: string;
  message: string;
}

interface OnlineAntiCheatPolicy {
  onlineGameActive: boolean;
  engineDisabled: boolean;
  evalBarDisabled: boolean;
  hintsDisabled: boolean;
  arrowsDisabled: boolean;
}

interface OpenChallengeLink {
  id: string;
  url: string;
  urlWhite?: string;
  urlBlack?: string;
}

export interface LichessGameState {
  status: OnlineGameStatus;
  onlineGameActive: boolean;
  antiCheat: OnlineAntiCheatPolicy;
  gameId: string | null;
  gameUrl: string | null;
  gameReady: boolean;
  rated: boolean;
  speed: string | null;
  timeControl: OnlineTimeControl | null;
  playerColor: 'w' | 'b';
  flipped: boolean;
  whitePlayer: LichessPlayerSummary | null;
  blackPlayer: LichessPlayerSummary | null;
  initialFen: string;
  fen: string;
  moves: readonly OnlineMoveEntry[];
  turn: 'w' | 'b';
  pendingMoveUci: string | null;
  moveRollbackCount: number;
  clocks: { w: number; b: number } | null;
  drawOffer: { by: 'w' | 'b' } | null;
  opponentGone: { gone: boolean; claimWinInSeconds?: number } | null;
  canAbort: boolean;
  canResign: boolean;
  outcome: OnlineGameOutcome | null;
  savedGame: ImportedGame | null;
  openChallenge: OpenChallengeLink | null;
  outgoingChallenge: LichessChallenge | null;
  incomingChallenges: readonly LichessChallenge[];
  reconnecting: boolean;
  error: string | null;
}

export interface UseLichessGameOptions {
  token?: string | null;
  username?: string | null;
  sounds?: Pick<
    ReturnType<typeof useBoardSounds>,
    'play' | 'playMove' | 'stop'
  >;
  onReviewGame?: (game: ImportedGame) => void;
  saveGame?: (game: ImportedGame) => Promise<unknown>;
  fetchFn?: typeof fetch;
  onOnlineGameActiveChange?: (active: boolean) => void;
  onUnauthorized?: () => void;
  streamBaseBackoffMs?: number;
  streamMaxBackoffMs?: number;
}

interface RawLichessGameState {
  status: OnlineGameStatus;
  gameId: string | null;
  rated: boolean;
  speed: string | null;
  timeControl: OnlineTimeControl | null;
  playerColor: 'w' | 'b';
  flipped: boolean;
  whitePlayer: LichessPlayerSummary | null;
  blackPlayer: LichessPlayerSummary | null;
  fen: string;
  moves: readonly OnlineMoveEntry[];
  pendingMoveUci: string | null;
  moveRollbackCount: number;
  clocks: { w: number; b: number } | null;
  drawOffer: { by: 'w' | 'b' } | null;
  opponentGone: { gone: boolean; claimWinInSeconds?: number } | null;
  outcome: OnlineGameOutcome | null;
  savedGame: ImportedGame | null;
  openChallenge: OpenChallengeLink | null;
  outgoingChallenge: LichessChallenge | null;
  incomingChallenges: readonly LichessChallenge[];
  reconnecting: boolean;
  error: string | null;
}

interface ClockAnchor extends BaseClockAnchor {
  running: boolean;
}

interface ConfirmedSnapshot {
  fen: string;
  moves: readonly OnlineMoveEntry[];
  clocks: { w: number; b: number } | null;
  clockAnchor: ClockAnchor | null;
  generation: number;
}

interface PendingOptimisticMove {
  uci: string;
  basePly: number;
  generation: number;
  gameGen: number;
  rollback: ConfirmedSnapshot;
  abort: AbortController;
}

const ACTIVE_SERVER_STATUSES = new Set<LichessGameStatus>([
  'created',
  'started',
]);

let nextControllerInstance = 0;

function summarizePlayer(
  player: LichessGamePlayer | undefined,
  fallbackName: string,
): LichessPlayerSummary {
  if (!player) return { name: fallbackName };
  if (typeof player.aiLevel === 'number') {
    return {
      id: player.id,
      name: player.name || `Stockfish level ${player.aiLevel}`,
      rating: player.rating,
    };
  }
  return {
    id: player.id,
    name: player.name || player.id || fallbackName,
    title: player.title,
    rating: player.rating,
    provisional: player.provisional,
  };
}

function formatTimeControl(
  clock: { initial: number; increment: number } | undefined,
  speed?: string,
): OnlineTimeControl | null {
  if (!clock) return null;
  const initialSec = Math.round(clock.initial / 1000);
  const incSec = Math.round(clock.increment / 1000);
  const mins = Math.floor(initialSec / 60);
  const remSec = initialSec % 60;
  const baseLabel =
    remSec === 0 ? `${mins}` : `${mins}:${String(remSec).padStart(2, '0')}`;
  const speedLabel = speed ? ` ${speed[0].toUpperCase()}${speed.slice(1)}` : '';
  return {
    initialMs: clock.initial,
    incrementMs: clock.increment,
    pgn: `${initialSec}+${incSec}`,
    label: `${baseLabel}+${incSec}${speedLabel}`,
  };
}

function resolveOnlineOutcome(
  serverState: LichessGameStateEvent,
  playerColor: 'w' | 'b',
  whiteName: string,
  blackName: string,
): OnlineGameOutcome | null {
  if (ACTIVE_SERVER_STATUSES.has(serverState.status)) return null;

  const winner: 'w' | 'b' | null =
    serverState.winner === 'white'
      ? 'w'
      : serverState.winner === 'black'
        ? 'b'
        : null;

  const winnerName =
    winner === 'w' ? whiteName : winner === 'b' ? blackName : null;
  const playerWon = winner !== null && winner === playerColor;

  if (serverState.status === 'aborted' || serverState.status === 'noStart') {
    return {
      result: '*',
      winner: null,
      reason: serverState.status,
      termination: 'Abandoned',
      message: 'Game aborted.',
    };
  }

  if (winner) {
    const result = winner === 'w' ? '1-0' : '0-1';
    switch (serverState.status) {
      case 'mate':
        return {
          result,
          winner,
          reason: 'mate',
          termination: 'Normal',
          message: playerWon
            ? 'You won by checkmate!'
            : `${winnerName} won by checkmate.`,
        };
      case 'resign':
        return {
          result,
          winner,
          reason: 'resign',
          termination: 'Normal',
          message: playerWon ? 'Opponent resigned. You win!' : 'You resigned.',
        };
      case 'timeout':
      case 'outoftime':
        return {
          result,
          winner,
          reason: serverState.status,
          termination: 'Time forfeit',
          message: playerWon
            ? 'Opponent ran out of time. You win!'
            : 'You ran out of time.',
        };
      case 'cheat':
        return {
          result,
          winner,
          reason: 'cheat',
          termination: 'Rules infraction',
          message: `${winnerName} won (fair play termination).`,
        };
      default:
        return {
          result,
          winner,
          reason: serverState.status,
          termination: 'Normal',
          message: playerWon ? 'You win!' : `${winnerName} wins.`,
        };
    }
  }

  const drawMessage =
    serverState.status === 'stalemate'
      ? 'Draw by stalemate.'
      : serverState.status === 'timeout' || serverState.status === 'outoftime'
        ? 'Timeout vs. insufficient material. Draw.'
        : 'Game drawn.';

  return {
    result: '1/2-1/2',
    winner: null,
    reason: serverState.status,
    termination: 'Normal',
    message: drawMessage,
  };
}

function buildOnlinePgn({
  gameId,
  initialFen,
  moves,
  white,
  black,
  rated,
  speed,
  timeControl,
  outcome,
  date = new Date(),
}: {
  gameId: string;
  initialFen: string;
  moves: readonly OnlineMoveEntry[];
  white: LichessPlayerSummary;
  black: LichessPlayerSummary;
  rated: boolean;
  speed: string | null;
  timeControl: OnlineTimeControl | null;
  outcome: OnlineGameOutcome;
  date?: Date;
}): string {
  const chess = new Chess(initialFen === START_FEN ? undefined : initialFen);
  for (const entry of moves) {
    chess.move(parseUciMove(entry.uci));
  }
  const speedTitle = speed ? speed[0].toUpperCase() + speed.slice(1) : 'Online';
  chess.setHeader('Event', `${rated ? 'Rated' : 'Casual'} ${speedTitle} game`);
  chess.setHeader('Site', `${LICHESS_ORIGIN}/${gameId}`);
  chess.setHeader('Date', formatPgnDate(date));
  chess.setHeader('UTCDate', formatPgnDate(date));
  chess.setHeader('White', white.name);
  chess.setHeader('Black', black.name);
  chess.setHeader('Result', outcome.result);
  if (typeof white.rating === 'number') {
    chess.setHeader('WhiteElo', String(white.rating));
  }
  if (typeof black.rating === 'number') {
    chess.setHeader('BlackElo', String(black.rating));
  }
  chess.setHeader('TimeControl', timeControl?.pgn ?? '-');
  chess.setHeader('Termination', outcome.termination);
  if (initialFen !== START_FEN) {
    chess.setHeader('SetUp', '1');
    chess.setHeader('FEN', initialFen);
  }
  return chess.pgn();
}

export function createLichessGameController(
  options: UseLichessGameOptions = {},
) {
  const saveGame = options.saveGame ?? ((entry) => db.games.put(entry));
  const fetchFn = options.fetchFn;
  const lockOwnerId = `lichess-game-${++nextControllerInstance}`;

  let config = {
    token: options.token ?? null,
    username: options.username ?? null,
    sounds: options.sounds,
    onReviewGame: options.onReviewGame,
    onOnlineGameActiveChange: options.onOnlineGameActiveChange,
    onUnauthorized: options.onUnauthorized,
  };

  let disposed = false;
  let streamGeneration = 0;
  let serverStateGeneration = 0;
  let challengeGeneration = 0;
  let lastOnlineActive = false;
  const inFlightActions = new Set<string>();

  let eventAbort: AbortController | null = null;
  let eventToken: string | null = null;
  let seekAbort: AbortController | null = null;
  let seekGraceTimer: ReturnType<typeof setTimeout> | null = null;
  let challengeAbort: AbortController | null = null;
  let gameAbort: AbortController | null = null;
  let clockAnchor: ClockAnchor | null = null;
  let pendingMove: PendingOptimisticMove | null = null;
  let recentOptimisticMove: {
    gameId: string;
    ply: number;
    uci: string;
  } | null = null;
  let confirmedSnapshot: ConfirmedSnapshot | null = null;
  let receivedFullState = false;
  let currentInitialFen = START_FEN;
  let hasClock = false;
  let playedStartSoundForGame: string | null = null;
  let initializedOrientationForGame: string | null = null;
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

  function buildState(raw: RawLichessGameState): LichessGameState {
    const turn: 'w' | 'b' = raw.fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const onlineGameActive = raw.status === 'playing';
    const antiCheat: OnlineAntiCheatPolicy = {
      onlineGameActive,
      engineDisabled: onlineGameActive,
      evalBarDisabled: onlineGameActive,
      hintsDisabled: onlineGameActive,
      arrowsDisabled: onlineGameActive,
    };
    return {
      status: raw.status,
      onlineGameActive,
      antiCheat,
      gameId: raw.gameId,
      gameUrl: raw.gameId ? `${LICHESS_ORIGIN}/${raw.gameId}` : null,
      gameReady: receivedFullState,
      rated: raw.rated,
      speed: raw.speed,
      timeControl: raw.timeControl,
      playerColor: raw.playerColor,
      flipped: raw.flipped,
      whitePlayer: raw.whitePlayer,
      blackPlayer: raw.blackPlayer,
      initialFen: currentInitialFen,
      fen: raw.fen,
      moves: raw.moves,
      turn,
      pendingMoveUci: raw.pendingMoveUci,
      moveRollbackCount: raw.moveRollbackCount,
      clocks: raw.clocks,
      drawOffer: raw.drawOffer,
      opponentGone: raw.opponentGone,
      canAbort: raw.status === 'playing' && raw.moves.length < 2,
      canResign: raw.status === 'playing' && raw.moves.length >= 2,
      outcome: raw.outcome,
      savedGame: raw.savedGame,
      openChallenge: raw.openChallenge,
      outgoingChallenge: raw.outgoingChallenge,
      incomingChallenges: raw.incomingChallenges,
      reconnecting: raw.reconnecting,
      error: raw.error,
    };
  }

  let state: LichessGameState = buildState(rawState);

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
    state = buildState(rawState);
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

  function cancelPendingMove() {
    recentOptimisticMove = null;
    if (pendingMove) {
      pendingMove.abort.abort();
      pendingMove = null;
    }
  }

  function clearSeekGraceTimer() {
    if (seekGraceTimer !== null) {
      clearTimeout(seekGraceTimer);
      seekGraceTimer = null;
    }
  }

  function stopSeekInternal() {
    clearSeekGraceTimer();
    if (seekAbort) {
      seekAbort.abort();
      seekAbort = null;
    }
  }

  function stopChallengeInternal() {
    challengeGeneration += 1;
    if (challengeAbort) {
      challengeAbort.abort();
      challengeAbort = null;
    }
  }

  function stopGameStreamInternal() {
    streamGeneration += 1;
    receivedFullState = false;
    currentInitialFen = START_FEN;
    cancelPendingMove();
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

  function resolvePlayerColorFromFull(full: LichessGameFullEvent): 'w' | 'b' {
    const username = config.username?.trim().toLowerCase();
    if (username) {
      const whiteId = full.white.id?.toLowerCase();
      const whiteName = full.white.name?.toLowerCase();
      const blackId = full.black.id?.toLowerCase();
      const blackName = full.black.name?.toLowerCase();
      if (whiteId === username || whiteName === username) return 'w';
      if (blackId === username || blackName === username) return 'b';
    }
    return preferredColorHint ?? 'w';
  }

  function replayMovesFromInitial(
    initialFen: string,
    movesStr: string,
  ): { chess: Chess; moves: OnlineMoveEntry[] } {
    const chess = new Chess(initialFen === START_FEN ? undefined : initialFen);
    const ucis = movesStr.trim() ? movesStr.trim().split(/\s+/) : [];
    const entries: OnlineMoveEntry[] = [];
    for (let i = 0; i < ucis.length; i += 1) {
      const uci = ucis[i];
      const played = chess.move(parseUciMove(uci));
      entries.push({
        id: `m-${i + 1}`,
        ply: i + 1,
        san: played.san,
        uci: played.from + played.to + (played.promotion ?? ''),
        fen: chess.fen(),
      });
    }
    return { chess, moves: entries };
  }

  function applyServerState(
    serverState: LichessGameStateEvent,
    context: {
      gameId: string;
      initialFen: string;
      playerColor: 'w' | 'b';
      whitePlayer: LichessPlayerSummary;
      blackPlayer: LichessPlayerSummary;
      rated: boolean;
      speed: string | null;
      timeControl: OnlineTimeControl | null;
      isFullEvent: boolean;
    },
  ) {
    serverStateGeneration += 1;
    const prevConfirmedMoves = confirmedSnapshot?.moves ?? state.moves;
    const prevConfirmedCount = prevConfirmedMoves.length;
    const { chess, moves: serverMoves } = replayMovesFromInitial(
      context.initialFen,
      serverState.moves,
    );
    const nextFen = chess.fen();
    const isActive = ACTIVE_SERVER_STATUSES.has(serverState.status);

    const nextClocks = hasClock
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

    clockAnchor = nextClockAnchor;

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
        config.sounds?.playMove(lastMove.san, lastMove.fen, Boolean(outcome));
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
      clockTicker.stop();
      clockAnchor = null;
      if (serverMoves.length === prevConfirmedCount) {
        config.sounds?.play('game-end');
      }

      let savedEntry: ImportedGame | null = state.savedGame;
      if (
        finalizedGameId !== context.gameId &&
        serverMoves.length > 0 &&
        outcome.result !== '*'
      ) {
        finalizedGameId = context.gameId;
        const playedDate = gameCreatedAtMs
          ? new Date(gameCreatedAtMs)
          : new Date();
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
          void saveGame(savedEntry).catch(() => {});
        } catch {
          savedEntry = null;
        }
      }

      if (gameAbort) {
        gameAbort.abort();
        gameAbort = null;
      }

      emit({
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

    emit({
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
    scheduleClockTicker();
  }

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
        const playerColor = resolvePlayerColorFromFull(event);
        const whitePlayer = summarizePlayer(event.white, 'White');
        const blackPlayer = summarizePlayer(event.black, 'Black');
        const timeControl = formatTimeControl(event.clock, event.speed);
        hasClock = Boolean(event.clock);
        gameCreatedAtMs = event.createdAt || Date.now();
        applyServerState(event.state, {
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
        applyServerState(event, {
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
      stopSeekInternal();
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
    stopSeekInternal();
    stopChallengeInternal();
    stopGameStreamInternal();

    preferredColorHint = opts.colorHint ?? null;
    playedStartSoundForGame = null;
    finalizedGameId = null;
    confirmedSnapshot = null;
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

  async function startSeek(
    params: CreateSeekParams,
    tokenOverride?: string,
  ): Promise<void> {
    if (disposed) return;
    const token = resolveTokenOrEmit(tokenOverride, 'idle');
    if (!token) return;
    stopSeekInternal();
    stopChallengeInternal();
    stopGameStreamInternal();

    const controller = new AbortController();
    seekAbort = controller;
    emit({
      status: 'seeking',
      gameId: null,
      outcome: null,
      savedGame: null,
      openChallenge: null,
      outgoingChallenge: null,
      error: null,
    });

    void startEventStream(token);

    try {
      await createSeek(token, params, {
        signal: controller.signal,
        fetchFn,
      });
      if (
        !disposed &&
        !controller.signal.aborted &&
        seekAbort === controller &&
        state.status === 'seeking'
      ) {
        clearSeekGraceTimer();
        seekGraceTimer = setTimeout(() => {
          seekGraceTimer = null;
          if (!disposed && state.status === 'seeking' && seekAbort === null) {
            emit({ status: 'idle' });
          }
        }, 3000);
      }
    } catch (error) {
      if (
        disposed ||
        controller.signal.aborted ||
        (error instanceof Error && error.name === 'AbortError')
      ) {
        return;
      }
      notifyIfUnauthorized(error);
      if (seekAbort === controller) seekAbort = null;
      emit({
        status: 'idle',
        error: error instanceof Error ? error.message : 'Could not start seek.',
      });
    } finally {
      if (seekAbort === controller) seekAbort = null;
    }
  }

  function cancelSeek() {
    stopSeekInternal();
    if (state.status === 'seeking') {
      emit({ status: 'idle', error: null });
    }
  }

  async function runChallengeCreate<T>(
    tokenOverride: string | undefined,
    fallbackError: string,
    request: (token: string, signal: AbortSignal) => Promise<T>,
  ): Promise<T | null> {
    if (disposed) return null;
    const token = resolveTokenOrEmit(
      tokenOverride,
      state.status === 'challenging' ? 'idle' : undefined,
    );
    if (!token) return null;
    stopSeekInternal();
    stopChallengeInternal();
    const gen = challengeGeneration;
    const controller = new AbortController();
    challengeAbort = controller;
    void startEventStream(token);
    emit({ status: 'challenging', error: null });
    try {
      const result = await request(token, controller.signal);
      if (
        disposed ||
        controller.signal.aborted ||
        gen !== challengeGeneration
      ) {
        return null;
      }
      return result;
    } catch (error) {
      if (
        !disposed &&
        !controller.signal.aborted &&
        gen === challengeGeneration &&
        !(error instanceof Error && error.name === 'AbortError')
      ) {
        notifyIfUnauthorized(error);
        emit({
          status: state.status === 'challenging' ? 'idle' : state.status,
          error: error instanceof Error ? error.message : fallbackError,
        });
      }
      return null;
    } finally {
      if (challengeAbort === controller) challengeAbort = null;
    }
  }

  async function createOpenChallengeLink(
    params: ChallengeClockParams = {},
    tokenOverride?: string,
  ): Promise<OpenChallengeLink | null> {
    const response = await runChallengeCreate(
      tokenOverride,
      'Could not create challenge link.',
      (token, signal) =>
        createOpenChallenge(token, params, { signal, fetchFn }),
    );
    if (!response) return null;
    const link: OpenChallengeLink = {
      id: response.challenge.id,
      url: response.challenge.url,
      urlWhite: response.urlWhite,
      urlBlack: response.urlBlack,
    };
    emit({
      status: 'challenging',
      openChallenge: link,
      outgoingChallenge: response.challenge,
      error: null,
    });
    return link;
  }

  async function challengeUser(
    username: string,
    params: ChallengeClockParams = {},
    tokenOverride?: string,
  ): Promise<LichessChallenge | null> {
    const response = await runChallengeCreate(
      tokenOverride,
      'Could not send challenge.',
      (token, signal) =>
        createUserChallenge(token, username, params, { signal, fetchFn }),
    );
    if (!response) return null;
    emit({
      status: 'challenging',
      outgoingChallenge: response.challenge,
      openChallenge: null,
      error: null,
    });
    return response.challenge;
  }

  async function acceptIncomingChallenge(
    challengeId: string,
    tokenOverride?: string,
  ): Promise<boolean> {
    const actionKey = `challenge:${challengeId}`;
    if (disposed || inFlightActions.has(actionKey)) return false;
    inFlightActions.add(actionKey);
    try {
      const token = requireToken(tokenOverride);
      void startEventStream(token);
      await acceptChallenge(token, challengeId, { fetchFn });
      if (!disposed) {
        emit({
          incomingChallenges: state.incomingChallenges.filter(
            (c) => c.id !== challengeId,
          ),
          error: null,
        });
      }
      return true;
    } catch (error) {
      notifyIfUnauthorized(error);
      if (!disposed) {
        emit({
          error:
            error instanceof Error
              ? error.message
              : 'Could not accept challenge.',
        });
      }
      return false;
    } finally {
      inFlightActions.delete(actionKey);
    }
  }

  async function declineIncomingChallenge(
    challengeId: string,
    reason: DeclineChallengeReason = 'generic',
    tokenOverride?: string,
  ): Promise<boolean> {
    const actionKey = `challenge:${challengeId}`;
    if (disposed || inFlightActions.has(actionKey)) return false;
    inFlightActions.add(actionKey);
    try {
      const token = requireToken(tokenOverride);
      await declineChallenge(token, challengeId, reason, { fetchFn });
      if (!disposed) {
        emit({
          incomingChallenges: state.incomingChallenges.filter(
            (c) => c.id !== challengeId,
          ),
        });
      }
      return true;
    } catch (error) {
      notifyIfUnauthorized(error);
      if (!disposed) {
        emit({
          error:
            error instanceof Error
              ? error.message
              : 'Could not decline challenge.',
        });
      }
      return false;
    } finally {
      inFlightActions.delete(actionKey);
    }
  }

  async function cancelOutgoingChallenge(
    challengeId?: string,
    tokenOverride?: string,
  ): Promise<boolean> {
    const id =
      challengeId ?? state.outgoingChallenge?.id ?? state.openChallenge?.id;
    const wasChallenging = state.status === 'challenging';
    stopChallengeInternal();
    if (disposed) return false;
    const gen = challengeGeneration;
    if (wasChallenging || state.openChallenge || state.outgoingChallenge) {
      emit({
        status: wasChallenging ? 'idle' : state.status,
        openChallenge: null,
        outgoingChallenge: null,
        error: null,
      });
    }
    if (!id) {
      return wasChallenging;
    }
    const token = tokenOverride ?? config.token;
    if (!token) {
      return false;
    }
    const actionKey = `cancel-challenge:${id}`;
    if (inFlightActions.has(actionKey)) return true;
    inFlightActions.add(actionKey);
    try {
      await cancelChallenge(token, id, { fetchFn });
      return true;
    } catch (error) {
      notifyIfUnauthorized(error);
      if (!disposed && gen === challengeGeneration && state.status === 'idle') {
        emit({
          error:
            error instanceof Error
              ? error.message
              : 'Could not cancel challenge.',
        });
      }
      return false;
    } finally {
      inFlightActions.delete(actionKey);
    }
  }

  function prepareValidatedMove(uci: string) {
    if (
      disposed ||
      state.status !== 'playing' ||
      !receivedFullState ||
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
      };
    } catch {
      return null;
    }
  }

  async function commitValidatedMove(
    move: NonNullable<ReturnType<typeof prepareValidatedMove>>,
  ): Promise<boolean> {
    const baseMoves = state.moves;
    const basePly = baseMoves.length;
    const rollback: ConfirmedSnapshot = confirmedSnapshot ?? {
      fen: state.fen,
      moves: state.moves,
      clocks: state.clocks,
      clockAnchor,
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
      gameGen: streamGeneration,
      rollback,
      abort: moveAbort,
    };
    pendingMove = moveRecord;

    config.sounds?.playMove(move.san, move.nextFen, move.gameOver);

    emit({
      fen: move.nextFen,
      moves: [...baseMoves, optimisticEntry],
      pendingMoveUci: move.normalizedUci,
      error: null,
    });

    try {
      await makeBoardMove(move.token, move.gameId, move.normalizedUci, {
        signal: moveAbort.signal,
        fetchFn,
      });
      if (pendingMove === moveRecord) {
        recentOptimisticMove = {
          gameId: move.gameId,
          ply: basePly + 1,
          uci: move.normalizedUci,
        };
        pendingMove = null;
        if (!disposed) {
          emit({ pendingMoveUci: null });
        }
      }
      return true;
    } catch (error) {
      notifyIfUnauthorized(error);
      if (
        disposed ||
        moveAbort.signal.aborted ||
        pendingMove !== moveRecord ||
        streamGeneration !== moveRecord.gameGen
      ) {
        return false;
      }
      const target = confirmedSnapshot ?? moveRecord.rollback;
      pendingMove = null;
      clockAnchor = target.clockAnchor;
      config.sounds?.stop();
      emit({
        fen: target.fen,
        moves: target.moves,
        clocks: target.clocks,
        pendingMoveUci: null,
        moveRollbackCount: rawState.moveRollbackCount + 1,
        error:
          error instanceof Error ? error.message : 'Move rejected by Lichess.',
      });
      scheduleClockTicker();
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
    if (disposed || !allowed || !state.gameId) return false;
    const key = `board:${state.gameId}:${actionKey}`;
    if (inFlightActions.has(key)) return false;
    const gen = streamGeneration;
    const signal = gameAbort?.signal;
    inFlightActions.add(key);
    try {
      const token = requireToken();
      await action(token, state.gameId, signal);
      return true;
    } catch (error) {
      if (
        disposed ||
        signal?.aborted ||
        gen !== streamGeneration ||
        (error instanceof Error && error.name === 'AbortError')
      ) {
        return false;
      }
      notifyIfUnauthorized(error);
      emit({
        error: error instanceof Error ? error.message : fallbackError,
      });
      return false;
    } finally {
      inFlightActions.delete(key);
    }
  }

  function leaveGame() {
    if (disposed) return;
    stopSeekInternal();
    stopChallengeInternal();
    stopGameStreamInternal();
    config.sounds?.stop();
    confirmedSnapshot = null;
    playedStartSoundForGame = null;
    finalizedGameId = null;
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
    stopSeekInternal();
    stopChallengeInternal();
    stopGameStreamInternal();
    config.sounds?.stop();
    config.onReviewGame?.(entry);
    return true;
  }

  function cleanup() {
    stopSeekInternal();
    stopChallengeInternal();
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
    startSeek,
    cancelSeek,
    createOpenChallengeLink,
    challengeUser,
    acceptIncomingChallenge,
    declineIncomingChallenge,
    cancelOutgoingChallenge,
    connectToGame,
    playPlayerMove,
    submitPlayerMove,
    resign: () =>
      runBoardAction(
        'resign',
        state.status === 'playing',
        'Could not resign game.',
        (t, id, signal) => resignBoardGame(t, id, { fetchFn, signal }),
      ),
    abort: () =>
      runBoardAction(
        'abort',
        state.canAbort,
        'Could not abort game.',
        (t, id, signal) => abortBoardGame(t, id, { fetchFn, signal }),
      ),
    offerDraw: () =>
      runBoardAction(
        'offerDraw',
        state.status === 'playing',
        'Could not send draw response.',
        (t, id, signal) => respondDrawOffer(t, id, true, { fetchFn, signal }),
      ),
    acceptDraw: () =>
      runBoardAction(
        'acceptDraw',
        state.status === 'playing',
        'Could not send draw response.',
        (t, id, signal) => respondDrawOffer(t, id, true, { fetchFn, signal }),
      ),
    declineDraw: () =>
      runBoardAction(
        'declineDraw',
        state.status === 'playing',
        'Could not send draw response.',
        (t, id, signal) => respondDrawOffer(t, id, false, { fetchFn, signal }),
      ),
    claimVictory: () =>
      runBoardAction(
        'claimVictory',
        state.status === 'playing',
        'Could not claim victory.',
        (t, id, signal) => claimBoardVictory(t, id, { fetchFn, signal }),
      ),
    flipBoard: () => emit({ flipped: !state.flipped }),
    leaveGame,
    reviewFinishedGame,
    dispose,
  };
}

export function useLichessGame(options: UseLichessGameOptions = {}) {
  const controllerRef = useRef<ReturnType<
    typeof createLichessGameController
  > | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = createLichessGameController(options);
  }
  const controller = controllerRef.current;

  controller.updateConfig({
    token: options.token,
    username: options.username,
    sounds: options.sounds,
    onReviewGame: options.onReviewGame,
    onOnlineGameActiveChange: options.onOnlineGameActiveChange,
    onUnauthorized: options.onUnauthorized,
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
