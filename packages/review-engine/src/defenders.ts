import { Chess } from 'chess.js';
import type { LineReplay, ReplayEvent } from './coaching';
import { PIECE_NAMES, PIECE_VALUES } from './pieces';

// Reproduce the *same* capture one turn earlier. Geometric defenders
// include pinned pieces, so enumerate actual legal recaptures instead.
function recaptures(start: Chess, capture: ReplayEvent) {
  const board = new Chess(start.fen());
  const move = board
    .moves({ square: capture.from, verbose: true })
    .find((m) => m.lan === capture.uci && m.captured === capture.captured);
  if (!move) return;
  board.move(move);
  return board.isGameOver()
    ? []
    : board
        .moves({ verbose: true })
        .filter((m) => m.to === capture.to)
        .map((m) => m.from);
}

export function defenderIdea(line: LineReplay) {
  const [first, reply, capture] = line.events;
  if (
    !capture?.captured ||
    capture.captured === 'p' ||
    capture.promotion ||
    capture.from === first.to ||
    reply.to === capture.to ||
    reply.isCastle ||
    first.isCastle ||
    line.startBoard.get(capture.to)?.type !== capture.captured ||
    line.startBoard.get(capture.from)?.type !== capture.piece
  )
    return;
  if (
    !line.startBoard.isAttacked(capture.to, reply.side) ||
    !line.startBoard.attackers(capture.to, first.side).includes(capture.from)
  )
    return;
  const prior = recaptures(line.startBoard, capture);
  if (prior?.length !== 1) return;
  const guard = prior[0];
  const after = new Chess(line.firstBoard.fen());
  after.move(reply.uci);
  const remaining = recaptures(after, capture);
  if (!remaining || remaining.length || after.isGameOver()) return;
  const name = PIECE_NAMES[line.startBoard.get(guard)!.type];
  const target = PIECE_NAMES[capture.captured];
  const finish = `After ${reply.san}, ${capture.san} takes the ${target} on ${capture.to} without an immediate recapture.`;
  if (guard === first.capturedSquare)
    return `${first.san} removes the defending ${name} on ${guard}. ${finish}`;
  if (
    guard === reply.from &&
    reply.capturedSquare === first.to &&
    !reply.promotion &&
    !after.attackers(capture.to, reply.side).includes(reply.to)
  ) {
    const other = first.captured && recaptures(line.startBoard, first);
    if (other?.length === 1 && other[0] === guard)
      return `The ${name} on ${guard} is overloaded and cannot recapture on both ${first.to} and ${capture.to}. ${finish}`;
    return `${first.san} draws the ${name} away from its defense of ${capture.to} in this line. ${finish}`;
  }
  // Prove the interposition itself blocks the ray, independently of
  // any pin or check introduced by the opponent's reply.
  if (
    guard !== reply.from &&
    after.get(first.to)?.color === first.side &&
    !after.attackers(capture.to, reply.side).includes(guard)
  ) {
    after.remove(first.to);
    if (after.attackers(capture.to, reply.side).includes(guard))
      return `${first.san} blocks the ${name} on ${guard} from defending ${capture.to}. ${finish}`;
  }
}

// Only describe the piece's own escape moves. Other defenses, including
// counterchecks or interpositions, can still be available.
export function trappedIdea(line: LineReplay) {
  const [first, reply, take] = line.events;
  if (
    !take?.captured ||
    PIECE_VALUES[take.captured] < 3 ||
    take.from !== first.to ||
    reply.to === take.to ||
    first.check ||
    line.startBoard.attackers(take.to, first.side).includes(first.from) ||
    !line.firstBoard.attackers(take.to, first.side).includes(first.to)
  )
    return;
  const escapes = line.firstBoard.moves({ square: take.to, verbose: true });
  for (const move of escapes) {
    if (move.captured && PIECE_VALUES[move.captured] >= take.capturedValue)
      return;
    const board = new Chess(line.firstBoard.fen());
    board.move(move);
    if (
      board.isGameOver() ||
      !board
        .moves({ verbose: true })
        .some((m) => m.to === move.to && m.captured)
    )
      return;
  }
  return `The ${PIECE_NAMES[take.captured]} on ${take.to} has no safe square to move to. After ${reply.san}, ${take.san} takes it.`;
}

// Compare the opponent's exact capture after both choices. A different
// tactic may still exist, so never describe the whole position as safe.
export function preventionIdea(best: LineReplay, punishment: LineReplay) {
  const [choice] = best.events;
  const [take] = punishment.events;
  if (
    !take.captured ||
    take.capturedSquare !== take.to ||
    take.promotion ||
    choice.isCastle ||
    choice.promotion ||
    best.firstBoard.isGameOver() ||
    best.startBoard.get(take.to)?.type !== take.captured ||
    best.startBoard.get(take.to)?.color !== choice.side ||
    punishment.startBoard.get(take.from)?.type !==
      best.startBoard.get(take.from)?.type
  )
    return;
  const board = best.firstBoard;
  const target = PIECE_NAMES[take.captured];
  if (
    choice.from === take.to &&
    !board
      .moves({ verbose: true })
      .some((m) => m.to === choice.to && m.captured)
  )
    return `${choice.san} moves the ${target} out of capture.`;
  if (choice.capturedSquare === take.from)
    return `${choice.san} takes the attacking ${PIECE_NAMES[take.piece]} first.`;
  const capture = board
    .moves({ square: take.from, verbose: true })
    .find((m) => m.lan === take.uci);
  if (!capture) return `After ${choice.san}, that capture is no longer legal.`;
  if (
    punishment.firstBoard.moves({ verbose: true }).some((m) => m.to === take.to)
  )
    return;
  const alternative = new Chess(board.fen());
  alternative.move(capture);
  if (alternative.isGameOver()) return;
  const recapture = alternative
    .moves({ verbose: true })
    .find((m) => m.to === take.to && m.captured);
  if (recapture?.san === capture.san)
    return `After ${choice.san}, the ${PIECE_NAMES[recapture.piece]} can take back on ${take.to}.`;
  if (recapture)
    return `${choice.san} adds a defense so that ${recapture.san} recaptures after ${capture.san}.`;
}
