import { Chess, type Square, type Color } from 'chess.js';
import { drawingDefense } from './drawing-defense';

export { drawingDefense, gradeRetry } from './drawing-defense';

export type ReviewNode = {
  id: string;
  fen: string;
  san: string | null;
  uci: string | null;
};
/** Engine scores are always from White's point of view. PV entries are UCI moves. */
export type Evaluation = {
  cp: number | null;
  mate: number | null;
  pv: readonly string[];
  depth: number;
};
export type MoveLabel =
  | 'book'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder'
  | 'unscored';
export type CoachingLine = {
  moves: readonly string[];
  source: 'engine' | 'checkmate' | 'tablebase';
};
export type CoachingLines = {
  played?: CoachingLine;
  alternative?: CoachingLine;
};
export type MoveReview = {
  label: MoveLabel;
  coach: string;
  bestMove: string | null;
  lines?: CoachingLines;
  /** Expected win percentage points lost, from the mover's perspective. */ loss:
    | number
    | null;
};
export type ReviewReport = {
  moves: Record<string, MoveReview>;
  turningPoints: string[];
  accuracy: { white: number | null; black: number | null };
};

// Convert white-centric engine scores to an approximate expected score (0–100).
function score(e: Evaluation | undefined, fen: string): number | null {
  if (!e) return null;
  if (e.mate !== null && Number.isFinite(e.mate)) {
    if (e.mate > 0) return 100;
    if (e.mate < 0) return 0;
    try {
      const board = new Chess(fen);
      return board.isCheckmate() ? (board.turn() === 'w' ? 0 : 100) : null;
    } catch {
      return null;
    }
  }
  if (e.cp !== null && Number.isFinite(e.cp))
    return 100 / (1 + Math.exp(-0.00368208 * e.cp));
  return null;
}
function play(chess: Chess, uci: string): boolean {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return false;
  try {
    return !!chess.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4],
    });
  } catch {
    return false;
  }
}
function legalPV(
  fen: string,
  pv: readonly string[],
): { board: Chess; moves: string[] } | null {
  try {
    const board = new Chess(fen);
    const moves: string[] = [];
    for (const move of pv) {
      if (board.isGameOver() || !play(board, move)) break;
      moves.push(move);
    }
    return { board, moves };
  } catch {
    return null;
  }
}
function pieceName(type: string): string {
  return (
    (
      {
        n: 'knight',
        b: 'bishop',
        r: 'rook',
        q: 'queen',
        p: 'pawn',
        k: 'king',
      } as Record<string, string>
    )[type] ?? 'piece'
  );
}
function tacticalCoach(
  before: ReviewNode,
  after: ReviewNode,
  line: ReturnType<typeof legalPV>,
  reply: ReturnType<typeof legalPV>,
  mover: Color,
): string | null {
  if (
    reply &&
    reply.moves.length > 0 &&
    reply.board.isCheckmate() &&
    reply.board.turn() === mover
  )
    return `This allows checkmate in the engine line beginning ${sanFor(after.fen, reply.moves[0])}.`;
  if (
    line &&
    line.moves.length > 0 &&
    line.board.isCheckmate() &&
    line.board.turn() !== mover
  )
    return `The engine line beginning ${sanFor(before.fen, line.moves[0])} leads to checkmate.`;
  // A fork is reported only when the legal best move itself attacks two valuable pieces.
  if (line && line.moves.length > 0) {
    try {
      const position = new Chess(before.fen);
      if (play(position, line.moves[0])) {
        const square = line.moves[0].slice(2, 4) as Square;
        const victims = position
          .board()
          .flat()
          .filter(
            (p): p is NonNullable<typeof p> =>
              !!p &&
              p.color !== mover &&
              ['q', 'r', 'k'].includes(p.type) &&
              position.attackers(p.square, mover).includes(square),
          );
        if (victims.length >= 2)
          return `The engine move ${sanFor(before.fen, line.moves[0])} forks ${victims.map((p) => `the ${pieceName(p.type)} on ${p.square}`).join(' and ')}.`;
      }
    } catch {
      /* Invalid positions cannot support tactical claims. */
    }
  }
  if (
    after.uci &&
    /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(after.uci) &&
    reply?.moves.length
  ) {
    try {
      const position = new Chess(after.fen);
      const square = after.uci.slice(2, 4) as Square;
      const piece = position.get(square);
      // Report hanging material only when the opponent's legal PV actually captures it.
      if (
        piece &&
        piece.color === mover &&
        !['p', 'k'].includes(piece.type) &&
        reply.moves[0].slice(2, 4) === square
      ) {
        const capture = position.move({
          from: reply.moves[0].slice(0, 2),
          to: square,
          promotion: reply.moves[0][4],
        });
        if (capture?.captured)
          return `The engine line captures the ${pieceName(piece.type)} on ${square} with ${capture.san}.`;
      }
    } catch {
      /* Invalid positions or moves cannot support tactical claims. */
    }
  }
  return null;
}
function sanFor(fen: string, uci: string): string {
  try {
    return new Chess(fen).move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4],
    }).san;
  } catch {
    return uci;
  }
}
function labelFor(loss: number, isBest: boolean): MoveLabel {
  if (isBest) return 'best';
  if (loss < 1) return 'excellent';
  if (loss < 3) return 'good';
  if (loss < 7) return 'inaccuracy';
  if (loss < 15) return 'mistake';
  return 'blunder';
}

// Core generates SAN from legal moves. Confirm the final board independently.
export function decisionBeforeMate(nodes: readonly ReviewNode[]) {
  const last = nodes.at(-1);
  if (nodes.length < 3 || !last?.san?.endsWith('#')) return undefined;
  return new Chess(last.fen).isCheckmate() ? nodes.at(-2)?.id : undefined;
}

/** Review a chronological game, beginning with its starting position. */
export function reviewGame(
  nodes: readonly ReviewNode[],
  evaluations: Readonly<Record<string, Evaluation | undefined>>,
  bookIds?: ReadonlySet<string>,
): ReviewReport {
  const moves: Record<string, MoveReview> = Object.create(null);
  const accuracy: Record<Color, number[]> = { w: [], b: [] };
  const turning: { id: string; loss: number; index: number }[] = [];
  const mateDecision = decisionBeforeMate(nodes);
  for (let i = 1; i < nodes.length; i++) {
    const before = nodes[i - 1],
      after = nodes[i];
    const mover: Color = before.fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const prior = evaluations[before.id],
      current = evaluations[after.id];
    const beforeScore = score(prior, before.fen),
      afterScore =
        after.id === mateDecision
          ? mover === 'w'
            ? 0
            : 100
          : score(current, after.fen);
    const defense = after.uci && drawingDefense(before.fen, after.uci);
    const legal = legalPV(before.fen, prior?.pv ?? []);
    const bestMove = (defense && defense.bestMove) || legal?.moves[0] || null;
    const isBest = !!bestMove && after.uci === bestMove;
    const loss = defense
      ? defense.draws
        ? 0
        : 50
      : beforeScore === null || afterScore === null
        ? null
        : isBest
          ? 0
          : Math.max(
              0,
              Math.round(
                (beforeScore - afterScore) * (mover === 'w' ? 1 : -1) * 100,
              ) / 100,
            );
    const teachable = loss !== null && loss >= 3 && !isBest;
    const reply = teachable ? legalPV(after.fen, current?.pv ?? []) : null;
    const missedMate =
      teachable &&
      loss >= 7 &&
      legal?.moves.length === 1 &&
      legal.board.isCheckmate() &&
      !reply?.board.isCheckmate() &&
      current?.mate == null;
    const label =
      bookIds?.has(after.id) && after.id !== mateDecision
        ? 'book'
        : loss === null
          ? 'unscored'
          : missedMate
            ? 'miss'
            : labelFor(loss, isBest);
    if (loss !== null && label !== 'book') {
      accuracy[mover].push(
        Math.max(0, Math.min(100, 100 * Math.exp(-loss / 20))),
      );
      if (loss >= 7) turning.push({ id: after.id, loss, index: i });
    }
    const tactical = teachable
      ? tacticalCoach(before, after, legal, reply, mover)
      : null;
    const coach =
      (defense
        ? defense.explanation
        : after.id === mateDecision
          ? `This allows checkmate in one. The game continued with ${nodes[i + 1].san}.`
          : null) ??
      tactical ??
      (label === 'book'
        ? 'This move follows the opening book.'
        : label === 'unscored'
          ? 'There is not enough evaluation data to assess this move.'
          : label === 'best'
            ? 'This matches the engine’s first choice.'
            : label === 'excellent' || label === 'good'
              ? 'This move keeps the position close to the engine’s evaluation.'
              : bestMove
                ? `Consider ${sanFor(before.fen, bestMove)}, the engine’s preferred move.`
                : 'This move worsens the position according to the engine.');
    const lines: CoachingLines = {};
    if (teachable && label !== 'book' && after.uci) {
      if (defense && !defense.draws) {
        lines.played = {
          moves: [after.uci, ...defense.punishment],
          source: 'tablebase',
        };
        lines.alternative = { moves: defense.alternative, source: 'tablebase' };
      } else {
        const playedMate = after.id === mateDecision && nodes[i + 1].uci;
        if (playedMate) {
          lines.played = { moves: [after.uci, playedMate], source: 'checkmate' };
        } else if (reply?.moves.length) {
          lines.played = {
            moves: [after.uci, ...reply.moves],
            source: reply.board.isCheckmate() ? 'checkmate' : 'engine',
          };
        }
        if (legal?.moves.length && (legal.moves.length > 1 || legal.board.isGameOver())) {
          lines.alternative = {
            moves: legal.moves,
            source: legal.board.isCheckmate() ? 'checkmate' : 'engine',
          };
        }
      }
    }
    moves[after.id] = {
      label,
      coach,
      bestMove,
      loss,
      ...(lines.played || lines.alternative ? { lines } : {}),
    };
  }
  const average = (values: number[]) =>
    values.length
      ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) /
        10
      : null;
  return {
    moves,
    turningPoints: turning
      .sort((a, b) => b.loss - a.loss || a.index - b.index)
      .map((x) => x.id),
    accuracy: { white: average(accuracy.w), black: average(accuracy.b) },
  };
}
