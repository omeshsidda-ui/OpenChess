import { Chess, type Square } from 'chess.js';
import type { LineReplay } from './coaching';
import { PIECE_NAMES } from './pieces';

export function matePattern(board: Chess) {
  if (!board.isCheckmate()) return;
  const side = board.turn();
  const king = board.findPiece({ type: 'k', color: side })[0];
  const attackers = board.attackers(king, side === 'w' ? 'b' : 'w');
  if (attackers.length !== 1) return;
  const checker = attackers[0];
  const piece = board.get(checker)!.type;
  const rank = Number(king[1]);
  const file = king.charCodeAt(0);
  const backRank = rank === (side === 'w' ? 1 : 8);
  if (
    piece !== 'n' &&
    !(backRank && checker[1] === king[1] && (piece === 'q' || piece === 'r'))
  )
    return;
  for (let x = file - 1; x <= file + 1; x++) {
    if (x < 97 || x > 104) continue;
    for (let y = rank - 1; y <= rank + 1; y++) {
      if (y < 1 || y > 8 || (y === rank && (piece !== 'n' || x === file)))
        continue;
      const square = (String.fromCharCode(x) + y) as Square;
      if (board.get(square)?.color !== side) return;
    }
  }
  return piece === 'n'
    ? 'Smothered checkmate. The king’s own pieces surround it, so it cannot escape the knight.'
    : 'Back-rank checkmate. The king’s own pieces block every exit from the back rank.';
}

// Require proof that a recapture was already legal before the intermediate
// check. Verify the previous capture against the actual parent position.
export function intermediateCheck(
  line: LineReplay,
  previousFen?: string,
  previousMove?: string | null,
) {
  const [first, reply, take] = line.events;
  if (
    !previousFen ||
    !previousMove ||
    !first.check ||
    !take?.captured ||
    take.from === first.to ||
    first.isCastle ||
    reply.isCastle ||
    take.capturedSquare !== take.to ||
    reply.to === take.to ||
    previousMove.slice(2, 4) !== take.to
  )
    return;
  const prior = new Chess(previousFen);
  const move = prior
    .moves({ verbose: true })
    .find((m) => m.lan === previousMove && m.captured);
  if (!move) return;
  prior.move(move);
  if (
    prior.fen() !== line.startBoard.fen() ||
    !prior
      .moves({ square: take.from, verbose: true })
      .some((m) => m.lan === take.uci)
  )
    return;
  return `${first.san} slips in an intermediate check before taking back on ${take.to}. After ${reply.san}, ${take.san} recaptures the ${PIECE_NAMES[take.captured]}.`;
}

export function kingDecoy(line: LineReplay) {
  const [first, reply, finish] = line.events;
  if (
    !finish?.checkmate ||
    reply.piece !== 'k' ||
    reply.capturedSquare !== first.to ||
    first.promotion ||
    first.piece === 'p' ||
    first.isCastle
  )
    return;
  // The same mating move must not have worked before the offer.
  const before = new Chess(line.startBoard.fen());
  const immediate = before
    .moves({ square: finish.from, verbose: true })
    .find((m) => m.lan === finish.uci);
  if (immediate?.san.endsWith('#')) return;
  return `${first.san} offers the ${PIECE_NAMES[first.piece]} as a decoy. If the king takes with ${reply.san}, ${finish.san} delivers checkmate.`;
}
