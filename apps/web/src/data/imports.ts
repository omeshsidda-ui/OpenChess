import { Chess } from 'chess.js';
export type GameSource = 'lichess' | 'chess.com' | 'paste';
export interface ImportedGame {
  id: string;
  source: GameSource;
  pgn: string;
  white: string;
  black: string;
  result: string;
  playedAt?: string;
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
export interface ImportOptions {
  signal?: AbortSignal;
  onGame?: (game: ImportedGame) => void;
}

function header(pgn: string, name: string): string {
  const match = pgn.match(
    new RegExp(`^\\[${name}\\s+"((?:\\\\.|[^"\\\\])*)"\\]`, 'm'),
  );
  return match?.[1]?.replace(/\\([\\"])/g, '$1') || '';
}
function fromPgn(
  pgn: string,
  source: GameSource,
  fallbackId: string,
): ImportedGame {
  const url = header(pgn, 'Site');
  return {
    id: `${source}:${url || fallbackId}`,
    source,
    pgn: pgn.trim(),
    white: header(pgn, 'White') || 'Unknown',
    black: header(pgn, 'Black') || 'Unknown',
    result: header(pgn, 'Result') || '*',
    playedAt: header(pgn, 'UTCDate') || header(pgn, 'Date') || undefined,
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
/** Streams NDJSON from Lichess. onGame fires as soon as each game arrives. */
export async function importLichessGames(
  username: string,
  options: ImportOptions = {},
): Promise<ImportedGame[]> {
  const response = await checked(
    await fetch(
      `https://lichess.org/api/games/user/${userPath(username)}?max=24&pgnInJson=true&clocks=true&evals=true&opening=true`,
      { headers: { Accept: 'application/x-ndjson' }, signal: options.signal },
    ),
    'Lichess',
  );
  const games: ImportedGame[] = [];
  const consume = (line: string) => {
    if (!line.trim()) return;
    const data = JSON.parse(line) as {
      id?: string;
      pgn?: string;
      variant?: string;
      analysis?: LichessAnalysis[];
    };
    if (
      !data.pgn ||
      (data.variant &&
        data.variant !== 'standard' &&
        data.variant !== 'fromPosition')
    )
      return;
    const game = fromPgn(data.pgn, 'lichess', data.id || String(games.length));
    // Lichess embeds White-perspective evaluations in PGN comments after moves.
    try {
      const chess = new Chess();
      chess.loadPgn(data.pgn);
      const comments = new Map(
        chess.getComments().map((comment) => [comment.fen, comment.comment]),
      );
      const history = chess.history({ verbose: true });
      const evaluations: Record<number, ImportedEvaluation> = {};
      history.forEach((move, index) => {
        const score = data.analysis?.[index];
        if (typeof score?.mate === 'number') {
          evaluations[index + 1] = { mate: score.mate };
        } else if (typeof score?.eval === 'number') {
          evaluations[index + 1] = { cp: score.eval };
        } else {
          const value = comments
            .get(move.after)
            ?.match(/\[%eval\s+(#-?\d+|[+-]?[\d.]+)/)?.[1];
          if (!value) return;
          const numeric = Number(
            value.startsWith('#') ? value.slice(1) : value,
          );
          if (Number.isFinite(numeric))
            evaluations[index + 1] = value.startsWith('#')
              ? { mate: numeric }
              : { cp: Math.round(numeric * 100) };
        }
      });
      data.analysis?.forEach(({ variation, best }, index) => {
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
      if (Object.keys(evaluations).length) game.evaluations = evaluations;
    } catch {
      /* A playable PGN remains useful even if comments cannot be parsed. */
    }
    games.push(game);
    options.onGame?.(game);
  };
  if (!response.body) {
    (await response.text()).split('\n').forEach(consume);
    return games;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      pending += decoder.decode(value, { stream: true });
      const lines = pending.split('\n');
      pending = lines.pop() || '';
      lines.forEach(consume);
    }
    pending += decoder.decode();
    consume(pending);
  } finally {
    reader.releaseLock();
  }
  return games;
}
/** Fetches the most recent monthly archive, including completed public games. */
export async function importChessComGames(
  username: string,
  options: ImportOptions = {},
): Promise<ImportedGame[]> {
  const base = `https://api.chess.com/pub/player/${userPath(username)}/games`;
  const archiveResponse = await checked(
    await fetch(`${base}/archives`, { signal: options.signal }),
    'Chess.com',
  );
  const { archives } = (await archiveResponse.json()) as { archives: string[] };
  let data: {
    games?: Array<{ pgn?: string; url?: string; end_time?: number }>;
  } = {};
  // Some archives can be empty; walk back until the most recent playable month.
  for (const archive of (archives ?? []).slice(-2).reverse()) {
    const archiveUrl = new URL(archive);
    if (archiveUrl.origin !== 'https://api.chess.com')
      throw new Error('Invalid Chess.com archive URL.');
    const response = await checked(
      await fetch(archiveUrl, { signal: options.signal }),
      'Chess.com',
    );
    data = (await response.json()) as typeof data;
    if (data.games?.some((game) => game.pgn)) break;
  }
  return (data.games || [])
    .filter((item) => item.pgn)
    .reverse()
    .map((item, index) => {
      const game = fromPgn(item.pgn!, 'chess.com', item.url || String(index));
      if (item.url) {
        game.url = item.url;
        game.id = `chess.com:${item.url}`;
      }
      if (item.end_time)
        game.playedAt = new Date(item.end_time * 1000).toISOString();
      options.onGame?.(game);
      return game;
    });
}
