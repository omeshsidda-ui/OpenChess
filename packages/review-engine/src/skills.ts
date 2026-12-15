import {
  Chess,
  DEFAULT_POSITION,
  type Color,
  type Move,
  type Square,
} from 'chess.js';
import type { ReviewNode, ReviewReport } from './index';
import { replayLine, type LineReplay } from './coaching';
import { decisionPhases } from './phases';
import { PIECE_NAMES, PIECE_VALUES } from './pieces';
import { formatTargets, pinnedPiece, threatenedTargets } from './tactics';

export type Skill =
  | 'development'
  | 'castling'
  | 'opening'
  | 'fork'
  | 'pin'
  | 'hanging';
export type SkillEvidence = { skill: Skill; detail: string };
export type SkillMoment = SkillEvidence & {
  nodeId: string;
  decision: string;
  notation: string;
  side: Color;
};

function material(move: Move) {
  return (
    (move.captured ? PIECE_VALUES[move.captured] : 0) +
    (move.promotion ? PIECE_VALUES[move.promotion] - 1 : 0)
  );
}

// Minimum immediate gain: every legal reply must leave a target that the
// forking piece can take, even after charging for any legal recapture.
function winningFork(line: LineReplay) {
  const {
    firstBoard: board,
    events: [move],
  } = line;
  if (!line.firstMoveSafe || move.piece === 'k') return;
  const targets = threatenedTargets(
    board,
    move.to,
    move.side,
    move.promotion ?? move.piece,
  );
  if (targets.length < 2) return;
  const replies = board.moves({ verbose: true });
  if (
    !replies.every((reply) => {
      if (reply.to === move.to) return false;
      const next = new Chess(reply.after);
      if (next.isGameOver()) return false;
      return next.moves({ square: move.to, verbose: true }).some((take) => {
        if (
          !take.captured ||
          !targets.some(
            (target) =>
              target.type === take.captured &&
              target.square === take.to &&
              reply.to !== take.to &&
              reply.from !== take.to,
          )
        )
          return false;
        const after = new Chess(take.after);
        if (after.isDraw()) return false;
        const recapture = after
          .moves({ verbose: true })
          .some((counter) => counter.captured && counter.to === take.to);
        return (
          material(take) -
            material(reply) -
            (recapture ? PIECE_VALUES[take.promotion ?? take.piece] : 0) >
          0
        );
      });
    })
  )
    return;
  return {
    skill: 'fork',
    detail: `Forked ${formatTargets(targets)} with a material gain available after every reply.`,
  } satisfies SkillEvidence;
}

function newPin(line: LineReplay) {
  const {
    firstBoard: board,
    startBoard,
    events: [move],
  } = line;
  const king = board.findPiece({ color: board.turn(), type: 'k' })[0];
  if (
    !king ||
    move.check ||
    (!line.firstMoveSafe &&
      move.capturedValue < PIECE_VALUES[move.promotion ?? move.piece])
  )
    return;
  const pin = pinnedPiece(board, king, move.to, move.promotion ?? move.piece);
  if (!pin) return;
  const previous = pinnedPiece(startBoard, king, move.from, move.piece);
  if (previous?.square === pin.square) return;

  // A piece with no additional legal moves when the pinner is removed
  // is already constrained by something else. Don't award that pin.
  const legal = new Set(
    board.moves({ square: pin.square, verbose: true }).map((m) => m.lan),
  );
  const withoutPinner = new Chess(board.fen());
  withoutPinner.remove(move.to);
  if (
    legal.has(pin.square + move.to) ||
    !withoutPinner
      .moves({ square: pin.square, verbose: true })
      .some((m) => !legal.has(m.lan))
  )
    return;
  return {
    skill: 'pin',
    detail: `Pinned the ${PIECE_NAMES[pin.type]} on ${pin.square} to the king on ${king}.`,
  } satisfies SkillEvidence;
}

export function tacticalSkills(line: LineReplay): SkillEvidence[] {
  const {
    firstBoard: board,
    events: [move],
  } = line;
  if (board.isGameOver()) return [];
  const evidence: SkillEvidence[] = [winningFork(line), newPin(line)].filter(
    (item) => item !== undefined,
  );
  if (
    move.captured &&
    move.captured !== 'p' &&
    !board
      .moves({ verbose: true })
      .some(
        (reply) =>
          reply.san.endsWith('#') ||
          (reply.captured && reply.to === move.to) ||
          material(reply) >= move.capturedValue,
      )
  ) {
    evidence.push({
      skill: 'hanging',
      detail: `Captured the ${PIECE_NAMES[move.captured]} on ${move.capturedSquare} without an immediate recapture or equal material loss.`,
    });
  }
  return evidence;
}

const originalPosition = DEFAULT_POSITION.split(' ').slice(0, 4).join(' ');
const quality = new Set([
  'book',
  'brilliant',
  'great',
  'best',
  'excellent',
  'good',
]);

export function reviewedSkills(
  nodes: readonly ReviewNode[],
  report: ReviewReport,
  book: ReadonlySet<string>,
  side?: Color,
): SkillMoment[] {
  const phases = decisionPhases(nodes);
  const original =
    nodes[0]?.fen.split(' ').slice(0, 4).join(' ') === originalPosition;
  const touched = new Set<Square>();
  const moments: SkillMoment[] = [];
  const credited = new Set<string>();
  for (let i = 1; i < nodes.length; i++) {
    const node = nodes[i],
      parent = nodes[i - 1];
    const grade = report.moves[node.id];
    if (!node.uci) continue;
    const from = node.uci.slice(0, 2) as Square;
    const firstDeparture = !touched.has(from);
    touched.add(from);
    touched.add(node.uci.slice(2, 4) as Square);
    const fen = parent.fen.split(' ');
    const mover = fen[1] === 'b' ? 'b' : 'w';
    if (
      (side && side !== mover) ||
      !grade ||
      grade.forced ||
      !quality.has(grade.label)
    )
      continue;
    const verified = replayLine(parent.fen, [node.uci], mover);
    if (!verified || verified.firstBoard.fen() !== node.fen) continue;
    // The penultimate played move can be labelled best in a lost position.
    if (nodes[i + 1]?.san?.endsWith('#')) continue;
    const [move] = verified.events;
    const evidence = tacticalSkills(verified);
    if (book.has(node.id) && grade.label === 'book') {
      evidence.push({
        skill: 'opening',
        detail: 'Played a move from the opening book.',
      });
    }
    if (verified.firstMoveSafe && !verified.firstBoard.isGameOver()) {
      if (move.isCastle) {
        evidence.push({
          skill: 'castling',
          detail:
            'Castled, moving the king off the e-file and bringing the rook toward the center.',
        });
      }
      const home = mover === 'w' ? '1' : '8';
      if (
        original &&
        firstDeparture &&
        phases.get(node.id) === 'Opening' &&
        from[1] === home &&
        move.to[1] !== home &&
        ((move.piece === 'n' && 'bg'.includes(from[0])) ||
          (move.piece === 'b' && 'cf'.includes(from[0])))
      ) {
        evidence.push({
          skill: 'development',
          detail: `Developed the ${PIECE_NAMES[move.piece]} from ${from} to ${move.to}.`,
        });
      }
    }
    const decision = `${fen.slice(0, 4).join(' ')} ${node.uci}`;
    for (const item of evidence) {
      // Taking back a piece in an equal (or losing) exchange is not
      // spotting a hanging piece. Check what was just taken on that square.
      if (
        item.skill === 'hanging' &&
        i >= 2 &&
        parent.uci?.slice(2, 4) === move.to
      ) {
        const lost = new Chess(nodes[i - 2].fen).get(move.to);
        if (
          lost?.color === mover &&
          PIECE_VALUES[lost.type] >= move.capturedValue
        )
          continue;
      }
      const key = decision + ' ' + item.skill;
      if (credited.has(key)) continue;
      credited.add(key);
      moments.push({
        ...item,
        nodeId: node.id,
        decision,
        notation: `${fen[5]}${mover === 'w' ? '.' : '…'} ${move.san}`,
        side: mover,
      });
    }
  }
  return moments;
}
