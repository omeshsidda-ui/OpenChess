import { Chess } from 'chess.js';
import {
  START_FEN,
  formatPgnDate,
  parseUciMove,
  type ClockAnchor,
  type MoveLogEntry,
} from '@/shared/board/playGameShared';
import type { ImportedGame } from '@/shared/data';
import { randomId } from '@/shared/lib/randomId';
import { parseClkToMs } from './watchParsers';
import type {
  LiveGameInitPayload,
  LiveGameMovePayload,
  TvFeaturedPayload,
  TvFenPayload,
} from './watchStreams';
import {
  WATCH_TV_CHANNELS,
  type WatchBroadcastBoard,
  type WatchLiveGameState,
  type WatchPlayer,
  type WatchTvChannelKey,
} from './watchTypes';

function extractHeader(pgn: string, tag: string): string | undefined {
  const match = pgn.match(new RegExp(`^\\[${tag}\\s+"([^"]*)"\\]`, 'm'));
  const val = match?.[1]?.trim();
  return val && val !== '?' ? val : undefined;
}

function activeTurnFromFen(fen: string): 'w' | 'b' {
  const parts = fen.split(' ');
  return parts[1] === 'b' ? 'b' : 'w';
}

function isFinishedStatus(status: string): boolean {
  return (
    status !== '*' &&
    status !== 'started' &&
    status !== 'created' &&
    status.length > 0
  );
}

export function buildClockAnchor(
  clocksMs: { w: number; b: number } | undefined,
  fen: string,
  status: string,
  now = performance.now(),
): ClockAnchor | null {
  if (!clocksMs || isFinishedStatus(status)) return null;
  return {
    snapshot: clocksMs,
    turn: activeTurnFromFen(fen),
    startedAt: now,
  };
}

export interface ParsedBroadcastPgn {
  white: WatchPlayer;
  black: WatchPlayer;
  event?: string;
  round?: string;
  result: string;
  eco?: string;
  openingName?: string;
  initialFen: string;
  fen: string;
  moves: MoveLogEntry[];
  lastMove?: string;
  clocksMs?: { w: number; b: number };
  pgn: string;
}

/**
 * Parse a single broadcast PGN (including `[%clk ...]` annotations) into
 * structured player metadata, full `MoveLogEntry[]`, latest FEN, and clocks.
 */
export function parseBroadcastPgnGame(pgn: string): ParsedBroadcastPgn | null {
  const whiteName = extractHeader(pgn, 'White') ?? 'White';
  const blackName = extractHeader(pgn, 'Black') ?? 'Black';
  const whiteElo = Number(extractHeader(pgn, 'WhiteElo'));
  const blackElo = Number(extractHeader(pgn, 'BlackElo'));
  const result = extractHeader(pgn, 'Result') ?? '*';
  const initialFen = extractHeader(pgn, 'FEN') ?? START_FEN;

  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
  } catch {
    return null;
  }

  const history = chess.history({ verbose: true });
  const commentsByFen = new Map<string, string>();
  for (const item of chess.getComments()) {
    commentsByFen.set(item.fen, item.comment);
  }

  const replay = new Chess(initialFen);
  const moves: MoveLogEntry[] = [];
  let lastWhiteMs: number | undefined;
  let lastBlackMs: number | undefined;

  for (let i = 0; i < history.length; i++) {
    const move = history[i];
    const applied = replay.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion,
    });
    if (!applied) break;
    const fenAfter = replay.fen();
    const comment = commentsByFen.get(fenAfter);
    const clkMs = comment ? parseClkToMs(comment) : undefined;
    if (clkMs !== undefined) {
      if (applied.color === 'w') lastWhiteMs = clkMs;
      else lastBlackMs = clkMs;
    }
    const clocksAfter =
      lastWhiteMs !== undefined && lastBlackMs !== undefined
        ? { w: lastWhiteMs, b: lastBlackMs }
        : undefined;
    moves.push({
      id: `m-${i + 1}`,
      ply: i + 1,
      san: applied.san,
      uci: `${applied.from}${applied.to}${applied.promotion ?? ''}`,
      fen: fenAfter,
      clocksAfter,
    });
  }

  const clocksMs =
    lastWhiteMs !== undefined && lastBlackMs !== undefined
      ? { w: lastWhiteMs, b: lastBlackMs }
      : undefined;

  return {
    white: {
      name: whiteName,
      title: extractHeader(pgn, 'WhiteTitle'),
      rating: Number.isFinite(whiteElo) && whiteElo > 0 ? whiteElo : undefined,
      clockMs: lastWhiteMs,
    },
    black: {
      name: blackName,
      title: extractHeader(pgn, 'BlackTitle'),
      rating: Number.isFinite(blackElo) && blackElo > 0 ? blackElo : undefined,
      clockMs: lastBlackMs,
    },
    event: extractHeader(pgn, 'Event'),
    round: extractHeader(pgn, 'Round'),
    result,
    eco: extractHeader(pgn, 'ECO'),
    openingName: extractHeader(pgn, 'Opening'),
    initialFen,
    fen: replay.fen(),
    moves,
    lastMove: moves.at(-1)?.uci,
    clocksMs,
    pgn,
  };
}

export function normalizePlayerKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Match a streamed PGN back to a specific board in a broadcast round. */
export function matchBroadcastPgnToBoard(
  board: WatchBroadcastBoard,
  parsed: ParsedBroadcastPgn,
): boolean {
  const bW = normalizePlayerKey(board.white.name);
  const bB = normalizePlayerKey(board.black.name);
  const pW = normalizePlayerKey(parsed.white.name);
  const pB = normalizePlayerKey(parsed.black.name);
  if (bW && bB && bW === pW && bB === pB) return true;
  if (
    board.white.fideId &&
    board.black.fideId &&
    parsed.pgn.includes(`[WhiteFideId "${board.white.fideId}"]`) &&
    parsed.pgn.includes(`[BlackFideId "${board.black.fideId}"]`)
  ) {
    return true;
  }
  return false;
}

export function createBroadcastLiveState({
  tourId,
  tourName,
  roundId,
  roundName,
  board,
}: {
  tourId: string;
  tourName: string;
  roundId: string;
  roundName: string;
  board: WatchBroadcastBoard;
}): WatchLiveGameState {
  const clocksMs =
    board.white.clockMs !== undefined && board.black.clockMs !== undefined
      ? { w: board.white.clockMs, b: board.black.clockMs }
      : undefined;

  return {
    source: 'broadcast',
    streamKey: `broadcast:${roundId}:${board.id}`,
    title: tourName,
    subtitle: roundName,
    tourId,
    roundId,
    gameId: board.id,
    white: board.white,
    black: board.black,
    initialFen: START_FEN,
    fen: board.fen,
    moves: [],
    lastMove: board.lastMove,
    clocksMs,
    clockAnchor: buildClockAnchor(clocksMs, board.fen, board.status),
    status: board.status,
    openingName: board.openingName,
    eco: board.eco,
    pgn: board.pgn,
  };
}

export function applyBroadcastPgnToLiveState(
  prev: WatchLiveGameState,
  parsed: ParsedBroadcastPgn,
): WatchLiveGameState {
  const clocksMs = parsed.clocksMs ?? prev.clocksMs;
  return {
    ...prev,
    white: {
      ...prev.white,
      name: parsed.white.name || prev.white.name,
      title: parsed.white.title ?? prev.white.title,
      rating: parsed.white.rating ?? prev.white.rating,
      clockMs: parsed.white.clockMs ?? prev.white.clockMs,
    },
    black: {
      ...prev.black,
      name: parsed.black.name || prev.black.name,
      title: parsed.black.title ?? prev.black.title,
      rating: parsed.black.rating ?? prev.black.rating,
      clockMs: parsed.black.clockMs ?? prev.black.clockMs,
    },
    initialFen: parsed.initialFen,
    fen: parsed.fen,
    moves: parsed.moves,
    lastMove: parsed.lastMove ?? prev.lastMove,
    clocksMs,
    clockAnchor: buildClockAnchor(clocksMs, parsed.fen, parsed.result),
    status: parsed.result,
    openingName: parsed.openingName ?? prev.openingName,
    eco: parsed.eco ?? prev.eco,
    pgn: parsed.pgn,
  };
}

export function applyTvFeaturedEvent(
  channel: WatchTvChannelKey,
  payload: TvFeaturedPayload,
): WatchLiveGameState {
  const meta =
    WATCH_TV_CHANNELS.find((c) => c.key === channel) ?? WATCH_TV_CHANNELS[0];
  const whiteRaw = payload.players.find((p) => p.color === 'white');
  const blackRaw = payload.players.find((p) => p.color === 'black');

  const white: WatchPlayer = {
    name: whiteRaw?.user?.name ?? 'White',
    title: whiteRaw?.user?.title,
    rating: whiteRaw?.rating,
    clockMs:
      whiteRaw?.seconds !== undefined
        ? Math.max(0, whiteRaw.seconds * 1000)
        : undefined,
  };
  const black: WatchPlayer = {
    name: blackRaw?.user?.name ?? 'Black',
    title: blackRaw?.user?.title,
    rating: blackRaw?.rating,
    clockMs:
      blackRaw?.seconds !== undefined
        ? Math.max(0, blackRaw.seconds * 1000)
        : undefined,
  };
  const clocksMs =
    white.clockMs !== undefined && black.clockMs !== undefined
      ? { w: white.clockMs, b: black.clockMs }
      : undefined;

  return {
    source: 'tv',
    streamKey: `tv:${channel}:${payload.id}`,
    title: `Lichess TV · ${meta.label}`,
    subtitle: 'Auto-updating featured game',
    channel,
    gameId: payload.id,
    white,
    black,
    initialFen: payload.fen,
    fen: payload.fen,
    moves: [],
    clocksMs,
    clockAnchor: buildClockAnchor(clocksMs, payload.fen, 'started'),
    status: 'started',
  };
}

export function applyLiveGameInitEvent(
  payload: LiveGameInitPayload,
): WatchLiveGameState {
  const whiteRaw = payload.players?.white;
  const blackRaw = payload.players?.black;
  const initialFen = payload.initialFen ?? START_FEN;
  const fen = payload.fen ?? initialFen;
  const status =
    typeof payload.status === 'string'
      ? payload.status
      : (payload.status?.name ?? 'started');
  const clocksMs =
    payload.wc !== undefined && payload.bc !== undefined
      ? { w: Math.max(0, payload.wc * 1000), b: Math.max(0, payload.bc * 1000) }
      : undefined;

  return {
    source: 'game',
    streamKey: `game:${payload.id}`,
    title: payload.speed
      ? `Live ${payload.speed[0].toUpperCase()}${payload.speed.slice(1)}`
      : 'Playing Now',
    subtitle: payload.opening?.name,
    gameId: payload.id,
    white: {
      name:
        whiteRaw?.user?.name ??
        (whiteRaw?.aiLevel ? `Stockfish Lv.${whiteRaw.aiLevel}` : 'White'),
      title: whiteRaw?.user?.title,
      rating: whiteRaw?.rating,
      clockMs: clocksMs?.w,
    },
    black: {
      name:
        blackRaw?.user?.name ??
        (blackRaw?.aiLevel ? `Stockfish Lv.${blackRaw.aiLevel}` : 'Black'),
      title: blackRaw?.user?.title,
      rating: blackRaw?.rating,
      clockMs: clocksMs?.b,
    },
    initialFen: fen,
    fen,
    moves: [],
    lastMove: payload.lastMove,
    clocksMs,
    clockAnchor: buildClockAnchor(clocksMs, fen, status),
    status,
    openingName: payload.opening?.name,
    eco: payload.opening?.eco,
  };
}

export function applyStreamFenUpdate(
  prev: WatchLiveGameState,
  payload: TvFenPayload | LiveGameMovePayload,
): WatchLiveGameState {
  const nextStatus =
    'status' in payload && payload.status
      ? typeof payload.status === 'string'
        ? payload.status
        : (payload.status.name ?? prev.status)
      : prev.status;

  const clocksMs =
    payload.wc !== undefined && payload.bc !== undefined
      ? { w: Math.max(0, payload.wc * 1000), b: Math.max(0, payload.bc * 1000) }
      : prev.clocksMs;

  let nextMoves = prev.moves;
  if (payload.lm && payload.fen !== prev.fen) {
    try {
      const chess = new Chess(prev.fen);
      const parsed = parseUciMove(payload.lm);
      const applied = chess.move(parsed);
      if (applied) {
        const entry: MoveLogEntry = {
          id: `m-${prev.moves.length + 1}`,
          ply: prev.moves.length + 1,
          san: applied.san,
          uci: payload.lm,
          fen: payload.fen,
          clocksAfter: clocksMs,
        };
        nextMoves = [...prev.moves, entry];
      }
    } catch {
      // Mid-stream jump or skipped ply: keep authoritative FEN safely.
    }
  }

  return {
    ...prev,
    fen: payload.fen,
    lastMove: payload.lm ?? prev.lastMove,
    moves: nextMoves,
    clocksMs,
    clockAnchor: buildClockAnchor(clocksMs, payload.fen, nextStatus),
    status: nextStatus,
  };
}

/** Build fallback PGN when reviewing a live TV/Game whose export failed. */
export function buildFallbackWatchPgn(state: WatchLiveGameState): string {
  if (state.pgn) return state.pgn;
  const headers = [
    `[Event "${state.title.replace(/"/g, "'")}"]`,
    `[Site "Lichess Watch"]`,
    `[Date "${formatPgnDate(new Date())}"]`,
    `[White "${state.white.name.replace(/"/g, "'")}"]`,
    `[Black "${state.black.name.replace(/"/g, "'")}"]`,
    `[Result "${state.status === 'started' ? '*' : state.status}"]`,
  ];
  if (state.initialFen !== START_FEN) {
    headers.push('[SetUp "1"]', `[FEN "${state.initialFen}"]`);
  }
  const tokens: string[] = [];
  for (let i = 0; i < state.moves.length; i++) {
    const m = state.moves[i];
    if (i % 2 === 0) tokens.push(`${Math.floor(i / 2) + 1}.`);
    tokens.push(m.san);
  }
  return `${headers.join('\n')}\n\n${tokens.join(' ')} *`;
}

export function buildImportedWatchGame(
  state: WatchLiveGameState,
  pgn: string,
): ImportedGame {
  return {
    id: `watch-${state.gameId ?? randomId()}`,
    source: 'lichess',
    white: state.white.name,
    black: state.black.name,
    result:
      state.status === 'started' || state.status === 'created'
        ? '*'
        : state.status,
    pgn,
  };
}
