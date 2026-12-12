import { Chess } from 'chess.js';

const pieces = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

function tryMove(fen: string, uci: string) {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return;
  try {
    const board = new Chess(fen);
    const move = board.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4],
    });
    return { board, move };
  } catch {
    return;
  }
}

export function matesImmediately(fen: string, uci: string) {
  return tryMove(fen, uci)?.board.isCheckmate() ?? false;
}

export function retryHints(fen: string, uci: string): string[] {
  const played = tryMove(fen, uci);
  if (!played) return [];
  const { board, move } = played;
  const piece = pieces[move.piece];
  const idea = board.isCheckmate()
    ? 'Look for a checkmate in one.'
    : board.isCheck()
      ? 'Look for a move that gives check.'
      : move.captured
        ? 'Look for a capture.'
        : move.promotion
          ? 'Look for a pawn that can promote.'
          : 'Look for a move with your ' + piece + '.';
  return [idea, 'Try moving the ' + piece + ' on ' + move.from + '.'];
}
