import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';

export const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

const UCI_RE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

export type ReplayEvent = {
  ply: number;
  side: Color;
  uci: string;
  san: string;
  from: Square;
  to: Square;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  capturedSquare?: Square;
  capturedValue: number;
  promotion?: PieceSymbol;
  check: boolean;
  checkmate: boolean;
  isCastle: boolean;
};

export type LineReplay = {
  events: readonly ReplayEvent[];
  firstBoard: Chess;
  finalBoard: Chess;
  netGain: number;
  worstCaseNetGain: number;
  firstMoveSafe: boolean;
};

type Target = { type: PieceSymbol; square: Square };

/** Return the piece-value balance from `perspective`'s point of view. */
function materialBalance(board: Chess, perspective: Color): number {
  let total = 0;
  for (const row of board.board()) {
    for (const piece of row) {
      if (!piece) continue;
      const value = PIECE_VALUES[piece.type];
      total += piece.color === perspective ? value : -value;
    }
  }
  return total;
}

function isPieceHangingAfterMove(
  boardAfter: Chess,
  square: Square,
  moverColor: Color,
  pieceType: PieceSymbol,
): boolean {
  const oppMoves = boardAfter
    .moves({ verbose: true })
    .filter((move) => move.to === square);
  if (oppMoves.length === 0) return false;
  if (boardAfter.attackers(square, moverColor).length === 0) return true;
  const movedValue = PIECE_VALUES[pieceType];
  return oppMoves.some((move) => PIECE_VALUES[move.piece] < movedValue);
}

/** Replay legal UCI moves from `startFen` and record exact board outcomes. */
export function replayLine(
  startFen: string,
  moves: readonly string[],
  perspective: Color,
): LineReplay | null {
  if (moves.length === 0) return null;
  try {
    const startBoard = new Chess(startFen);
    const startBalance = materialBalance(startBoard, perspective);
    const board = new Chess(startFen);
    const events: ReplayEvent[] = [];
    let firstBoard: Chess | null = null;

    for (const uci of moves) {
      if (board.isGameOver() || !UCI_RE.test(uci)) break;
      const moved = board.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4],
      });
      if (!moved || moved.lan !== uci) return null;
      const isEnPassant = moved.flags.includes('e');
      const capturedSquare = moved.captured
        ? ((isEnPassant
            ? `${moved.to[0]}${moved.from[1]}`
            : moved.to) as Square)
        : undefined;
      events.push({
        ply: events.length,
        side: moved.color,
        uci,
        san: moved.san,
        from: moved.from,
        to: moved.to,
        piece: moved.piece,
        captured: moved.captured,
        capturedSquare,
        capturedValue: moved.captured ? PIECE_VALUES[moved.captured] : 0,
        promotion: moved.promotion,
        check: board.inCheck(),
        checkmate: board.isCheckmate(),
        isCastle: moved.flags.includes('k') || moved.flags.includes('q'),
      });
      if (events.length === 1) firstBoard = new Chess(board.fen());
    }

    if (events.length === 0 || !firstBoard) return null;
    const netGain = materialBalance(board, perspective) - startBalance;
    const last = events[events.length - 1];
    // On an odd-length PV ending with a capture or promotion, discount immediate legal recaptures.
    const canRecaptureLast =
      last.side === perspective &&
      Boolean(last.captured || last.promotion) &&
      board.moves({ verbose: true }).some((move) => move.to === last.to);
    const lastSquarePiece = board.get(last.to);
    const worstCaseNetGain = canRecaptureLast
      ? netGain - PIECE_VALUES[lastSquarePiece?.type ?? last.promotion ?? last.piece]
      : netGain;

    const first = events[0];
    const firstMoveSafe =
      events.length === 1
        ? !isPieceHangingAfterMove(
            firstBoard,
            first.to,
            perspective,
            first.promotion ?? first.piece,
          )
        : !(events[1].to === first.to && netGain < 0);

    return {
      events,
      firstBoard,
      finalBoard: board,
      netGain,
      worstCaseNetGain,
      firstMoveSafe,
    };
  } catch {
    return null;
  }
}

function featuredCapture(
  events: readonly ReplayEvent[],
  perspective: Color,
): ReplayEvent | null {
  let best: ReplayEvent | null = null;
  for (const event of events) {
    if (event.side !== perspective || !event.captured) continue;
    const next = events[event.ply + 1];
    const immediatelyTraded =
      next?.captured !== undefined &&
      next.to === event.to &&
      event.capturedValue <= next.capturedValue;
    if (immediatelyTraded) continue;
    if (!best || event.capturedValue > best.capturedValue) best = event;
  }
  return best;
}

function threatenedTargets(
  boardAfter: Chess,
  attackerSquare: Square,
  attackerColor: Color,
  attackerType: PieceSymbol,
): Target[] {
  const defenderColor: Color = attackerColor === 'w' ? 'b' : 'w';
  const targets: Target[] = [];
  for (const row of boardAfter.board()) {
    for (const piece of row) {
      if (!piece || piece.color !== defenderColor || piece.type === 'p') {
        continue;
      }
      if (!boardAfter.attackers(piece.square, attackerColor).includes(attackerSquare)) {
        continue;
      }
      const undefended =
        boardAfter.attackers(piece.square, defenderColor).length === 0;
      if (
        piece.type === 'k' ||
        undefended ||
        PIECE_VALUES[piece.type] > PIECE_VALUES[attackerType]
      ) {
        targets.push({ type: piece.type, square: piece.square });
      }
    }
  }
  return targets.sort(
    (a, b) =>
      (b.type === 'k' ? 100 : PIECE_VALUES[b.type]) -
        (a.type === 'k' ? 100 : PIECE_VALUES[a.type]) ||
      a.square.localeCompare(b.square),
  );
}

function formatTargets(targets: readonly Target[]): string {
  const parts = targets.map(
    (target) => `the ${PIECE_NAMES[target.type]} on ${target.square}`,
  );
  if (parts.length <= 2) return parts.join(' and ');
  return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
}

function describeReplyCheck(
  first: ReplayEvent,
  boardAfterFirst: Chess,
  targets: readonly Target[],
  recSuffix: string,
): string {
  const nonKing = targets.filter((target) => target.type !== 'k');
  if (nonKing.length > 0) {
    return `This allows ${first.san}, checking the king and attacking ${formatTargets(nonKing)}.${recSuffix}`;
  }
  const legalReplies = boardAfterFirst.moves({ verbose: true });
  if (legalReplies.length === 1) {
    return `This allows ${first.san}, forcing ${legalReplies[0].san}.${recSuffix}`;
  }
  if (
    legalReplies.length > 0 &&
    legalReplies.every((move) => move.piece === 'k')
  ) {
    return `This allows ${first.san}, forcing the king to move.${recSuffix}`;
  }
  return `This allows ${first.san} with check.${recSuffix}`;
}

/**
 * Produce concise, factual coaching for a move that lost >= 3 percentage points,
 * relying strictly on verified legal PV replays and board state.
 */
export function buildLossCoaching(params: {
  beforeFen: string;
  afterFen: string;
  mover: Color;
  lineMoves: readonly string[];
  replyMoves: readonly string[];
  bestSan: string | null;
}): string {
  const { beforeFen, afterFen, mover, lineMoves, replyMoves, bestSan } = params;
  const opponent: Color = mover === 'w' ? 'b' : 'w';
  const line = replayLine(beforeFen, lineMoves, mover);
  const reply = replayLine(afterFen, replyMoves, opponent);
  const recSuffix = bestSan ? ` Consider ${bestSan} instead.` : '';

  // 1. Verified checkmate in the opponent's reply PV or the missed best PV.
  if (
    reply &&
    reply.finalBoard.isCheckmate() &&
    reply.finalBoard.turn() === mover
  ) {
    return `This allows checkmate in the engine line beginning ${reply.events[0].san}.`;
  }
  if (
    line &&
    line.finalBoard.isCheckmate() &&
    line.finalBoard.turn() !== mover
  ) {
    return `The engine line beginning ${line.events[0].san} leads to checkmate.`;
  }

  // 2. Missed fork by the first recommended move when it is not immediately lost.
  if (line && line.firstMoveSafe && line.worstCaseNetGain >= 0) {
    const first = line.events[0];
    const forkTargets = threatenedTargets(
      line.firstBoard,
      first.to,
      mover,
      first.promotion ?? first.piece,
    );
    if (forkTargets.length >= 2) {
      return `The engine move ${first.san} forks ${formatTargets(forkTargets)}.`;
    }
  }

  // 3. Verified material loss demonstrated in the opponent's PV (also relative to beforeFen).
  if (reply && reply.worstCaseNetGain > 0) {
    let gainFromBefore = reply.worstCaseNetGain;
    try {
      const beforeBal = materialBalance(new Chess(beforeFen), opponent);
      const afterBal = materialBalance(new Chess(afterFen), opponent);
      gainFromBefore = reply.worstCaseNetGain + (afterBal - beforeBal);
    } catch {
      gainFromBefore = 0;
    }

    if (gainFromBefore > 0) {
      const cap = featuredCapture(reply.events, opponent);
      if (cap?.captured) {
        const sq = cap.capturedSquare ?? cap.to;
        if (cap.ply === 0) {
          return `The engine line captures the ${PIECE_NAMES[cap.captured]} on ${sq} with ${cap.san}.${recSuffix}`;
        }
        const opener = reply.events[0];
        if (opener.check) {
          return `The engine line plays ${opener.san} with check, then captures the ${PIECE_NAMES[cap.captured]} on ${sq} with ${cap.san}.${recSuffix}`;
        }
        return `The engine line begins ${opener.san} and captures the ${PIECE_NAMES[cap.captured]} on ${sq} with ${cap.san}.${recSuffix}`;
      }
      const promo = reply.events.find(
        (event) => event.side === opponent && event.promotion,
      );
      if (promo) {
        if (promo.ply === 0) {
          return `The engine line promotes a pawn with ${promo.san}.${recSuffix}`;
        }
        return `The engine line begins ${reply.events[0].san} and promotes with ${promo.san}.${recSuffix}`;
      }
    }
  }

  // 4. Verified material gain missed in the recommended PV.
  if (line && line.worstCaseNetGain > 0) {
    const cap = featuredCapture(line.events, mover);
    const opener = line.events[0];
    if (cap?.captured) {
      const sq = cap.capturedSquare ?? cap.to;
      if (cap.ply === 0) {
        return `Consider ${opener.san}, which captures the ${PIECE_NAMES[cap.captured]} on ${sq}.`;
      }
      if (opener.check) {
        return `Consider ${opener.san} with check, leading to ${cap.san} capturing the ${PIECE_NAMES[cap.captured]} on ${sq}.`;
      }
      return `Consider ${opener.san}, which leads to ${cap.san} capturing the ${PIECE_NAMES[cap.captured]} on ${sq}.`;
    }
    const promo = line.events.find(
      (event) => event.side === mover && event.promotion,
    );
    if (promo) {
      if (promo.ply === 0) {
        return `Consider ${opener.san} to promote the pawn.`;
      }
      return `Consider ${opener.san}, leading to promotion with ${promo.san}.`;
    }
  }

  // 5. Non-capturing check or precise threatened piece(s) in the opponent's reply.
  if (reply && reply.firstMoveSafe) {
    const first = reply.events[0];
    const targets = threatenedTargets(
      reply.firstBoard,
      first.to,
      opponent,
      first.promotion ?? first.piece,
    );
    if (first.check) {
      return describeReplyCheck(first, reply.firstBoard, targets, recSuffix);
    }
    const nonKing = targets.filter((target) => target.type !== 'k');
    if (nonKing.length >= 2) {
      return `This allows ${first.san}, attacking ${formatTargets(nonKing)}.${recSuffix}`;
    }
    if (nonKing.length === 1) {
      return `This allows ${first.san}, threatening the ${PIECE_NAMES[nonKing[0].type]} on ${nonKing[0].square}.${recSuffix}`;
    }
  }

  // 6. Non-capturing check or precise threat in the recommended move.
  if (line && line.firstMoveSafe && line.worstCaseNetGain >= 0) {
    const first = line.events[0];
    const targets = threatenedTargets(
      line.firstBoard,
      first.to,
      mover,
      first.promotion ?? first.piece,
    );
    const nonKing = targets.filter((target) => target.type !== 'k');
    if (first.check) {
      if (nonKing.length > 0) {
        return `Consider ${first.san}, giving check and attacking ${formatTargets(nonKing)}.`;
      }
      return `Consider ${first.san}, which gives check.`;
    }
    if (nonKing.length === 1) {
      return `Consider ${first.san}, threatening the ${PIECE_NAMES[nonKing[0].type]} on ${nonKing[0].square}.`;
    }
    if (first.isCastle) {
      return `Consider castling with ${first.san}.`;
    }
  }

  return bestSan
    ? `Consider ${bestSan}, the engine’s preferred move.`
    : 'This move worsens the position according to the engine.';
}
