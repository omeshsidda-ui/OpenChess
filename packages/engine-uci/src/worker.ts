import { Stockfish } from './stockfish';
import { auditReplies } from './audit';
import { createSearch } from './native';
import { Chess } from 'chess.js';
import { rankRoot, type SearchLine } from './root';
import type { LineScore, PositionEval } from './index';

const VALUE: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
};
const MATE = 100000;
const TIMEOUT = Symbol('timeout');
let deadline = 0;
let nodes = 0;
function initializeSearch() {
  try {
    return createSearch(() => performance.now() >= deadline);
  } catch {
    // Browsers can disallow WebAssembly through content security policy.
    return undefined;
  }
}
const kernel = initializeSearch();

// chess.js's public verbose moves compute SAN for every candidate, which dominates
// short searches. These pinned 1.4.0 internals retain its legal move generator.
type RawMove = {
  from: number;
  to: number;
  piece: string;
  captured?: string;
  promotion?: string;
};
type FastChess = {
  _moves(options?: { legal: boolean }): RawMove[];
  _isKingAttacked(color: string): boolean;
  _makeMove(move: RawMove): void;
  _undoMove(): RawMove | null;
  _incPositionCount(): void;
  _decPositionCount(hash: bigint): void;
  _hash: bigint;
  _board: Array<{ type: string; color: string } | undefined>;
};
function fast(chess: Chess): FastChess {
  return chess as unknown as FastChess;
}
function square(index: number): string {
  return String.fromCharCode(97 + (index & 7)) + (8 - (index >> 4));
}
function uci(move: RawMove): string {
  return square(move.from) + square(move.to) + (move.promotion || '');
}
function evaluateBoard(chess: Chess): number {
  let score = 0;
  const board = fast(chess)._board;
  for (let index = 0; index < 128; index++) {
    if (index & 0x88) {
      index += 7;
      continue;
    }
    const piece = board[index];
    if (!piece) continue;
    const file = index & 7;
    const rank = 7 - (index >> 4);
    const advance = piece.color === 'w' ? rank : 7 - rank;
    const center = 3.5 - (Math.abs(file - 3.5) + Math.abs(rank - 3.5)) / 2;
    const positional =
      piece.type === 'p'
        ? advance * 5 + center * 2
        : piece.type === 'n'
          ? center * 12
          : piece.type === 'b'
            ? center * 6
            : piece.type === 'q'
              ? center * 2
              : 0;
    score += (piece.color === 'w' ? 1 : -1) * (VALUE[piece.type] + positional);
  }
  return Math.round(score) * (chess.turn() === 'w' ? 1 : -1);
}
// At a quiet horizon only captures and promotions need a search. Check one
// legal move for stalemate, then skip legality probes on unused quiet moves.
// After a check evasion also retain quiet mates (e.g. Légal’s Nd5#).
function horizon(
  chess: Chess,
  afterEvasion: boolean,
  cutoff: boolean,
): RawMove[] | null {
  const board = fast(chess);
  const side = chess.turn();
  const moves: RawMove[] = [];
  let legal = false;
  if (afterEvasion && performance.now() >= deadline) throw TIMEOUT;
  for (const move of board._moves({ legal: false })) {
    const tactical = move.captured || move.promotion;
    if (legal && !tactical && !afterEvasion) continue;
    board._makeMove(move);
    if (!board._isKingAttacked(side)) {
      legal = true;
      if (tactical || (afterEvasion && chess.isCheckmate())) moves.push(move);
    }
    board._undoMove();
    if (legal && cutoff) break;
  }
  return legal ? moves : null;
}
function ordered(moves: RawMove[]): RawMove[] {
  return moves.sort(
    (a, b) =>
      (b.captured ? 10 * VALUE[b.captured] - VALUE[b.piece] : 0) +
      (b.promotion ? VALUE[b.promotion] : 0) -
      ((a.captured ? 10 * VALUE[a.captured] - VALUE[a.piece] : 0) +
        (a.promotion ? VALUE[a.promotion] : 0)),
  );
}
function descend(
  chess: Chess,
  move: RawMove,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  qDepth: number,
  preferred: readonly string[],
  afterEvasion = false,
): SearchLine {
  const board = fast(chess);
  board._makeMove(move);
  board._incPositionCount();
  try {
    return search(
      chess,
      depth,
      alpha,
      beta,
      ply,
      qDepth,
      preferred,
      afterEvasion,
    );
  } finally {
    const hash = board._hash;
    board._undoMove();
    board._decPositionCount(hash);
  }
}

function search(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  qDepth = 0,
  preferred: readonly string[] = [],
  afterEvasion = false,
): SearchLine {
  if ((++nodes & 15) === 0 && performance.now() >= deadline) throw TIMEOUT;
  const inCheck = chess.isCheck();

  const quiet = depth <= 0 && !inCheck;
  let best = quiet ? evaluateBoard(chess) : -Infinity;
  const moves = quiet
    ? horizon(chess, afterEvasion, best >= beta || qDepth >= 8)
    : fast(chess)._moves();
  if (!moves || (!quiet && !moves.length))
    return { score: inCheck ? -MATE + ply : 0, pv: [] };
  if (
    chess.isDrawByFiftyMoves() ||
    chess.isInsufficientMaterial() ||
    chess.isThreefoldRepetition()
  )
    return { score: 0, pv: [] };
  // Never stand pat in check. Resolve counterchecks even at the capture cap.
  // Discard a pathological iteration before it could exceed the mate band.
  if (ply >= 100) throw TIMEOUT;
  if (quiet && qDepth >= 8) return { score: best, pv: [] };

  let pv: string[] = [];

  if (best >= beta) return { score: best, pv };
  alpha = Math.max(alpha, best);
  ordered(moves);
  const first = preferred[ply];
  if (first) {
    const index = moves.findIndex((move) => uci(move) === first);
    if (index > 0) moves.unshift(...moves.splice(index, 1));
  }
  for (const move of moves) {
    const child = descend(
      chess,
      move,
      depth - 1,
      -beta,
      -alpha,
      ply + 1,
      depth <= 0 ? qDepth + 1 : 0,
      first && uci(move) === first ? preferred : [],
      inCheck,
    );
    const score = -child.score;
    if (score > best) {
      best = score;
      pv = [uci(move), ...child.pv];
    }
    alpha = Math.max(alpha, score);
    if (alpha >= beta) break;
  }
  return { score: best, pv };
}

function asWhite(
  line: SearchLine,
  chess: Chess,
  completedDepth: number,
): LineScore {
  const whiteScore =
    line.score === 0 ? 0 : line.score * (chess.turn() === 'w' ? 1 : -1);
  const mate =
    Math.abs(whiteScore) >= MATE - 100
      ? Math.sign(whiteScore) * Math.ceil((MATE - Math.abs(whiteScore)) / 2)
      : null;
  return {
    cp: mate === null ? whiteScore : null,
    mate: mate === 0 ? 0 : mate,
    pv: line.pv,
    depth: completedDepth,
  };
}

// Sweeps usually append a single move. Replaying every prefix from scratch
// makes validating a long game quadratic, especially on mobile.
let cached:
  | { initial: string; moves: string[]; chess: Chess; prior: string[] }
  | undefined;

function rootPosition(fen: string, startFen?: string, moves?: string[]) {
  const root = new Chess(fen);
  if (moves?.length) {
    try {
      const initial = new Chess(startFen).fen();
      const prefix =
        cached?.initial === initial &&
        cached.moves.every((move, i) => moves[i] === move)
          ? cached
          : undefined;
      const chess = prefix?.chess ?? new Chess(initial);
      const prior = prefix?.prior ?? [];
      for (const move of moves.slice(prior.length)) {
        const step = chess.move({
          from: move.slice(0, 2),
          to: move.slice(2, 4),
          promotion: move.slice(4) || undefined,
        });
        if (step.lan !== move) throw Error('Invalid UCI history');
        prior.push(step.before);
      }
      if (chess.fen() === root.fen()) {
        cached = { initial, moves, chess, prior };
        return {
          chess,
          prior,
          position: 'position fen ' + initial + ' moves ' + moves.join(' '),
        };
      }
    } catch {
      // An invalid or unrelated history cannot override the supplied FEN.
    }
  }
  cached = undefined;
  return { chess: root, prior: [], position: 'position fen ' + root.fen() };
}

let stockfish: Stockfish | undefined;
let unavailable = typeof Worker === 'undefined';

self.onmessage = async (
  event: MessageEvent<{
    fen: string;
    depth?: number;
    budgetMs?: number;
    compareMove?: string;
    recommendation?: string;
    moves?: string[];
    startFen?: string;
    skillLevel?: number;
    elo?: number;
  }>,
) => {
  try {
    const { fen, moves, startFen, skillLevel, elo } = event.data;
    const { chess, position, prior } = rootPosition(fen, startFen, moves);
    const requested = Number.isFinite(event.data.depth)
      ? Math.max(1, Math.min(20, Math.floor(event.data.depth!)))
      : 5;
    const budget = Number.isFinite(event.data.budgetMs)
      ? Math.max(10, Math.min(60000, event.data.budgetMs!))
      : 1000;
    const roots = ordered(fast(chess)._moves());
    const played = roots.some((move) => uci(move) === event.data.compareMove)
      ? event.data.compareMove
      : undefined;
    if (!unavailable && roots.length && !chess.isDraw()) {
      try {
        if (!stockfish) {
          stockfish = new Stockfish();
          await stockfish.init();
        }
        deadline = performance.now() + budget;
        const result = await stockfish.evaluate({
          fen: chess.fen(),
          position,
          roots: roots.map(uci),
          played,
          recommendation: event.data.recommendation,
          depth: requested,
          budget,
          skillLevel,
          elo,
        });
        result.backend = 'stockfish';
        const evidence = result.candidates;
        // Retain independent tactical checks for special labels. They never
        // contribute scores to Stockfish's ranking.
        if (
          kernel &&
          played &&
          evidence &&
          (evidence.best.pv[0] === played ||
            evidence.runnerUp?.pv[0] === played) &&
          evidence.runnerUp &&
          performance.now() < deadline
        ) {
          kernel.prepare(chess.fen(), prior);
          if (evidence.played.mate !== null && evidence.played.pv.length > 1)
            evidence.alternativeMate = kernel.otherMate(played);
          if (!evidence.alternativeMate && performance.now() < deadline) {
            const audit = auditReplies(
              kernel,
              chess.fen(),
              prior,
              played,
              () => performance.now() >= deadline,
            );
            if (audit)
              evidence.defenses = {
                count: audit.count,
                lines: audit.lines.map((line) => asWhite(line, chess, 4)),
              };
          }
        }
        self.postMessage({ result });
        return;
      } catch (error) {
        if (error instanceof Error && error.message === 'No Stockfish score') {
          // A single tight-budget position missing a score falls back locally
          // without permanently disabling Stockfish for the rest of the review.
        } else {
          // A blocked download, unsupported WASM or stalled UCI session should
          // cost at most one failed startup per review.
          stockfish?.terminate();
          stockfish = undefined;
          unavailable = true;
        }
      }
    }
    cached = undefined;
    deadline = performance.now() + budget;
    nodes = 0;
    kernel?.prepare(chess.fen(), prior);
    let result: SearchLine & {
      comparison?: SearchLine;
      reference?: SearchLine;
      runnerUp?: SearchLine;
    } = {
      score: evaluateBoard(chess),
      pv: [] as string[],
    };
    let completedDepth = 0;
    let previous: NonNullable<PositionEval['candidates']>['previous'];
    let alternativeMate: string | null | undefined;
    let defenses: NonNullable<PositionEval['candidates']>['defenses'];
    const scoreLine = (line: SearchLine) =>
      asWhite(line, chess, completedDepth);
    const fallbackDepth =
      typeof skillLevel === 'number' || typeof elo === 'number'
        ? (() => {
            const effectiveSkill =
              typeof skillLevel === 'number' && Number.isFinite(skillLevel)
                ? Math.max(0, Math.min(20, skillLevel))
                : Math.max(
                    0,
                    Math.min(20, Math.round(((elo ?? 1500) - 800) / 70)),
                  );
            return effectiveSkill <= 2
              ? Math.min(requested, 1)
              : effectiveSkill <= 6
                ? Math.min(requested, 2)
                : effectiveSkill <= 12
                  ? Math.min(requested, 3)
                  : requested;
          })()
        : requested;
    if (!roots.length) result.score = chess.isCheck() ? -MATE : 0;
    else if (chess.isDraw()) result.score = 0;
    else
      for (let depth = 1; depth <= fallbackDepth; depth++) {
        try {
          // Seed both thresholds early, using only the last finished pass.
          const preferred = [result.pv, result.runnerUp?.pv];
          for (const [index, pv] of preferred.entries()) {
            if (!pv?.length) continue;
            const from = roots.findIndex((move) => uci(move) === pv[0]);
            if (from > index) roots.splice(index, 0, ...roots.splice(from, 1));
          }
          const lines = [...preferred, result.comparison?.pv];
          const iteration = rankRoot(
            roots,
            uci,
            (move, floor) => {
              if (kernel) {
                if (performance.now() >= deadline) throw TIMEOUT;
                const line = kernel.search(uci(move), depth - 1, -floor);
                if (!line) throw TIMEOUT;
                return line;
              }
              return descend(
                chess,
                move,
                depth - 1,
                -Infinity,
                -floor,
                1,
                0,
                lines.find((pv) => pv?.[0] === uci(move)) ?? [],
              );
            },
            played,
            played ? event.data.recommendation : undefined,
          );
          if (!iteration) break;
          if (result.comparison && result.runnerUp)
            previous = {
              best: scoreLine(result),
              played: scoreLine(result.comparison),
              ...(result.reference && {
                reference: scoreLine(result.reference),
              }),
              runnerUp: scoreLine(result.runnerUp),
            };
          result = iteration;
          completedDepth = depth;
          const mating = result.score >= MATE - 100;
          if (
            kernel &&
            depth >= 2 &&
            mating &&
            played &&
            result.pv[0] === played &&
            result.pv.length > 1 &&
            alternativeMate === undefined
          ) {
            alternativeMate = kernel.otherMate(played);
          }
          // A completed mate versus forced loss can be decisive before
          // the normal depth gate. Still audit replies at four plies.
          const decisive =
            mating && result.runnerUp && result.runnerUp.score <= -MATE + 100;
          if (
            !defenses &&
            !alternativeMate &&
            (depth === 4 || (depth >= 2 && decisive)) &&
            kernel &&
            played &&
            result.pv[0] === played &&
            result.runnerUp &&
            result.runnerUp.score < result.score
          ) {
            const audit = auditReplies(
              kernel,
              chess.fen(),
              prior,
              played,
              () => performance.now() >= deadline,
            );
            if (audit)
              defenses = {
                count: audit.count,
                lines: audit.lines.map((line) => ({
                  ...scoreLine(line),
                  depth: 4,
                })),
              };
          }
        } catch (error) {
          if (error === TIMEOUT) break;
          throw error;
        }
        if (
          performance.now() >= deadline ||
          (!played && Math.abs(result.score) >= MATE - 100)
        )
          break;
      }
    const best = scoreLine(result);
    const output: PositionEval = { ...best };
    if (result.comparison) {
      output.comparison = scoreLine(result.comparison);
      output.candidates = {
        source: 'openchess-local',
        parentFen: chess.fen(),
        backend: kernel ? 'wasm' : 'typescript',
        budgetMs: budget,
        legalMoves: roots.length,
        best,
        played: output.comparison,
        ...(result.reference && { reference: scoreLine(result.reference) }),
        ...(previous && { previous }),
        ...(defenses && { defenses }),
        ...(alternativeMate !== undefined && { alternativeMate }),
        ...(result.runnerUp ? { runnerUp: scoreLine(result.runnerUp) } : {}),
      };
    }
    self.postMessage({ result: output });
  } catch (error) {
    self.postMessage({
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
