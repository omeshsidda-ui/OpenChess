import { Chess } from 'chess.js';
import { providerFetch } from './provider-fetch';

export type GameSource =
  'lichess' | 'chess.com' | 'paste' | 'bot' | 'pass-and-play';
export interface ImportedGame {
  id: string;
  source: GameSource;
  pgn: string;
  white: string;
  black: string;
  result: string;
  playedAt?: string;
  timeControl?: string;
  url?: string;
  savedAt?: number;
  accuracy?: { white: number | null; black: number | null };
  evaluations?: Record<number, ImportedEvaluation>;
}
type ImportedEvaluation = { cp?: number; mate?: number; pv?: string[] };
type LichessAnalysis = {
  eval?: number;
  mate?: number;
  variation?: string;
  best?: string;
};
type LichessGamePayload = {
  id?: string;
  pgn?: string;
  variant?: string;
  status?: string;
  lastMoveAt?: number;
  clock?: { initial?: number; increment?: number };
  players?: {
    white?: { accuracy?: number };
    black?: { accuracy?: number };
  };
  analysis?: LichessAnalysis[];
};
type ChessComGamePayload = {
  pgn?: string;
  url?: string;
  end_time?: number;
  rules?: string;
  time_control?: string;
};
export interface ImportOptions {
  signal?: AbortSignal;
  onGame?: (game: ImportedGame) => void;
  limit?: number;
}

const STANDARD_VARIANT_RE = /^(standard|chess|from position|fromposition)$/i;
const FINISHED_RESULTS = new Set(['1-0', '0-1', '1/2-1/2']);
const UNFINISHED_LICHESS_STATUSES = new Set([
  'created',
  'started',
  'aborted',
  'noStart',
  'variantEnd',
]);
const MAX_CHESSCOM_ARCHIVE_MONTHS = 12;

function normalizeLimit(limit?: number): number | undefined {
  if (limit === undefined) return undefined;
  if (!Number.isFinite(limit)) return 0;
  return Math.max(0, Math.floor(limit));
}

function throwIfAborted(signal?: AbortSignal): void {
  if (!signal?.aborted) return;
  if (typeof signal.throwIfAborted === 'function') {
    signal.throwIfAborted();
  }
  throw new DOMException('The operation was aborted.', 'AbortError');
}

export function pgnHeader(pgn: string, name: string): string {
  const match = pgn.match(
    new RegExp(`^\\[${name}\\s+"((?:\\\\.|[^"\\\\])*)"\\]`, 'm'),
  );
  return match?.[1]?.replace(/\\([\\"])/g, '$1') || '';
}

function normalizeTimeControl(raw?: string): string | undefined {
  const value = raw?.trim();
  if (!value || value === '-' || value === '?') return undefined;
  return value;
}

function isStandardVariant(pgn: string, providerVariant?: string): boolean {
  if (providerVariant && !STANDARD_VARIANT_RE.test(providerVariant)) {
    return false;
  }
  const pgnVariant = pgnHeader(pgn, 'Variant');
  if (pgnVariant && !STANDARD_VARIANT_RE.test(pgnVariant)) {
    return false;
  }
  return true;
}

function isFinishedResult(pgn: string): boolean {
  return FINISHED_RESULTS.has(pgnHeader(pgn, 'Result').trim());
}

function parsePlayableChess(pgn: string): Chess | null {
  try {
    const chess = new Chess();
    chess.loadPgn(pgn);
    return chess.history().length > 0 ? chess : null;
  } catch {
    return null;
  }
}

function playedAtMs(game: ImportedGame, pgn: string): number {
  if (game.playedAt) {
    if (/^\d{4}\.\d{2}\.\d{2}$/.test(game.playedAt)) {
      const datePart = game.playedAt.replace(/\./g, '-');
      const utcTime = pgnHeader(pgn, 'UTCTime');
      const ms = Date.parse(utcTime ? `${datePart}T${utcTime}Z` : datePart);
      if (Number.isFinite(ms)) return ms;
    } else {
      const ms = Date.parse(game.playedAt);
      if (Number.isFinite(ms)) return ms;
    }
  }
  const rawDate = pgnHeader(pgn, 'UTCDate') || pgnHeader(pgn, 'Date');
  if (rawDate && !rawDate.includes('?')) {
    const datePart = rawDate.replace(/\./g, '-');
    const utcTime = pgnHeader(pgn, 'UTCTime');
    const ms = Date.parse(utcTime ? `${datePart}T${utcTime}Z` : datePart);
    if (Number.isFinite(ms)) return ms;
  }
  return 0;
}

function fromPgn(
  pgn: string,
  source: GameSource,
  fallbackId: string,
): ImportedGame {
  const url = pgnHeader(pgn, 'Site');
  return {
    id: `${source}:${url || fallbackId}`,
    source,
    pgn: pgn.trim(),
    white: pgnHeader(pgn, 'White') || 'Unknown',
    black: pgnHeader(pgn, 'Black') || 'Unknown',
    result: pgnHeader(pgn, 'Result') || '*',
    playedAt: pgnHeader(pgn, 'UTCDate') || pgnHeader(pgn, 'Date') || undefined,
    timeControl: normalizeTimeControl(pgnHeader(pgn, 'TimeControl')),
    url: /^https?:\/\//.test(url) ? url : undefined,
  };
}

function userPath(username: string): string {
  const value = username.trim();
  if (!value || !/^[a-zA-Z0-9_-]{1,50}$/.test(value))
    throw new Error('Enter a valid username.');
  return encodeURIComponent(value);
}

async function checked(response: Response, service: string): Promise<Response> {
  if (response.status === 404) {
    throw new Error(
      `${service} could not return public games (404). Check the username or paste an exported PGN.`,
    );
  }
  if (response.status === 429) {
    throw new Error(
      `${service} is limiting requests. Wait a minute or paste a PGN.`,
    );
  }
  if (!response.ok) {
    throw new Error(
      `${service} could not return games (${response.status}). Try again or paste a PGN.`,
    );
  }
  return response;
}

function extractLichessEvaluations(
  chess: Chess,
  analysis?: LichessAnalysis[],
): Record<number, ImportedEvaluation> | undefined {
  const comments = new Map(
    chess.getComments().map((comment) => [comment.fen, comment.comment]),
  );
  const history = chess.history({ verbose: true });
  const evaluations: Record<number, ImportedEvaluation> = {};
  history.forEach((move, index) => {
    const score = analysis?.[index];
    if (typeof score?.mate === 'number') {
      evaluations[index + 1] = { mate: score.mate };
    } else if (typeof score?.eval === 'number') {
      evaluations[index + 1] = { cp: score.eval };
    } else {
      const value = comments
        .get(move.after)
        ?.match(/\[%eval\s+(#-?\d+|[+-]?[\d.]+)/)?.[1];
      if (!value) return;
      const numeric = Number(value.startsWith('#') ? value.slice(1) : value);
      if (Number.isFinite(numeric))
        evaluations[index + 1] = value.startsWith('#')
          ? { mate: numeric }
          : { cp: Math.round(numeric * 100) };
    }
  });
  analysis?.forEach(({ variation, best }, index) => {
    if (!history[index] || (!variation && !best)) return;
    const board = new Chess(history[index].before);
    const pv: string[] = [];
    for (const san of (variation ?? '').split(/\s+/).filter(Boolean)) {
      try {
        const move = board.move(san);
        pv.push(move.from + move.to + (move.promotion ?? ''));
      } catch {
        break;
      }
    }
    if (!pv.length && best && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(best))
      pv.push(best);
    if (pv.length) evaluations[index] = { ...evaluations[index], pv };
  });
  return Object.keys(evaluations).length ? evaluations : undefined;
}

function orderArchivesNewestFirst(archives: string[]): string[] {
  const reversed = [...archives].reverse();
  const parsed = reversed.map((url, index) => {
    const match = url.match(/\/(\d{4})\/(\d{2})\/?$/);
    return {
      url,
      index,
      ym: match ? Number(match[1]) * 100 + Number(match[2]) : null,
    };
  });
  if (parsed.every((entry) => entry.ym !== null)) {
    parsed.sort((a, b) => b.ym! - a.ym! || a.index - b.index);
  }
  return parsed.map((entry) => entry.url);
}

/** Streams NDJSON from Lichess. onGame fires as soon as each game arrives. */
export async function importLichessGames(
  username: string,
  options: ImportOptions = {},
): Promise<ImportedGame[]> {
  throwIfAborted(options.signal);
  const encodedUser = userPath(username);
  const limit = normalizeLimit(options.limit);
  if (limit === 0) return [];

  const max = limit ?? 24;
  const query = new URLSearchParams({
    max: String(max),
    pgnInJson: 'true',
    clocks: 'true',
    evals: 'true',
    accuracy: 'true',
    opening: 'true',
  });
  if (limit !== undefined) {
    query.set('ongoing', 'false');
    query.set('finished', 'true');
  }

  const response = await checked(
    await providerFetch(
      `https://lichess.org/api/games/user/${encodedUser}?${query.toString()}`,
      { headers: { Accept: 'application/x-ndjson' }, signal: options.signal },
    ),
    'Lichess',
  );
  throwIfAborted(options.signal);

  const entries: Array<{ game: ImportedGame; sortMs: number }> = [];
  const seen = new Set<string>();

  const consume = (line: string) => {
    throwIfAborted(options.signal);
    if (!line.trim()) return;
    if (limit !== undefined && entries.length >= limit) return;

    const data = JSON.parse(line) as LichessGamePayload;
    if (!data.pgn || !isStandardVariant(data.pgn, data.variant)) return;

    let playableChess: Chess | null = null;
    if (limit !== undefined) {
      if (data.status && UNFINISHED_LICHESS_STATUSES.has(data.status)) return;
      if (!isFinishedResult(data.pgn)) return;
      playableChess = parsePlayableChess(data.pgn);
      if (!playableChess) return;
    }

    const game = fromPgn(
      data.pgn,
      'lichess',
      data.id || String(entries.length),
    );
    if (seen.has(game.id)) return;
    seen.add(game.id);

    if (
      typeof data.lastMoveAt === 'number' &&
      Number.isFinite(data.lastMoveAt)
    ) {
      game.playedAt = new Date(data.lastMoveAt).toISOString();
    }
    if (
      !game.timeControl &&
      data.clock &&
      typeof data.clock.initial === 'number' &&
      Number.isFinite(data.clock.initial)
    ) {
      const increment =
        typeof data.clock.increment === 'number' &&
        Number.isFinite(data.clock.increment)
          ? data.clock.increment
          : 0;
      game.timeControl = `${data.clock.initial}+${increment}`;
    }

    const whiteAcc =
      typeof data.players?.white?.accuracy === 'number' &&
      Number.isFinite(data.players.white.accuracy)
        ? data.players.white.accuracy
        : null;
    const blackAcc =
      typeof data.players?.black?.accuracy === 'number' &&
      Number.isFinite(data.players.black.accuracy)
        ? data.players.black.accuracy
        : null;
    if (whiteAcc !== null || blackAcc !== null) {
      game.accuracy = { white: whiteAcc, black: blackAcc };
    }

    // Lichess embeds White-perspective evaluations in PGN comments after moves.
    try {
      const chess = playableChess ?? new Chess();
      if (!playableChess) chess.loadPgn(data.pgn);
      const evaluations = extractLichessEvaluations(chess, data.analysis);
      if (evaluations) game.evaluations = evaluations;
    } catch {
      /* A playable PGN remains useful even if comments cannot be parsed. */
    }

    entries.push({ game, sortMs: playedAtMs(game, data.pgn) });
    options.onGame?.(game);
  };

  if (!response.body) {
    for (const line of (await response.text()).split('\n')) {
      consume(line);
      if (limit !== undefined && entries.length >= limit) break;
    }
  } else {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let pending = '';
    let streamDone = false;
    try {
      while (true) {
        throwIfAborted(options.signal);
        if (limit !== undefined && entries.length >= limit) break;
        const { value, done } = await reader.read();
        if (done) {
          streamDone = true;
          break;
        }
        pending += decoder.decode(value, { stream: true });
        const lines = pending.split('\n');
        pending = lines.pop() || '';
        for (const line of lines) {
          consume(line);
          if (limit !== undefined && entries.length >= limit) break;
        }
      }
      if (limit === undefined || entries.length < limit) {
        pending += decoder.decode();
        consume(pending);
      }
    } finally {
      if (!streamDone) {
        try {
          await reader.cancel();
        } catch {
          /* Ignore stream cancellation errors during early exit or abort. */
        }
      }
      reader.releaseLock();
    }
  }

  if (limit !== undefined) {
    entries.sort((a, b) => b.sortMs - a.sortMs);
    return entries.slice(0, limit).map((entry) => entry.game);
  }
  return entries.map((entry) => entry.game);
}

/** Fetches Chess.com monthly archives, or fills `options.limit` newest-first across bounded months. */
export async function importChessComGames(
  username: string,
  options: ImportOptions = {},
): Promise<ImportedGame[]> {
  throwIfAborted(options.signal);
  const encodedUser = userPath(username);
  const limit = normalizeLimit(options.limit);
  if (limit === 0) return [];

  const base = `https://api.chess.com/pub/player/${encodedUser}/games`;
  const archiveResponse = await checked(
    await providerFetch(`${base}/archives`, { signal: options.signal }),
    'Chess.com',
  );
  throwIfAborted(options.signal);
  const { archives } = (await archiveResponse.json()) as {
    archives?: string[];
  };

  if (limit === undefined) {
    let data: { games?: ChessComGamePayload[] } = {};
    // Some archives can be empty; walk back until the most recent playable month.
    for (const archive of (archives ?? []).slice(-2).reverse()) {
      throwIfAborted(options.signal);
      const archiveUrl = new URL(archive);
      if (archiveUrl.origin !== 'https://api.chess.com')
        throw new Error('Invalid Chess.com archive URL.');
      const response = await checked(
        await providerFetch(archiveUrl, { signal: options.signal }),
        'Chess.com',
      );
      data = (await response.json()) as typeof data;
      if (data.games?.some((game) => game.pgn)) break;
    }
    return (data.games || [])
      .filter((item) => item.pgn)
      .reverse()
      .map((item, index) => {
        throwIfAborted(options.signal);
        const game = fromPgn(item.pgn!, 'chess.com', item.url || String(index));
        if (item.url) {
          game.url = item.url;
          game.id = `chess.com:${item.url}`;
        }
        if (item.end_time)
          game.playedAt = new Date(item.end_time * 1000).toISOString();
        const timeControl = normalizeTimeControl(item.time_control);
        if (timeControl) game.timeControl = timeControl;
        options.onGame?.(game);
        return game;
      });
  }

  const orderedArchives = orderArchivesNewestFirst(archives ?? []).slice(
    0,
    MAX_CHESSCOM_ARCHIVE_MONTHS,
  );
  const byId = new Map<string, { game: ImportedGame; sortMs: number }>();

  for (const archive of orderedArchives) {
    throwIfAborted(options.signal);
    const archiveUrl = new URL(archive);
    if (archiveUrl.origin !== 'https://api.chess.com')
      throw new Error('Invalid Chess.com archive URL.');
    const response = await checked(
      await providerFetch(archiveUrl, { signal: options.signal }),
      'Chess.com',
    );
    throwIfAborted(options.signal);
    const data = (await response.json()) as { games?: ChessComGamePayload[] };

    // Order cheap metadata first. Large archives can contain thousands of PGNs.
    const candidates = (data.games ?? [])
      .slice()
      .reverse()
      .sort((a, b) => (b.end_time ?? 0) - (a.end_time ?? 0));
    for (const [index, item] of candidates.entries()) {
      if (byId.size >= limit) break;
      if (!item.pgn) continue;
      if (!isStandardVariant(item.pgn, item.rules)) continue;
      if (!isFinishedResult(item.pgn)) continue;
      if (!parsePlayableChess(item.pgn)) continue;

      const game = fromPgn(
        item.pgn,
        'chess.com',
        item.url || `${archiveUrl.pathname}:${index}`,
      );
      if (item.url) {
        game.url = item.url;
        game.id = `chess.com:${item.url}`;
      }
      if (typeof item.end_time === 'number' && Number.isFinite(item.end_time)) {
        game.playedAt = new Date(item.end_time * 1000).toISOString();
      }
      const timeControl = normalizeTimeControl(item.time_control);
      if (timeControl) game.timeControl = timeControl;

      const sortMs = playedAtMs(game, item.pgn);
      const existing = byId.get(game.id);
      if (!existing || sortMs > existing.sortMs) {
        byId.set(game.id, { game, sortMs });
      }
    }

    if (byId.size >= limit) break;
  }

  throwIfAborted(options.signal);
  const sorted = Array.from(byId.values())
    .sort((a, b) => b.sortMs - a.sortMs)
    .slice(0, limit)
    .map((entry) => entry.game);
  sorted.forEach((game) => options.onGame?.(game));
  return sorted;
}
