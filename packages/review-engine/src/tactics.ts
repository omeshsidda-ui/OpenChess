import { kingDecoy, matePattern } from './combinations';
import { defenderIdea, trappedIdea } from './defenders';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import type { LineReplay } from './coaching';
import { PIECE_VALUES, PIECE_NAMES } from './pieces';

export type Target = { type: PieceSymbol; square: Square };

export function threatenedTargets(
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
      if (
        !boardAfter
          .attackers(piece.square, attackerColor)
          .includes(attackerSquare)
      ) {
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
  // Geometric attacks include pinned pieces. Test hypothetical captures
  // with the attacking side to move, clearing the opponent's en passant right.
  if (targets.some((t) => t.type !== 'k')) {
    const fen = boardAfter.fen().split(' ');
    fen[1] = attackerColor;
    fen[3] = '-';
    const legal = new Chess(fen.join(' ')).moves({
      square: attackerSquare,
      verbose: true,
    });
    return sortTargets(
      targets.filter(
        (t) => t.type === 'k' || legal.some((m) => m.to === t.square),
      ),
    );
  }
  return targets;
}

function sortTargets(targets: Target[]) {
  return targets.sort(
    (a, b) =>
      (b.type === 'k' ? 100 : PIECE_VALUES[b.type]) -
        (a.type === 'k' ? 100 : PIECE_VALUES[a.type]) ||
      a.square.localeCompare(b.square),
  );
}

export function formatTargets(targets: readonly Target[]): string {
  const parts = targets.map(
    (target) => `the ${PIECE_NAMES[target.type]} on ${target.square}`,
  );
  if (parts.length <= 2) return parts.join(' and ');
  return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
}

// From the king, look for exactly one enemy shield between it and the
// moved slider. A pin along a file still permits moves on that file.
export function pinnedPiece(
  board: Chess,
  king: Square,
  to: Square,
  type: PieceSymbol,
) {
  const dx = to.charCodeAt(0) - king.charCodeAt(0);
  const dy = Number(to[1]) - Number(king[1]);
  const diagonal = Math.abs(dx) === Math.abs(dy);
  if (
    diagonal
      ? type !== 'b' && type !== 'q'
      : (dx && dy) || (type !== 'r' && type !== 'q')
  )
    return;
  let shield: Target | undefined;
  for (let n = 1; n < Math.max(Math.abs(dx), Math.abs(dy)); n++) {
    const square = (String.fromCharCode(
      king.charCodeAt(0) + n * Math.sign(dx),
    ) +
      (Number(king[1]) + n * Math.sign(dy))) as Square;
    const piece = board.get(square);
    if (!piece) continue;
    if (shield || piece.color !== board.turn()) return;
    shield = { type: piece.type, square };
  }
  return shield;
}

export function tacticalIdea(line: LineReplay): string | undefined {
  const { firstBoard: board, events } = line;
  const [first, reply, capture] = events;
  if (first.checkmate)
    return matePattern(board) ?? `${first.san} is checkmate.`;
  if (board.isStalemate())
    return 'This leaves no legal move and no check, so the game ends in stalemate.';
  if (board.isGameOver() || first.isCastle) return;
  const king = board.findPiece({ type: 'k', color: board.turn() })[0];
  if (!king) return;
  const checkers = board.attackers(king, first.side);
  if (checkers.length === 2) {
    return `Double check from ${checkers.join(' and ')} forces the king to move.`;
  }
  if (checkers.length === 1 && checkers[0] !== first.to) {
    const square = checkers[0];
    return `Moving the ${PIECE_NAMES[first.piece]} reveals a discovered check from the ${PIECE_NAMES[board.get(square)!.type]} on ${square}.`;
  }
  const combination =
    kingDecoy(line) ?? defenderIdea(line) ?? trappedIdea(line);
  if (combination) return combination;
  const type = first.promotion ?? first.piece;
  // Only call a skewer when the king actually steps aside and the very
  // same slider takes the previously screened piece along the same ray.
  if (
    first.check &&
    reply?.piece === 'k' &&
    capture?.captured &&
    capture.from === first.to &&
    capture.captured !== 'p' &&
    'brq'.includes(type)
  ) {
    const target = capture.to;
    const uncovered = new Chess(board.fen());
    uncovered.remove(king);
    if (
      !board.attackers(target, first.side).includes(first.to) &&
      uncovered.attackers(target, first.side).includes(first.to)
    ) {
      return `This skewers the king and ${PIECE_NAMES[capture.captured]} on ${target}. After ${reply.san}, ${capture.san} takes it.`;
    }
  }
  // Require a stationary slider, an unchanged target and a new attack
  // that is actually followed by the capture in the supplied variation.
  if (
    capture?.captured &&
    capture.captured !== 'p' &&
    capture.from !== first.to &&
    !reply.isCastle &&
    line.startBoard.get(capture.from)?.type === capture.piece &&
    'brq'.includes(capture.piece) &&
    reply.to !== capture.to &&
    line.startBoard.get(capture.to)?.type === capture.captured &&
    !line.startBoard.attackers(capture.to, first.side).includes(capture.from) &&
    board.attackers(capture.to, first.side).includes(capture.from)
  ) {
    return `This uncovers an attack by the ${PIECE_NAMES[capture.piece]} on ${capture.from}. After ${reply.san}, ${capture.san} takes the ${PIECE_NAMES[capture.captured]}.`;
  }
  const pin = pinnedPiece(board, king, first.to, type);
  if (pin)
    return `The ${PIECE_NAMES[type]} pins the ${PIECE_NAMES[pin.type]} on ${pin.square} to the king on ${king}.`;
  if (type === 'k' || !line.firstMoveSafe) return;
  const targets = threatenedTargets(board, first.to, first.side, type);
  if (targets.length >= 2) {
    const taken =
      capture?.captured &&
      capture.from === first.to &&
      targets.some(
        (t) =>
          t.square === capture.capturedSquare && t.type === capture.captured,
      );
    const result = taken
      ? ` After ${reply.san}, ${capture.san} takes the ${PIECE_NAMES[capture.captured!]}.`
      : '';
    return `The ${PIECE_NAMES[type]} forks ${formatTargets(targets)}.${result}`;
  }
}
