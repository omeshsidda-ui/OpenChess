import { Chess } from 'chess.js';
import {
  START_FEN,
  formatPgnDate,
  parseUciMove,
} from '@/shared/board/playGameShared';
import {
  LICHESS_ORIGIN,
  type LichessGameFullEvent,
  type LichessGamePlayer,
  type LichessGameStateEvent,
  type LichessGameStatus,
} from './lichess';
import type {
  LichessGameState,
  LichessPlayerSummary,
  OnlineAntiCheatPolicy,
  OnlineGameOutcome,
  OnlineMoveEntry,
  OnlineTimeControl,
  RawLichessGameState,
} from './lichessGameTypes';

export const ACTIVE_SERVER_STATUSES = new Set<LichessGameStatus>([
  'created',
  'started',
]);

export function summarizePlayer(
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

export function formatTimeControl(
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

export function resolveOnlineOutcome(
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

export function resolvePlayerColorFromFull(
  full: LichessGameFullEvent,
  username: string | null | undefined,
  preferredColorHint: 'w' | 'b' | null,
): 'w' | 'b' {
  const normalized = username?.trim().toLowerCase();
  if (normalized) {
    const whiteId = full.white.id?.toLowerCase();
    const whiteName = full.white.name?.toLowerCase();
    const blackId = full.black.id?.toLowerCase();
    const blackName = full.black.name?.toLowerCase();
    if (whiteId === normalized || whiteName === normalized) return 'w';
    if (blackId === normalized || blackName === normalized) return 'b';
  }
  return preferredColorHint ?? 'w';
}

export function replayMovesFromInitial(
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

export function buildLichessGameState(
  raw: RawLichessGameState,
  receivedFullState: boolean,
  initialFen: string,
): LichessGameState {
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
    initialFen,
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
