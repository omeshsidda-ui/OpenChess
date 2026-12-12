import { Chess, type Square } from 'chess.js';
import { PIECE_NAMES } from './pieces';
import { replayLine } from './coaching';
import { threatenedTargets } from './tactics';

export type TeachingMark = {
  role: 'idea' | 'plan' | 'danger' | 'concept';
  square: Square;
  description: string;
  arrow?: string;
};

// Use only evidence on the displayed position. Never project a move from
// the parent onto a board where the piece may already have moved.
export function teachingMarks(
  fen: string,
  options: {
    last?: { fen: string; move: string; book?: boolean; better?: boolean };
    next?: string;
    opponent?: boolean;
  },
): TeachingMark[] {
  const board = new Chess(fen);
  const { last, next, opponent } = options;
  const marks: TeachingMark[] = [];
  const seen = new Set<Square>();
  function add(mark: TeachingMark) {
    if (!seen.has(mark.square)) {
      seen.add(mark.square);
      marks.push(mark);
    }
  }
  if (next && !board.isGameOver()) {
    const replay = replayLine(fen, [next], board.turn());
    const step = replay?.events[0];
    if (step) {
      const label = opponent ? 'Opponent reply' : 'Continuation';
      add({
        role: opponent ? 'plan' : 'idea',
        square: step.from,
        arrow: step.uci,
        description: `${label} ${step.san} from ${step.from}`,
      });
      if (opponent && step.capturedSquare && step.captured)
        add({
          role: 'danger',
          square: step.capturedSquare,
          description: `${step.san} captures the ${PIECE_NAMES[step.captured]} on ${step.capturedSquare}`,
        });
      if (opponent && step.check) {
        const king = board.findPiece({
          color: board.turn() === 'w' ? 'b' : 'w',
          type: 'k',
        })[0];
        if (king)
          add({
            role: 'danger',
            square: king,
            description: `${step.san} checks the king on ${king}`,
          });
      }
    }
  }
  if (!last) return marks;
  const side = board.turn() === 'w' ? 'b' : 'w';
  const played = replayLine(last.fen, [last.move], side);
  if (!played || played.firstBoard.fen() !== fen) return marks;
  const move = played.events[0];
  if (last.better || last.book)
    add({
      role: last.better ? 'idea' : 'concept',
      square: move.to,
      description: `${last.better ? 'Recommended' : 'Book'} move ${move.san}`,
    });
  if (board.isCheck()) {
    const king = board.findPiece({ color: board.turn(), type: 'k' })[0];
    if (king)
      add({
        role: 'danger',
        square: king,
        description: `King in check on ${king}`,
      });
  }
  if (board.isGameOver() || move.isCastle || move.piece === 'k') return marks;
  const targets = threatenedTargets(
    board,
    move.to,
    side,
    move.promotion ?? move.piece,
  );
  if (last.better || targets.length >= 2) {
    for (const target of targets.slice(0, 3)) {
      if (target.type !== 'k')
        add({
          role: 'concept',
          square: target.square,
          description: `${move.san} attacks the ${PIECE_NAMES[target.type]} on ${target.square}`,
        });
    }
  }
  return marks;
}
