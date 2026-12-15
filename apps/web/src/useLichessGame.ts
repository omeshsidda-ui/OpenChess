import { Chess } from 'chess.js';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { useBoardSounds } from './boardSounds';
import { parseUciMove } from './bots';
import { db, type ImportedGame } from './data';
import {
  LICHESS_ORIGIN,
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

export type OnlineGameStatus =
  | 'idle'
  | 'seeking'
  | 'challenging'
  | 'playing'
  | 'gameover';

export interface OnlineMoveEntry {
  id: string;
  ply: number;
  san: string;
  uci: string;
  fen: string;
  clocksAfter?: { w: number; b: number };
}

export interface LichessPlayerSummary {
  id?: string;
  name: string;
  title?: string;
  rating?: number;
  provisional?: boolean;
}

export interface OnlineTimeControl {
  initialMs: number;
  incrementMs: number;
  pgn: string;
  label: string;
}

export interface OnlineGameOutcome {
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  winner: 'w' | 'b' | null;
  reason: LichessGameStatus;
  termination: string;
  message: string;
}

export interface OnlineAntiCheatPolicy {
  onlineGameActive: boolean;
  engineDisabled: boolean;
  evalBarDisabled: boolean;
  hintsDisabled: boolean;
  arrowsDisabled: boolean;
}

export interface OpenChallengeLink {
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
  connected: boolean;
  reconnecting: boolean;
  error: string | null;
}

export interface UseLichessGameOptions {
  token?: string | null;
  username?: string | null;
  sounds?: Pick<ReturnType<typeof useBoardSounds>, 'play' | 'playMove' | 'stop'>;
  onReviewGame?: (game: ImportedGame) => void;
  saveGame?: (game: ImportedGame) => Promise<unknown>;
  fetchFn?: typeof fetch;
  onOnlineGameActiveChange?: (active: boolean) => void;
  streamBaseBackoffMs?: number;
  streamMaxBackoffMs?: number;
}

interface ClockAnchor {
  snapshot: { w: number; b: number };
  turn: 'w' | 'b';
  startedAt: number;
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
  rollback: ConfirmedSnapshot;
  abort: AbortController;
}

const START_FEN = new Chess().fen();
const ACTIVE_SERVER_STATUSES = new Set<LichessGameStatus>(['created', 'started']);

let nextControllerInstance = 0;

function formatPgnDate(date: Date): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd}`;
}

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
  const baseLabel = remSec === 0 ? `${mins}` : `${mins}:${String(remSec).padStart(2, '0')}`;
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
          message: playerWon
            ? 'Opponent resigned. You win!'
            : 'You resigned.',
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

export function buildOnlinePgn({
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

export function createLichessGameController(options: UseLichessGameOptions = {}) {
  const saveGame = options.saveGame ?? ((entry) => db.games.put(entry));
  const fetchFn = options.fetchFn;
  const lockOwnerId = `lichess-game-${++nextControllerInstance}`;

  let config = {
    token: options.token ?? null,
    username: options.username ?? null,
    sounds: options.sounds,
    onReviewGame: options.onReviewGame,
    onOnlineGameActiveChange: options.onOnlineGameActiveChange,
  };

  let disposed = false;
  let streamGeneration = 0;
  let serverStateGeneration = 0;
  let lastOnlineActive = false;

  let eventAbort: AbortController | null = null;
  let seekAbort: AbortController | null = null;
  let gameAbort: AbortController | null = null;
  let clockInterval: ReturnType<typeof setInterval> | null = null;
  let clockAnchor: ClockAnchor | null = null;
  let pendingMove: PendingOptimisticMove | null = null;
  let confirmedSnapshot: ConfirmedSnapshot | null = null;
  let hasClock = false;
  let playedStartSoundForGame: string | null = null;
  let finalizedGameId: string | null = null;
  let preferredColorHint: 'w' | 'b' | null = null;
  let gameCreatedAtMs: number | null = null;

  let state: LichessGameState = buildState({
    status: 'idle',
    gameId: null,
    rated: false,
    speed: null,
    timeControl: null,
    playerColor: 'w',
    flipped: false,
    whitePlayer: null,
    blackPlayer: null,
    initialFen: START_FEN,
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
    incomingChallenges: [],
    connected: false,
    reconnecting: false,
    error: null,
  });

  const listeners = new Set<() => void>();

  function buildState(raw: {
    status: OnlineGameStatus;
    gameId: string | null;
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
    pendingMoveUci: string | null;
    clocks: { w: number; b: number } | null;
    drawOffer: { by: 'w' | 'b' } | null;
    opponentGone: { gone: boolean; claimWinInSeconds?: number } | null;
    outcome: OnlineGameOutcome | null;
    savedGame: ImportedGame | null;
    openChallenge: OpenChallengeLink | null;
    outgoingChallenge: LichessChallenge | null;
    incomingChallenges: readonly LichessChallenge[];
    connected: boolean;
    reconnecting: boolean;
    error: string | null;
  }): LichessGameState {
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
      rated: raw.rated,
      speed: raw.speed,
      timeControl: raw.timeControl,
      playerColor: raw.playerColor,
      flipped: raw.flipped,
      whitePlayer: raw.whitePlayer,
      blackPlayer: raw.blackPlayer,
      initialFen: raw.initialFen,
      fen: raw.fen,
      moves: raw.moves,
      turn,
      pendingMoveUci: raw.pendingMoveUci,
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
      connected: raw.connected,
      reconnecting: raw.reconnecting,
      error: raw.error,
    };
  }

  function syncLock(onlineActive: boolean) {
    setOnlineGameLock(lockOwnerId, onlineActive);
    if (onlineActive !== lastOnlineActive) {
      lastOnlineActive = onlineActive;
      config.onOnlineGameActiveChange?.(onlineActive);
    }
  }

  function emit(
    patch: Partial<
      Parameters<typeof buildState>[0]
    >,
  ) {
    if (disposed) return;
    state = buildState({
      status: patch.status ?? state.status,
      gameId: patch.gameId !== undefined ? patch.gameId : state.gameId,
      rated: patch.rated ?? state.rated,
      speed: patch.speed !== undefined ? patch.speed : state.speed,
      timeControl:
        patch.timeControl !== undefined ? patch.timeControl : state.timeControl,
      playerColor: patch.playerColor ?? state.playerColor,
      flipped: patch.flipped ?? state.flipped,
      whitePlayer:
        patch.whitePlayer !== undefined ? patch.whitePlayer : state.whitePlayer,
      blackPlayer:
        patch.blackPlayer !== undefined ? patch.blackPlayer : state.blackPlayer,
      initialFen: patch.initialFen ?? state.initialFen,
      fen: patch.fen ?? state.fen,
      moves: patch.moves ?? state.moves,
      pendingMoveUci:
        patch.pendingMoveUci !== undefined
          ? patch.pendingMoveUci
          : state.pendingMoveUci,
      clocks: patch.clocks !== undefined ? patch.clocks : state.clocks,
      drawOffer:
        patch.drawOffer !== undefined ? patch.drawOffer : state.drawOffer,
      opponentGone:
        patch.opponentGone !== undefined
          ? patch.opponentGone
          : state.opponentGone,
      outcome: patch.outcome !== undefined ? patch.outcome : state.outcome,
      savedGame:
        patch.savedGame !== undefined ? patch.savedGame : state.savedGame,
      openChallenge:
        patch.openChallenge !== undefined
          ? patch.openChallenge
          : state.openChallenge,
      outgoingChallenge:
        patch.outgoingChallenge !== undefined
          ? patch.outgoingChallenge
          : state.outgoingChallenge,
      incomingChallenges: patch.incomingChallenges ?? state.incomingChallenges,
      connected: patch.connected ?? state.connected,
      reconnecting: patch.reconnecting ?? state.reconnecting,
      error: patch.error !== undefined ? patch.error : state.error,
    });
    syncLock(state.onlineGameActive);
    for (const listener of listeners) listener();
  }

  function clearClockTicker() {
    if (clockInterval !== null) {
      clearInterval(clockInterval);
      clockInterval = null;
    }
  }

  function scheduleClockTicker() {
    clearClockTicker();
    if (
      disposed ||
      state.status !== 'playing' ||
      !clockAnchor ||
      !clockAnchor.running
    ) {
      return;
    }
    clockInterval = setInterval(() => {
      if (
        disposed ||
        state.status !== 'playing' ||
        !clockAnchor ||
        !clockAnchor.running
      ) {
        clearClockTicker();
        return;
      }
      const elapsed = Math.max(0, performance.now() - clockAnchor.startedAt);
      const remaining = Math.max(
        0,
        clockAnchor.snapshot[clockAnchor.turn] - elapsed,
      );
      emit({
        clocks: {
          ...clockAnchor.snapshot,
          [clockAnchor.turn]: remaining,
        },
      });
    }, 100);
  }

  function cancelPendingMove() {
    if (pendingMove) {
      pendingMove.abort.abort();
      pendingMove = null;
    }
  }

  function stopSeekInternal() {
    if (seekAbort) {
      seekAbort.abort();
      seekAbort = null;
    }
  }

  function stopGameStreamInternal() {
    streamGeneration += 1;
    cancelPendingMove();
    clearClockTicker();
    clockAnchor = null;
    if (gameAbort) {
      gameAbort.abort();
      gameAbort = null;
    }
  }

  function stopEventStream() {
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

    // Determine clocks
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

    // Reconcile optimistic pending move if one is currently in flight
    let optimisticConfirmedNow = false;
    if (pendingMove) {
      const serverMatch =
        serverMoves.length > pendingMove.basePly &&
        serverMoves[pendingMove.basePly]?.uci === pendingMove.uci;
      if (serverMatch) {
        optimisticConfirmedNow = true;
        pendingMove = null;
      } else if (serverMoves.length > pendingMove.basePly || !isActive) {
        // Server diverged or ended game; server is authoritative.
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

    // Play start / move / end audio cleanly
    if (isActive && playedStartSoundForGame !== context.gameId) {
      playedStartSoundForGame = context.gameId;
      config.sounds?.play('start');
    } else if (serverMoves.length > prevConfirmedCount) {
      const lastMove = serverMoves[serverMoves.length - 1];
      const wasOnlyOurOptimisticMove =
        optimisticConfirmedNow && serverMoves.length === prevConfirmedCount + 1;
      if (!wasOnlyOurOptimisticMove) {
        config.sounds?.playMove(lastMove.san, lastMove.fen, Boolean(outcome));
      }
    }

    if (outcome) {
      clearClockTicker();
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
      }

      // Close live game stream once terminal state is recorded.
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
        flipped: context.isFullEvent ? context.playerColor === 'b' : state.flipped,
        whitePlayer: context.whitePlayer,
        blackPlayer: context.blackPlayer,
        initialFen: context.initialFen,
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
        connected: false,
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
      flipped: context.isFullEvent ? context.playerColor === 'b' : state.flipped,
      whitePlayer: context.whitePlayer,
      blackPlayer: context.blackPlayer,
      initialFen: context.initialFen,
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
    if (event.type === 'gameFull') {
      const initialFen =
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
        initialFen,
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
        initialFen: state.initialFen,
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
        ...(state.status === 'challenging' &&
        state.outgoingChallenge?.id === id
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
    const token = requireToken(tokenOverride);
    if (eventAbort && !eventAbort.signal.aborted) {
      return Promise.resolve();
    }
    const controller = new AbortController();
    eventAbort = controller;
    return streamEvents(
      token,
      {
        onEvent: handleAccountEvent,
        onConnect: () => {
          if (!disposed && eventAbort === controller) {
            emit({ connected: true, reconnecting: false });
          }
        },
        onDisconnect: (_err, _retryInMs) => {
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
    ).catch((error) => {
      if (
        disposed ||
        controller.signal.aborted ||
        (error instanceof Error && error.name === 'AbortError')
      ) {
        return;
      }
      emit({
        error:
          error instanceof Error
            ? error.message
            : 'Lichess event stream disconnected.',
      });
    });
  }

  async function connectToGame(
    gameId: string,
    opts: { token?: string; colorHint?: 'w' | 'b' | null } = {},
  ): Promise<void> {
    if (disposed) return;
    const token = requireToken(opts.token);
    stopSeekInternal();
    stopGameStreamInternal();

    preferredColorHint = opts.colorHint ?? null;
    playedStartSoundForGame = null;
    finalizedGameId = null;
    confirmedSnapshot = null;
    hasClock = false;
    gameCreatedAtMs = null;

    const gen = ++streamGeneration;
    const controller = new AbortController();
    gameAbort = controller;

    emit({
      status: 'playing',
      gameId,
      initialFen: START_FEN,
      fen: START_FEN,
      moves: [],
      pendingMoveUci: null,
      clocks: null,
      drawOffer: null,
      opponentGone: null,
      outcome: null,
      savedGame: null,
      connected: false,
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
              emit({ connected: true, reconnecting: false, error: null });
            }
          },
          onDisconnect: () => {
            if (!disposed && gen === streamGeneration) {
              emit({ connected: false, reconnecting: true });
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
      emit({
        connected: false,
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
    const token = requireToken(tokenOverride);
    stopSeekInternal();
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
    } catch (error) {
      if (
        disposed ||
        controller.signal.aborted ||
        (error instanceof Error && error.name === 'AbortError')
      ) {
        return;
      }
      if (seekAbort === controller) seekAbort = null;
      emit({
        status: 'idle',
        error:
          error instanceof Error ? error.message : 'Could not start seek.',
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

  async function createOpenChallengeLink(
    params: ChallengeClockParams = {},
    tokenOverride?: string,
  ): Promise<OpenChallengeLink | null> {
    if (disposed) return null;
    const token = requireToken(tokenOverride);
    stopSeekInternal();
    void startEventStream(token);
    emit({ status: 'challenging', error: null });
    try {
      const response = await createOpenChallenge(token, params, { fetchFn });
      if (disposed) return null;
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
    } catch (error) {
      if (!disposed) {
        emit({
          status: 'idle',
          error:
            error instanceof Error
              ? error.message
              : 'Could not create challenge link.',
        });
      }
      return null;
    }
  }

  async function challengeUser(
    username: string,
    params: ChallengeClockParams = {},
    tokenOverride?: string,
  ): Promise<LichessChallenge | null> {
    if (disposed) return null;
    const token = requireToken(tokenOverride);
    stopSeekInternal();
    void startEventStream(token);
    emit({ status: 'challenging', error: null });
    try {
      const response = await createUserChallenge(token, username, params, {
        fetchFn,
      });
      if (disposed) return null;
      emit({
        status: 'challenging',
        outgoingChallenge: response.challenge,
        openChallenge: null,
        error: null,
      });
      return response.challenge;
    } catch (error) {
      if (!disposed) {
        emit({
          status: 'idle',
          error:
            error instanceof Error
              ? error.message
              : 'Could not send challenge.',
        });
      }
      return null;
    }
  }

  async function acceptIncomingChallenge(
    challengeId: string,
    tokenOverride?: string,
  ): Promise<boolean> {
    if (disposed) return false;
    const token = requireToken(tokenOverride);
    void startEventStream(token);
    try {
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
      if (!disposed) {
        emit({
          error:
            error instanceof Error
              ? error.message
              : 'Could not accept challenge.',
        });
      }
      return false;
    }
  }

  async function declineIncomingChallenge(
    challengeId: string,
    reason: DeclineChallengeReason = 'generic',
    tokenOverride?: string,
  ): Promise<boolean> {
    if (disposed) return false;
    const token = requireToken(tokenOverride);
    try {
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
      if (!disposed) {
        emit({
          error:
            error instanceof Error
              ? error.message
              : 'Could not decline challenge.',
        });
      }
      return false;
    }
  }

  async function cancelOutgoingChallenge(
    challengeId?: string,
    tokenOverride?: string,
  ): Promise<boolean> {
    const id = challengeId ?? state.outgoingChallenge?.id ?? state.openChallenge?.id;
    if (disposed || !id) return false;
    const token = requireToken(tokenOverride);
    try {
      await cancelChallenge(token, id, { fetchFn });
      if (!disposed) {
        emit({
          status: state.status === 'challenging' ? 'idle' : state.status,
          openChallenge: null,
          outgoingChallenge: null,
        });
      }
      return true;
    } catch (error) {
      if (!disposed) {
        emit({
          error:
            error instanceof Error
              ? error.message
              : 'Could not cancel challenge.',
        });
      }
      return false;
    }
  }

  async function submitPlayerMove(uci: string): Promise<boolean> {
    if (
      disposed ||
      state.status !== 'playing' ||
      !state.gameId ||
      state.turn !== state.playerColor ||
      pendingMove !== null
    ) {
      return false;
    }
    const token = config.token;
    if (!token) return false;

    const chess = new Chess(state.fen);
    let played;
    try {
      played = chess.move(parseUciMove(uci));
    } catch {
      return false;
    }
    if (!played) return false;

    const normalizedUci = played.from + played.to + (played.promotion ?? '');
    const nextFen = chess.fen();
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
      san: played.san,
      uci: normalizedUci,
      fen: nextFen,
    };

    const moveAbort = new AbortController();
    const moveRecord: PendingOptimisticMove = {
      uci: normalizedUci,
      basePly,
      generation: serverStateGeneration,
      rollback,
      abort: moveAbort,
    };
    pendingMove = moveRecord;

    config.sounds?.playMove(played.san, nextFen, chess.isGameOver());

    emit({
      fen: nextFen,
      moves: [...baseMoves, optimisticEntry],
      pendingMoveUci: normalizedUci,
      error: null,
    });

    try {
      await makeBoardMove(token, state.gameId, normalizedUci, {
        signal: moveAbort.signal,
        fetchFn,
      });
      if (pendingMove === moveRecord) {
        pendingMove = null;
        if (!disposed) {
          emit({ pendingMoveUci: null });
        }
      }
      return true;
    } catch (error) {
      if (
        disposed ||
        moveAbort.signal.aborted ||
        pendingMove !== moveRecord ||
        serverStateGeneration !== moveRecord.generation
      ) {
        return false;
      }
      pendingMove = null;
      clockAnchor = moveRecord.rollback.clockAnchor;
      config.sounds?.stop();
      emit({
        fen: moveRecord.rollback.fen,
        moves: moveRecord.rollback.moves,
        clocks: moveRecord.rollback.clocks,
        pendingMoveUci: null,
        error:
          error instanceof Error
            ? error.message
            : 'Move rejected by Lichess.',
      });
      scheduleClockTicker();
      return false;
    }
  }

  function playPlayerMove(uci: string): boolean {
    if (
      disposed ||
      state.status !== 'playing' ||
      !state.gameId ||
      !config.token ||
      state.turn !== state.playerColor ||
      pendingMove !== null
    ) {
      return false;
    }
    const chess = new Chess(state.fen);
    try {
      if (!chess.move(parseUciMove(uci))) return false;
    } catch {
      return false;
    }
    void submitPlayerMove(uci);
    return true;
  }

  async function resign(): Promise<boolean> {
    if (disposed || state.status !== 'playing' || !state.gameId) return false;
    const token = requireToken();
    try {
      await resignBoardGame(token, state.gameId, { fetchFn });
      return true;
    } catch (error) {
      if (!disposed) {
        emit({
          error:
            error instanceof Error ? error.message : 'Could not resign game.',
        });
      }
      return false;
    }
  }

  async function abort(): Promise<boolean> {
    if (disposed || !state.canAbort || !state.gameId) return false;
    const token = requireToken();
    try {
      await abortBoardGame(token, state.gameId, { fetchFn });
      return true;
    } catch (error) {
      if (!disposed) {
        emit({
          error:
            error instanceof Error ? error.message : 'Could not abort game.',
        });
      }
      return false;
    }
  }

  async function offerOrAcceptDraw(accept = true): Promise<boolean> {
    if (disposed || state.status !== 'playing' || !state.gameId) return false;
    const token = requireToken();
    try {
      await respondDrawOffer(token, state.gameId, accept, { fetchFn });
      return true;
    } catch (error) {
      if (!disposed) {
        emit({
          error:
            error instanceof Error
              ? error.message
              : 'Could not send draw response.',
        });
      }
      return false;
    }
  }

  async function claimVictory(): Promise<boolean> {
    if (disposed || state.status !== 'playing' || !state.gameId) return false;
    const token = requireToken();
    try {
      await claimBoardVictory(token, state.gameId, { fetchFn });
      return true;
    } catch (error) {
      if (!disposed) {
        emit({
          error:
            error instanceof Error
              ? error.message
              : 'Could not claim victory.',
        });
      }
      return false;
    }
  }

  function leaveGame() {
    stopSeekInternal();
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
      initialFen: START_FEN,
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
      connected: false,
      reconnecting: false,
      error: null,
    });
  }

  function reviewFinishedGame(): boolean {
    const entry = state.savedGame;
    if (!entry) return false;
    stopSeekInternal();
    stopGameStreamInternal();
    config.sounds?.stop();
    config.onReviewGame?.(entry);
    return true;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    stopSeekInternal();
    stopGameStreamInternal();
    stopEventStream();
    syncLock(false);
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
      >,
    ) {
      config = {
        token: next.token ?? null,
        username: next.username ?? null,
        sounds: next.sounds,
        onReviewGame: next.onReviewGame,
        onOnlineGameActiveChange: next.onOnlineGameActiveChange,
      };
    },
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
    resign,
    abort,
    offerDraw: () => offerOrAcceptDraw(true),
    acceptDraw: () => offerOrAcceptDraw(true),
    declineDraw: () => offerOrAcceptDraw(false),
    claimVictory,
    flipBoard: () => emit({ flipped: !state.flipped }),
    leaveGame,
    reviewFinishedGame,
    clearError: () => emit({ error: null }),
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
  });

  useEffect(() => {
    return () => {
      controller.dispose();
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
    clearError: controller.clearError,
  };
}
