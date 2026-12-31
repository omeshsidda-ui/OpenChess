import { Chess } from 'chess.js';
import type { BoardSoundsApi } from '@/shared/board/boardSounds';
import type { ImportedGame } from '@/shared/data';
import {
  replayLocalMatch,
  validMatchClocks,
} from '@/shared/board/localMatchRecovery';
import {
  START_FEN,
  formatPgnDate,
  parseUciMove,
  type MoveLogEntry,
} from '@/shared/board/playGameShared';
import { isOddsPresetId, type OddsPresetId } from '@/shared/board/oddsPresets';
import { randomId } from '@/shared/lib/randomId';
import type { OpeningIndex } from '@/shared/openings/openings';
import {
  BOT_PRESETS,
  TIME_CONTROLS,
  getBotPreset,
  getTimeControl,
  type BotEngine,
  type BotPreset,
  type TimeControlId,
  type TimeControlPreset,
} from './bots';

export type BotSideChoice = 'white' | 'random' | 'black';
export type BotPlayMode = 'friendly' | 'challenge';
export type BotOddsTarget = 'bot' | 'player';
export type BotGameStatus = 'setup' | 'playing' | 'gameover';
export type BotGameEndReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient'
  | 'threefold'
  | 'fifty-move'
  | 'resign'
  | 'timeout';

export interface BotGameOutcome {
  result: '1-0' | '0-1' | '1/2-1/2';
  winner: 'w' | 'b' | null;
  reason: BotGameEndReason;
  termination: string;
  message: string;
}

export type BotMoveEntry = MoveLogEntry;

export interface BotHint {
  uci: string;
  san: string;
  from: string;
  to: string;
}

export interface UseBotGameOptions {
  sounds?: BoardSoundsApi;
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
  oddsPresetId: OddsPresetId;
  oddsTarget: BotOddsTarget;

  status: BotGameStatus;
  paused: boolean;
  canContinue: boolean;
  activeBot: BotPreset;
  activeTimeControl: TimeControlPreset;
  activeMode: BotPlayMode;
  activeOddsPresetId: OddsPresetId;
  activeOddsTarget: BotOddsTarget;
  playerColor: 'w' | 'b';
  flipped: boolean;
  startFen: string;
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

export interface RawBotState {
  matchId: string | null;
  saveError: boolean;
  botId: string;
  sideChoice: BotSideChoice;
  timeControlId: TimeControlId;
  mode: BotPlayMode;
  oddsPresetId: OddsPresetId;
  oddsTarget: BotOddsTarget;
  status: BotGameStatus;
  paused: boolean;
  activeBotId: string;
  activeTimeControlId: TimeControlId;
  activeMode: BotPlayMode;
  activeOddsPresetId: OddsPresetId;
  activeOddsTarget: BotOddsTarget;
  playerColor: 'w' | 'b';
  flipped: boolean;
  startFen: string;
  fen: string;
  moves: readonly BotMoveEntry[];
  botThinking: boolean;
  hint: BotHint | null;
  hintLoading: boolean;
  clocks: { w: number; b: number } | null;
  outcome: BotGameOutcome | null;
  savedGame: ImportedGame | null;
}

export type BotMatch = Pick<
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
> & {
  activeOddsPresetId?: OddsPresetId;
  activeOddsTarget?: BotOddsTarget;
  startFen?: string;
};

export function createInitialRawBotState(
  restored?: Partial<RawBotState>,
): RawBotState {
  return {
    matchId: null,
    saveError: false,
    botId: 'pip',
    sideChoice: 'white',
    timeControlId: '10+0',
    mode: 'friendly',
    oddsPresetId: 'standard',
    oddsTarget: 'bot',
    status: 'setup',
    paused: false,
    activeBotId: 'pip',
    activeTimeControlId: '10+0',
    activeMode: 'friendly',
    activeOddsPresetId: 'standard',
    activeOddsTarget: 'bot',
    playerColor: 'w',
    flipped: false,
    startFen: START_FEN,
    fen: START_FEN,
    moves: [],
    botThinking: false,
    hint: null,
    hintLoading: false,
    clocks: null,
    outcome: null,
    savedGame: null,
    ...restored,
  };
}

export function restoreBotMatch(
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
  const startFen =
    typeof snapshot.startFen === 'string' && snapshot.startFen.trim().length > 0
      ? snapshot.startFen
      : START_FEN;
  const activeOddsPresetId: OddsPresetId = isOddsPresetId(
    snapshot.activeOddsPresetId,
  )
    ? snapshot.activeOddsPresetId
    : 'standard';
  const activeOddsTarget: BotOddsTarget =
    snapshot.activeOddsTarget === 'player' ? 'player' : 'bot';
  const replay = replayLocalMatch(
    startFen,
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
      activeOddsPresetId,
      oddsPresetId: activeOddsPresetId,
      activeOddsTarget,
      oddsTarget: activeOddsTarget,
      playerColor,
      flipped,
      clocks,
      startFen,
      fen: replay.board.fen(),
      moves: replay.history,
      paused: true,
    },
  };
}

export function resolvePlayerColor(
  choice: BotSideChoice,
  rng: () => number,
): 'w' | 'b' {
  if (choice === 'white') return 'w';
  if (choice === 'black') return 'b';
  return rng() < 0.5 ? 'w' : 'b';
}

export function buildBotPgn({
  moves,
  bot,
  playerColor,
  timeControl,
  outcome,
  startFen = START_FEN,
  date = new Date(),
}: {
  moves: readonly BotMoveEntry[];
  bot: BotPreset;
  playerColor: 'w' | 'b';
  timeControl: TimeControlPreset;
  outcome: BotGameOutcome;
  startFen?: string;
  date?: Date;
}): string {
  const chess =
    startFen && startFen !== START_FEN ? new Chess(startFen) : new Chess();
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

export function buildBotSavedGame({
  moves,
  bot,
  playerColor,
  timeControl,
  outcome,
  startFen = START_FEN,
}: {
  moves: readonly BotMoveEntry[];
  bot: BotPreset;
  playerColor: 'w' | 'b';
  timeControl: TimeControlPreset;
  outcome: BotGameOutcome;
  startFen?: string;
}): ImportedGame {
  const pgn = buildBotPgn({
    moves,
    bot,
    playerColor,
    timeControl,
    outcome,
    startFen,
  });
  const botLabel = `${bot.name} (${bot.elo})`;
  return {
    id: `bot-${randomId()}`,
    source: 'bot',
    pgn,
    white: playerColor === 'w' ? 'You' : botLabel,
    black: playerColor === 'b' ? 'You' : botLabel,
    result: outcome.result,
    playedAt: new Date().toISOString(),
    timeControl: timeControl.pgn !== '-' ? timeControl.pgn : undefined,
    savedAt: Date.now(),
  };
}

export function buildBotTimeoutOutcome(
  flaggedSide: 'w' | 'b',
  playerColor: 'w' | 'b',
  bot: BotPreset,
): BotGameOutcome {
  const winner: 'w' | 'b' = flaggedSide === 'w' ? 'b' : 'w';
  return {
    result: winner === 'w' ? '1-0' : '0-1',
    winner,
    reason: 'timeout',
    termination: 'Time forfeit',
    message:
      winner === playerColor
        ? `${bot.name} ran out of time!`
        : 'You ran out of time.',
  };
}

export function buildBotResignOutcome(
  playerColor: 'w' | 'b',
  bot: BotPreset,
): BotGameOutcome {
  const winner: 'w' | 'b' = playerColor === 'w' ? 'b' : 'w';
  return {
    result: winner === 'w' ? '1-0' : '0-1',
    winner,
    reason: 'resign',
    termination: 'Resignation',
    message: `You resigned. ${bot.name} wins.`,
  };
}

export function detectBoardOutcome(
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

export function buildBotGameState(
  raw: RawBotState,
  onlineGameActive: boolean,
): BotGameState {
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
    oddsPresetId: raw.oddsPresetId,
    oddsTarget: raw.oddsTarget,
    status: raw.status,
    paused: raw.paused,
    canContinue: raw.status === 'setup' && raw.paused,
    activeBot: getBotPreset(raw.activeBotId),
    activeTimeControl: getTimeControl(raw.activeTimeControlId),
    activeMode: raw.activeMode,
    activeOddsPresetId: raw.activeOddsPresetId,
    activeOddsTarget: raw.activeOddsTarget,
    playerColor: raw.playerColor,
    flipped: raw.flipped,
    startFen: raw.startFen,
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
      !onlineGameActive &&
      raw.activeMode === 'friendly' &&
      raw.status === 'playing' &&
      turn === raw.playerColor,
  };
}
