import type { useBoardSounds } from '@/shared/board/boardSounds';
import type { ImportedGame } from '@/shared/data';
import type {
  ClockAnchor as BaseClockAnchor,
  MoveLogEntry,
} from '@/shared/board/playGameShared';
import type { LichessChallenge, LichessGameStatus } from './lichess';

export type OnlineGameStatus =
  'idle' | 'seeking' | 'challenging' | 'playing' | 'gameover';

export type OnlineMoveEntry = MoveLogEntry;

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

export interface RawLichessGameState {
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

export interface ClockAnchor extends BaseClockAnchor {
  running: boolean;
}

export interface ConfirmedSnapshot {
  fen: string;
  moves: readonly OnlineMoveEntry[];
  clocks: { w: number; b: number } | null;
  clockAnchor: ClockAnchor | null;
  generation: number;
}

export interface PendingOptimisticMove {
  uci: string;
  basePly: number;
  generation: number;
  gameGen: number;
  rollback: ConfirmedSnapshot;
  abort: AbortController;
}

export interface ServerStateContext {
  gameId: string;
  initialFen: string;
  playerColor: 'w' | 'b';
  whitePlayer: LichessPlayerSummary;
  blackPlayer: LichessPlayerSummary;
  rated: boolean;
  speed: string | null;
  timeControl: OnlineTimeControl | null;
  isFullEvent: boolean;
}

export type LichessControllerConfig = {
  token: string | null;
  username: string | null;
  sounds: UseLichessGameOptions['sounds'];
  onReviewGame: UseLichessGameOptions['onReviewGame'];
  onOnlineGameActiveChange: UseLichessGameOptions['onOnlineGameActiveChange'];
  onUnauthorized: UseLichessGameOptions['onUnauthorized'];
};
