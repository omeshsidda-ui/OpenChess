import { positionalIdea } from './position';
import type { ReviewNode } from './index';
import type { Phase } from './phases';
import { matePattern, kingDecoy } from './combinations';
import { preventionIdea } from './defenders';
import {
  tacticalIdea,
  threatenedTargets,
  formatTargets,
  type Target,
} from './tactics';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';

import { PIECE_VALUES, PIECE_NAMES } from './pieces';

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
  startBoard: Chess;
  firstBoard: Chess;
  finalBoard: Chess;
  netGain: number;
  worstCaseNetGain: number;
  firstMoveSafe: boolean;
};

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

// A geometric defender can be pinned. Only a legal recapture counts.
function canLosePiece(board: Chess, square: Square, piece: PieceSymbol) {
  if (!board.isAttacked(square, board.turn())) return false;
  return board.moves({ verbose: true }).some((take) => {
    if (!take.captured || take.to !== square) return false;
    if (PIECE_VALUES[take.piece] < PIECE_VALUES[piece] || take.promotion)
      return true;
    return !new Chess(take.after)
      .moves({ verbose: true })
      .some((m) => m.captured && m.to === square);
  });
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
      ? netGain -
        PIECE_VALUES[lastSquarePiece?.type ?? last.promotion ?? last.piece]
      : netGain;

    const first = events[0];
    const firstMoveSafe =
      events[1]?.capturedSquare !== first.to &&
      !canLosePiece(firstBoard, first.to, first.promotion ?? first.piece);

    return {
      events,
      startBoard,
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
  // Keep the explanation local. A remote capture often belongs to a
  // different exchange, or even a piece that has not reached that square yet.
  for (const event of events.slice(0, 3)) {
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
 * Produce concise, factual coaching for a move that lost >= 5 percentage points,
 * relying strictly on verified legal PV replays and board state.
 */
export function buildLossCoaching(params: {
  missedAfter?: string;
  phase?: Phase;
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
  const opponentName = opponent === 'w' ? 'White' : 'Black';
  const recSuffix = bestSan ? ` Consider ${bestSan} instead.` : '';

  // 1. Verified checkmate in the opponent's reply PV or the missed best PV.
  if (
    reply &&
    reply.finalBoard.isCheckmate() &&
    reply.finalBoard.turn() === mover
  ) {
    const decoy = kingDecoy(reply);
    if (decoy) return decoy;
    const pattern = matePattern(reply.finalBoard);
    if (pattern)
      return `After ${reply.events[0].san}, this line ends in ${pattern[0].toLowerCase()}${pattern.slice(1)}`;
    const [start, answer, finish] = reply.events;
    if (start.checkmate)
      return `This allows checkmate with ${start.san}.${recSuffix}`;
    if (finish?.checkmate)
      return `After ${start.san}, ${answer.san} runs into checkmate with ${finish.san}.${recSuffix}`;
    if (reply.events.length <= 7)
      return `${opponentName} can start with ${start.san}. One mating line is ${reply.events
        .slice(1)
        .map((e) => e.san)
        .join(' ')}.`;
    return `This lets ${opponentName} start a mating attack with ${start.san}. In this line, ${reply.events.at(-1)!.san} delivers checkmate.`;
  }
  if (
    line &&
    line.finalBoard.isCheckmate() &&
    line.finalBoard.turn() !== mover
  ) {
    const decoy = kingDecoy(line);
    if (decoy) return decoy;
    const pattern = matePattern(line.finalBoard);
    if (pattern)
      return `The line starting with ${line.events[0].san} ends in ${pattern[0].toLowerCase()}${pattern.slice(1)}`;
    return line.events[0].checkmate
      ? `${line.events[0].san} was checkmate in one.`
      : `Look for ${line.events[0].san}. In this line, ${line.events.at(-1)!.san} delivers checkmate.`;
  }

  if (params.missedAfter && line) {
    const [first, answer, follow] = line.events;
    const idea = tacticalIdea(line);
    const opening = `After ${params.missedAfter}, ${first.san} was the chance to press the advantage.`;
    if (idea) return `${opening} ${idea.split('. ')[0].replace(/\.$/, '')}.`;
    if (answer && follow)
      return `${opening} If ${answer.san}, follow up with ${follow.san}.`;
    return opening;
  }

  // 2. A tactic in the recommended line, without assuming a forced gain.
  if (line && line.firstMoveSafe && line.worstCaseNetGain >= 0) {
    const idea = tacticalIdea(line);
    if (idea) return recommend(line.events[0], idea);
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
      const tactic = tacticalIdea(reply);
      if (tactic && params.phase) {
        const opener = reply.events[0].san;
        return tactic.startsWith(opener + ' ')
          ? tactic
          : `Watch out for ${opener}. ${tactic.split('. ')[0].replace(/\.$/, '')}.`;
      }
      const cap = featuredCapture(reply.events, opponent);
      if (cap?.captured) {
        const sq = cap.capturedSquare ?? cap.to;
        if (cap.ply === 0) {
          const [, answer, follow] = reply.events;
          if (
            answer?.captured &&
            follow?.check &&
            follow.captured &&
            follow.to !== answer.to
          )
            return `This allows ${cap.san}, and after ${answer.san}, ${follow.san} takes the ${PIECE_NAMES[follow.captured]} with check.${recSuffix}`;
          const prevention =
            params.phase && line && preventionIdea(line, reply);
          return `${opponentName} can play ${cap.san}, taking the ${PIECE_NAMES[cap.captured]} on ${sq}.${prevention ? ' ' + prevention : recSuffix}`;
        }
        const opener = reply.events[0];
        return `This allows ${opener.san}, and after ${reply.events[1].san}, ${cap.san} takes the ${PIECE_NAMES[cap.captured]} on ${sq}.${recSuffix}`;
      }
      const promo = reply.events.find(
        (event) => event.side === opponent && event.promotion,
      );
      if (promo) {
        if (promo.ply === 0) {
          return `This lets the pawn promote with ${promo.san}.${recSuffix}`;
        }
        return `After ${reply.events[0].san}, the pawn promotes with ${promo.san} in this line.${recSuffix}`;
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
        const [, answer, follow] = line.events;
        if (
          answer?.captured &&
          follow?.check &&
          follow.captured &&
          follow.to !== answer.to
        )
          return `Try ${opener.san}. If ${answer.san}, ${follow.san} takes the ${PIECE_NAMES[follow.captured]} with check.`;
        return `Consider ${opener.san}, taking the ${PIECE_NAMES[cap.captured]} on ${sq}.`;
      }
      return `Try ${opener.san}. If ${line.events[1].san}, ${cap.san} takes the ${PIECE_NAMES[cap.captured]} on ${sq}.`;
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
    const positional = params.phase && positionalIdea(line, params.phase);
    if (positional) return recommend(first, positional);
    if (first.isCastle) {
      return `Consider castling with ${first.san}.`;
    }
  }

  if (params.phase && line) {
    const [first, answer, follow] = line.events;
    if (answer && follow)
      return `Try ${first.san} instead. If ${answer.san}, follow up with ${follow.san}.`;
    if (answer) return `Try ${first.san} and be ready for ${answer.san}.`;
  }
  return bestSan
    ? `Consider ${bestSan}, the engine’s preferred move.`
    : 'This move worsens the position according to the engine.';
}

function recommend(move: ReplayEvent, idea: string) {
  if (idea.startsWith(move.san + ' ')) return idea;
  return `Consider ${move.san}. ${idea.split('. ')[0].replace(/\.$/, '')}.`;
}

// For good moves, start with the change on the board. A PV is optional
// here and is only used for a continuation when it starts with this move.
export function moveIdea(
  line: LineReplay,
  phase: Phase,
  previous?: ReviewNode,
) {
  const [move, reply, follow] = line.events;
  const { firstBoard: board, startBoard: before } = line;
  const { san, side, to, from, captured, capturedSquare, check } = move;
  const piece = move.promotion ?? move.piece;
  const name = PIECE_NAMES[piece];
  const player = side === 'w' ? 'White' : 'Black';
  const opponent = side === 'w' ? 'Black' : 'White';
  if (move.promotion)
    return `The pawn promotes to a ${name}${check ? ' with check' : ''}.`;
  if (reply && follow?.checkmate && board.moves().length === 1)
    return `${san} forces ${reply.san}, setting up checkmate with ${follow.san}.`;
  if (reply && follow?.checkmate)
    return `If ${reply.san}, ${follow.san} delivers checkmate.`;
  if (captured) {
    const verb =
      previous?.san?.includes('x') &&
      previous.uci?.slice(2, 4) === capturedSquare
        ? 'recaptures'
        : 'takes';
    if (!check && reply?.capturedSquare === to && reply.captured === captured)
      return `${san} offers a trade of ${PIECE_NAMES[captured]}s. ${opponent} can take back with ${reply.san}.`;
    const where =
      capturedSquare !== to ? ' en passant on ' + capturedSquare : '';
    return `${san} ${verb} the ${PIECE_NAMES[captured]}${where}${check ? ' with check' : ''}.`;
  }
  if (check) {
    if (board.moves().length === 1) return `${san} forces ${board.moves()[0]}.`;
    if (reply?.captured)
      return `${opponent} can answer the check by taking the ${PIECE_NAMES[reply.captured]} with ${reply.san}.`;
    if (reply)
      return `${san} gives check, and ${opponent} can ${reply.piece === 'k' ? 'move the king to ' + reply.to : 'block with ' + reply.san}.`;
    return `${san} gives check.`;
  }
  if (before.inCheck()) {
    if (piece === 'k') return `The king escapes check by moving to ${to}.`;
    if (!move.isCastle) return `The ${name} moves to ${to} to block the check.`;
  }
  const targets = threatenedTargets(board, to, side, piece);
  if (targets.length && piece !== 'k')
    return `${san} attacks ${formatTargets(targets.slice(0, 2))}.`;
  if (piece === 'p') {
    const central = (['d4', 'e4', 'd5', 'e5'] as const).filter((square) =>
      board.attackers(square, side).includes(to),
    );
    if (central.length && phase === 'Opening') {
      const occupies = ['d4', 'e4', 'd5', 'e5'].includes(to);
      if (
        occupies &&
        before.get(central[0])?.type === 'p' &&
        before.get(central[0])?.color === board.turn()
      )
        return `${san} challenges the pawn on ${central[0]} in the center.`;
      if (occupies && side === 'b')
        return `Black claims a share of the center and controls ${central[0]}.`;
      return `The pawn on ${to} ${occupies ? 'occupies the center and ' : ''}controls ${central.join(' and ')}.`;
    }
  }
  const positional = positionalIdea(line, phase);
  if (positional) return positional;
  if (
    piece !== 'k' &&
    before.isAttacked(from, board.turn()) &&
    !board.isAttacked(to, board.turn())
  )
    return `The ${name} escapes the attack on ${from} by moving to ${to}.`;
  const support = board
    .board()
    .flat()
    .find(
      (p) =>
        p &&
        p.color === side &&
        p.type !== 'k' &&
        board.isAttacked(p.square, board.turn()) &&
        board.attackers(p.square, side).includes(to) &&
        !before.attackers(p.square, side).includes(from),
    );
  if (support) {
    // A pinned piece may appear to defend a target geometrically. Replay
    // each legal capture and require a legal takeback by the moved piece.
    const captures = board
      .moves({ verbose: true })
      .filter((m) => m.captured && m.to === support.square);
    if (
      captures.length &&
      captures.every((take) =>
        new Chess(take.after)
          .moves({ square: to, verbose: true })
          .some((m) => m.captured && m.to === support.square),
      )
    )
      return `From ${to}, the ${name} covers the ${PIECE_NAMES[support.type]} on ${support.square}.`;
  }
  // A legal pawn capture or a newly opened diagonal gives quiet moves
  // a concrete purpose without predicting the opponent's response.
  if (piece !== 'k' && !move.isCastle && line.firstMoveSafe) {
    const fen = board.fen().split(' ');
    fen[1] = side;
    fen[3] = '-';
    const pawn = new Chess(fen.join(' '))
      .moves({ square: to, verbose: true })
      .find(
        (m) =>
          m.captured === 'p' && !before.attackers(m.to, side).includes(from),
      );
    if (pawn) return `${san} puts pressure on the pawn on ${pawn.to}.`;
    if (piece === 'p') {
      const bishop = board
        .findPiece({ color: side, type: 'b' })
        .find(
          (sq) =>
            board.attackers(from, side).includes(sq) &&
            before.get(sq)?.type === 'b',
        );
      if (bishop) return `${san} opens a diagonal for the bishop on ${bishop}.`;
      const advance = to[0] + (Number(to[1]) + (side === 'w' ? 1 : -1));
      const block = board.get(advance as Square);
      if (block?.type === 'p' && block.color !== side)
        return `${san} stops the pawn on ${advance} from advancing.`;
    }
  }
  if (reply?.check && follow)
    return `${opponent} can give check with ${reply.san}, but ${player} can answer with ${follow.san}.`;
  if (reply && follow?.captured)
    return `If ${reply.san}, ${follow.san} takes the ${PIECE_NAMES[follow.captured]} on ${follow.capturedSquare}.`;
  if (reply && follow) {
    if (follow.from === to)
      return `After ${reply.san}, the ${name} can continue to ${follow.to}${follow.check ? ' with check' : ''}.`;
    if (follow.check)
      return `If ${opponent} plays ${reply.san}, ${player} has ${follow.san} with check.`;
    if (follow.isCastle)
      return `After ${reply.san}, ${player} can castle ${follow.to[0] === 'g' ? 'kingside' : 'queenside'}.`;
    if (piece === 'p') {
      const squares = (['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const)
        .map(
          (file) =>
            (file + (Number(to[1]) + (side === 'w' ? 1 : -1))) as Square,
        )
        .filter((sq) => board.attackers(sq, side).includes(to));
      if (squares.length)
        return `${san} gives ${player} control of ${squares.join(' and ')}.`;
    }
    return `If ${opponent} plays ${reply.san}, ${player} can reply with ${follow.san}.`;
  }
  if (reply) return `${opponent} can respond to ${san} with ${reply.san}.`;
}
