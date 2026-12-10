import { Chess, type Square, type Color } from 'chess.js';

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
  | 'blunder'
  | 'unscored';
export type MoveReview = {
  label: MoveLabel;
  coach: string;
  bestMove: string | null;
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
      if (!play(board, move)) break;
      moves.push(move);
      if (board.isGameOver()) break;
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
  pv: readonly string[],
  replyPV: readonly string[],
  mover: Color,
): string | null {
  const reply = legalPV(after.fen, replyPV);
  if (
    reply &&
    reply.moves.length > 0 &&
    reply.board.isCheckmate() &&
    reply.board.turn() === mover
  )
    return `This allows checkmate in the engine line beginning ${sanFor(after.fen, reply.moves[0])}.`;
  const line = legalPV(before.fen, pv);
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
    replyPV.length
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
        replyPV[0].slice(2, 4) === square
      ) {
        const capture = position.move({
          from: replyPV[0].slice(0, 2),
          to: square,
          promotion: replyPV[0][4],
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

// Verified five-move WDL lesson. See docs/game-review/parity/pilot.md.
const defenseRoot = '8/8/6P1/7k/4K3/8/8/8 b - - 0';
export function drawingDefense(fen: string, move: string) {
  if (fen.split(' ').slice(0, 5).join(' ') !== defenseRoot) return null;
  switch (move) {
    case 'h5g6':
      return {
        draws: true,
        explanation: 'Kxg6 removes the last pawn and leaves bare kings.',
      };
    case 'h5h6':
      return {
        draws: true,
        explanation: 'Kh6 draws. The king attacks g6 and covers g7.',
      };
    case 'h5g5':
    case 'h5g4':
    case 'h5h4':
      return {
        draws: false,
        explanation: 'White can play g7 and promote on the next move.',
      };
    default:
      return null;
  }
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
    const pv = prior?.pv ?? [];
    const legal = legalPV(before.fen, pv);
    const bestMove = defense
      ? defense.draws
        ? after.uci
        : 'h5g6'
      : (legal?.moves[0] ?? null);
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
    const label =
      bookIds?.has(after.id) && after.id !== mateDecision
        ? 'book'
        : loss === null
          ? 'unscored'
          : labelFor(loss, isBest);
    if (loss !== null && label !== 'book') {
      accuracy[mover].push(
        Math.max(0, Math.min(100, 100 * Math.exp(-loss / 20))),
      );
      if (loss >= 7) turning.push({ id: after.id, loss, index: i });
    }
    const tactical =
      loss !== null && loss >= 3 && !isBest
        ? tacticalCoach(before, after, pv, current?.pv ?? [], mover)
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
    moves[after.id] = { label, coach, bestMove, loss };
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
