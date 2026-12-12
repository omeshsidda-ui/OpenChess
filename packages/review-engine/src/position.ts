import type { Chess, Color, Square } from 'chess.js';
import type { LineReplay } from './coaching';
import type { Phase } from './phases';
import { PIECE_NAMES } from './pieces';

const file = (square: Square) => square.charCodeAt(0);
const rank = (square: Square) => Number(square[1]);
const distance = (a: Square, b: Square) =>
  Math.max(Math.abs(file(a) - file(b)), Math.abs(rank(a) - rank(b)));

function passed(board: Chess, pawn: Square, side: Color) {
  const forward = side === 'w' ? 1 : -1;
  return !board
    .findPiece({ type: 'p', color: side === 'w' ? 'b' : 'w' })
    .some(
      (enemy) =>
        Math.abs(file(enemy) - file(pawn)) <= 1 &&
        (rank(enemy) - rank(pawn)) * forward > 0,
    );
}

// Report visible changes, without turning a positional observation into
// a promise of safety, promotion or a won ending.
export function positionalIdea(line: LineReplay, phase: Phase) {
  const { firstBoard: board } = line;
  const [move, reply] = line.events;
  const { side, from, to, piece } = move;
  if (
    move.check ||
    move.promotion ||
    board.isGameOver() ||
    reply?.capturedSquare === to ||
    !line.firstMoveSafe
  )
    return;
  const own = board.findPiece({ type: 'p', color: side });
  const enemy = board.findPiece({ type: 'p', color: board.turn() });
  const home = side === 'w' ? 1 : 8;
  const forward = side === 'w' ? 1 : -1;
  if (move.isCastle) {
    const shield = own.filter(
      (p) => rank(p) === home + forward && Math.abs(file(p) - file(to)) <= 1,
    );
    const rook = to[0] === 'g' ? 'f' : 'd';
    return shield.length === 3
      ? `Castling puts the king behind the pawns on ${shield.join(', ')} and brings the rook to ${rook}${home}.`
      : `Castling moves the king off the e-file and brings the rook to ${rook}${home}.`;
  }
  if (piece === 'p') {
    // A two-square push can still be taken by an adjacent pawn.
    if (board.fen().split(' ')[3] !== '-') return;
    if (
      passed(board, to, side) &&
      !own.some(
        (p) => file(p) === file(to) && (rank(p) - rank(to)) * forward > 0,
      )
    ) {
      const promotion = to[0] + (side === 'w' ? '8' : '1');
      const steps = Math.abs(rank(to) - Number(promotion[1]));
      return `The passed pawn on ${to} is ${steps} ${steps === 1 ? 'square' : 'squares'} from ${promotion}. There are no opposing pawns ahead on its file or the neighboring files.`;
    }
    const connected = own.find(
      (p) =>
        p !== to && Math.abs(file(p) - file(to)) === 1 && rank(p) === rank(to),
    );
    if (connected && !move.captured)
      return `The pawns on ${to} and ${connected} now stand side by side. Together they control the squares directly ahead of both pawns.`;
  }
  if (move.captured) return;
  if (
    piece === 'r' &&
    file(from) !== file(to) &&
    !own.some((p) => file(p) === file(to))
  ) {
    return enemy.some((p) => file(p) === file(to))
      ? `The rook moves to the half-open ${to[0]}-file. None of its own pawns block it there.`
      : `The rook moves to the open ${to[0]}-file, where neither side has a pawn.`;
  }
  if (phase === 'Endgame' && piece === 'k') {
    const theirKing = board.findPiece({ type: 'k', color: board.turn() })[0];
    if (
      theirKing &&
      distance(to, theirKing) === 2 &&
      (file(to) === file(theirKing) || rank(to) === rank(theirKing))
    ) {
      const middle = (String.fromCharCode((file(to) + file(theirKing)) / 2) +
        (rank(to) + rank(theirKing)) / 2) as Square;
      if (!board.get(middle))
        return `The kings face each other across ${middle}. The other side must move first. This is direct opposition.`;
    }
    const passer = enemy.find(
      (p) =>
        passed(board, p, board.turn()) && distance(to, p) < distance(from, p),
    );
    if (passer)
      return `The king moves closer to the opposing passed pawn on ${passer}.`;
    const support = own.find(
      (p) =>
        passed(board, p, side) &&
        distance(to, p) === 1 &&
        distance(from, p) > 1,
    );
    if (support) return `The king now protects the passed pawn on ${support}.`;
  }
  if (
    phase === 'Opening' &&
    (piece === 'b' || piece === 'n') &&
    rank(from) === home &&
    rank(to) !== home &&
    (piece === 'b' ? 'cf' : 'bg').includes(from[0])
  ) {
    const centers = (['d4', 'e4', 'd5', 'e5'] as Square[]).filter((s) =>
      board.attackers(s, side).includes(to),
    );
    return `This develops the ${PIECE_NAMES[piece]} from ${from}${centers.length ? ' and controls ' + centers.join(' and ') : ' to ' + to}.`;
  }
}
