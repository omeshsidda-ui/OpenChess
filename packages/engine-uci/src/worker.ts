import { Chess } from 'chess.js';
import type { PositionEval } from './index';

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
  _moves(): RawMove[];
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
function ordered(chess: Chess): RawMove[] {
  return fast(chess)
    ._moves()
    .sort(
      (a, b) =>
        (b.captured ? 10 * VALUE[b.captured] - VALUE[b.piece] : 0) +
        (b.promotion ? VALUE[b.promotion] : 0) -
        ((a.captured ? 10 * VALUE[a.captured] - VALUE[a.piece] : 0) +
          (a.promotion ? VALUE[a.promotion] : 0)),
    );
}
type SearchLine = { score: number; pv: string[] };
function search(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  qDepth = 0,
  preferred: readonly string[] = [],
  compareMove?: string,
): SearchLine & { comparison?: SearchLine } {
  if ((++nodes & 15) === 0 && performance.now() >= deadline) throw TIMEOUT;
  const inCheck = chess.isCheck();

  let best = depth <= 0 && !inCheck ? evaluateBoard(chess) : -Infinity;
  let pv: string[] = [];

  if (best >= beta) return { score: best, pv };
  const allMoves = ordered(chess);
  if (allMoves.length === 0)
    return { score: inCheck ? -MATE + ply : 0, pv: [] };
  if (
    chess.isDrawByFiftyMoves() ||
    chess.isInsufficientMaterial() ||
    chess.isThreefoldRepetition()
  )
    return { score: 0, pv: [] };
  if (depth <= 0 && qDepth >= 8) return { score: evaluateBoard(chess), pv: [] };

  alpha = Math.max(alpha, best);
  const moves = allMoves.filter(
    (m) => depth > 0 || inCheck || m.captured || m.promotion,
  );
  const first = preferred[ply];
  if (first) {
    const index = moves.findIndex((move) => uci(move) === first);
    if (index > 0) moves.unshift(...moves.splice(index, 1));
  }
  let comparison: SearchLine | undefined;
  for (const move of moves) {
    const compare = compareMove && uci(move) === compareMove;
    const follows = first && uci(move) === first;
    const board = fast(chess);
    board._makeMove(move);
    board._incPositionCount();
    let child: { score: number; pv: string[] };
    try {
      child = search(
        chess,
        depth - 1,
        -beta,
        compare ? Infinity : -alpha,
        ply + 1,
        depth <= 0 ? qDepth + 1 : 0,
        follows ? preferred : [],
      );
    } finally {
      const hash = board._hash;
      board._undoMove();
      board._decPositionCount(hash);
    }
    const score = -child.score;
    if (compare) comparison = { score, pv: [uci(move), ...child.pv] };
    if (score > best) {
      best = score;
      pv = [uci(move), ...child.pv];
    }
    alpha = Math.max(alpha, score);
    if (alpha >= beta) break;
  }
  return { score: best, pv, comparison };
}

self.onmessage = (
  event: MessageEvent<{
    fen: string;
    depth?: number;
    budgetMs?: number;
    compareMove?: string;
    moves?: string[];
    startFen?: string;
  }>,
) => {
  try {
    const { fen, moves, startFen } = event.data;
    let chess = new Chess(fen);
    // Preserve repetition history when a matching, valid game history is supplied.
    if (moves?.length) {
      try {
        const history = new Chess(startFen);
        for (const move of moves)
          history.move({
            from: move.slice(0, 2),
            to: move.slice(2, 4),
            promotion: move.slice(4) || undefined,
          });
        if (history.fen() === chess.fen()) chess = history;
      } catch {
        /* The requested FEN remains authoritative. */
      }
    }
    const requested = Number.isFinite(event.data.depth)
      ? Math.max(1, Math.min(20, Math.floor(event.data.depth!)))
      : 5;
    const budget = Number.isFinite(event.data.budgetMs)
      ? Math.max(10, Math.min(60000, event.data.budgetMs!))
      : 1000;
    deadline = performance.now() + budget;
    nodes = 0;
    let result: SearchLine & { comparison?: SearchLine } = {
      score: evaluateBoard(chess),
      pv: [] as string[],
    };
    let completedDepth = 0;
    if (chess.isCheckmate()) result.score = -MATE;
    else if (chess.isDraw()) result.score = 0;
    else
      for (let depth = 1; depth <= requested; depth++) {
        try {
          result = search(
            chess,
            depth,
            -Infinity,
            Infinity,
            0,
            0,
            result.pv,
            event.data.compareMove,
          );
          completedDepth = depth;
        } catch (error) {
          if (error === TIMEOUT) break;
          throw error;
        }
        if (
          performance.now() >= deadline ||
          Math.abs(result.score) >= MATE - 100
        )
          break;
      }
    const asWhite = (line: SearchLine): PositionEval => {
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
    };
    const output = asWhite(result);
    if (result.comparison) output.comparison = asWhite(result.comparison);
    self.postMessage({ result: output });
  } catch (error) {
    self.postMessage({
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
