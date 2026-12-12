import { Chess } from 'chess.js';
import type { Evaluation, MoveReview, ReviewNode, ReviewReport } from './index';
import { replayLine } from './coaching';
import { PIECE_NAMES } from './pieces';
import { positionalIdea } from './position';
import { tacticalIdea } from './tactics';

type Tags = Readonly<Record<string, string>>;
export type Audience = 'White' | 'Black';
type Context = {
  audience?: Audience;
  opening?: {
    last: string;
    name: string;
    departure?: string;
    history?: string;
  };
};

// Editorial defaults only. A missing or provisional rating leaves the
// underlying explanation intact. These bands never enter scoring.
function level(tags: Tags, player: Audience) {
  const value = tags[player + 'Elo'];
  if (
    !value ||
    !/^[1-9]\d{0,3}$/.test(value) ||
    Number(value) > 4000 ||
    tags[player + 'Title'] === 'BOT'
  )
    return;
  return Number(value) < 1200
    ? 'learning'
    : Number(value) < 1800
      ? 'practice'
      : 'analysis';
}

function location(parent: ReviewNode, node: ReviewNode) {
  const [, side, , , , number] = parent.fen.split(' ');
  return number + (side === 'w' ? '.' : '...') + node.san;
}

function openingIdea(before: ReviewNode, node: ReviewNode) {
  if (!node.uci) return;
  const side = before.fen.split(' ')[1] === 'w' ? 'w' : 'b';
  const line = replayLine(before.fen, [node.uci], side);
  if (!line || line.firstBoard.fen() !== node.fen) return;
  const [move] = line.events;
  const tactic = tacticalIdea(line);
  if (tactic) return tactic;
  if (move.check)
    return `${move.san} gives check. The opponent has to answer it.`;
  if (move.captured)
    return `${move.san} takes the ${PIECE_NAMES[move.captured]} on ${move.capturedSquare}.`;
  if (move.piece === 'p') {
    const centers = (['d4', 'e4', 'd5', 'e5'] as const).filter((s) =>
      line.firstBoard.attackers(s, side).includes(move.to),
    );
    if (centers.length) {
      const occupies = ['d4', 'e4', 'd5', 'e5'].includes(move.to);
      return `The pawn on ${move.to} ${occupies ? 'occupies the center and ' : ''}controls ${centers.join(' and ')}.`;
    }
  }
  const positional = positionalIdea(line, 'Opening');
  if (positional) return positional;
  const targets = line.firstBoard
    .board()
    .flat()
    .filter(
      (p) =>
        p &&
        p.color !== side &&
        line.firstBoard.attackers(p.square, side).includes(move.to),
    );
  const target = targets.find((p) => p?.type !== 'k');
  if (target)
    return `The ${PIECE_NAMES[move.piece]} on ${move.to} attacks the ${PIECE_NAMES[target.type]} on ${target.square}.`;
}

function prompt(
  before: ReviewNode,
  move: MoveReview,
  depth: ReturnType<typeof level>,
) {
  if (
    !depth ||
    move.forced ||
    move.label === 'book' ||
    move.label === 'unscored'
  )
    return;
  const moves = move.lines?.alternative?.moves ?? move.lines?.played?.moves;
  if (!moves || moves.length < 2 || move.lines?.played?.source === 'tablebase')
    return;
  const side = before.fen.split(' ')[1] === 'w' ? 'w' : 'b';
  const line = replayLine(before.fen, moves.slice(0, 4), side);
  if (!line || line.events.length !== Math.min(4, moves.length)) return;
  const [first, answer] = line.events;
  if (depth === 'learning') {
    if (first.check)
      return 'A check must be answered before the other side can carry out its plan.';
    if (answer.captured)
      return `Watch the ${PIECE_NAMES[answer.piece]} on ${answer.from}. It can take the ${PIECE_NAMES[answer.captured]} on ${answer.capturedSquare} after ${first.san}.`;
    return `After ${first.san}, watch how the ${PIECE_NAMES[answer.piece]} moves from ${answer.from} to ${answer.to}.`;
  }
  if (depth === 'practice')
    return `After ${first.san}, what would you play for ${side === 'w' ? 'Black' : 'White'}?`;
  return `Study the line ${line.events.map((e) => e.san).join(' ')}.`;
}

// Derive display copy only after scoring. Never mutate a saved report.
export function narrate(
  nodes: readonly ReviewNode[],
  report: ReviewReport,
  tags: Tags,
  context: Context = {},
) {
  const moves = { ...report.moves };
  const opening = context.opening;
  for (let i = 1; i < nodes.length; i++) {
    const node = nodes[i],
      parent = nodes[i - 1],
      move = moves[node.id];
    if (!move) continue;
    const player =
      context.audience ??
      (parent.fen.split(' ')[1] === 'w' ? 'White' : 'Black');
    const depth = level(tags, player);
    let text = move.coach;
    if (move.label === 'book') {
      text = openingIdea(parent, node) ?? text;
      if (node.id === opening?.last) {
        const title = opening.name ? ' in ' + opening.name : '';
        text = [text, `Last book move${title}.`, opening.history]
          .filter(Boolean)
          .join(' ');
      }
    } else {
      if (node.id === opening?.departure)
        text = `This is the first move outside the opening book. ${text}`;
      const extra = prompt(parent, move, depth);
      if (extra) text += ' ' + extra;
    }
    if (text !== move.coach) moves[node.id] = { ...move, coach: text };
  }
  return { ...report, moves };
}

export function gameRecap(
  nodes: readonly ReviewNode[],
  report: ReviewReport,
  tags: Tags,
  scores: Readonly<Record<string, Evaluation | undefined>> = {},
) {
  if (nodes.length < 2) return;
  const played = nodes.slice(1);
  const graded = played.filter((n) => report.moves[n.id]?.label !== 'book');
  if (
    graded.some(
      (n) => !report.moves[n.id] || report.moves[n.id].label === 'unscored',
    )
  )
    return;
  const event = (node: ReviewNode) =>
    location(nodes[nodes.indexOf(node) - 1], node);
  const ending = played.at(-1)!;
  const outcome =
    ending.san?.endsWith('#') && new Chess(ending.fen).isCheckmate()
      ? `${event(ending)} ended the game in checkmate.`
      : new Map([
          ['1-0', 'White won.'],
          ['0-1', 'Black won.'],
          ['1/2-1/2', 'The game ended in a draw.'],
        ]).get(tags.Result);
  const loss = graded
    .filter(
      (n) => !report.moves[n.id].forced && (report.moves[n.id].loss ?? 0) >= 7,
    )
    .sort((a, b) => report.moves[b.id].loss! - report.moves[a.id].loss!)[0];
  const highlight = graded.find((n) =>
    ['great', 'brilliant'].includes(report.moves[n.id].label),
  );
  // Follow the displayed White-centric trace. Require a full pawn in
  // either direction before counting a change of leader. Gaps reset it.
  let leader = '',
    reversals = 0;
  for (const node of nodes) {
    const cp = scores[node.id]?.cp;
    if (cp == null || !Number.isFinite(cp)) {
      leader = '';
      continue;
    }
    if (Math.abs(cp) < 100) continue;
    const side = cp > 0 ? 'White' : 'Black';
    if (leader && leader !== side) reversals++;
    leader = side;
  }
  const moments = [loss, highlight]
    .filter((n): n is ReviewNode => !!n)
    .sort((a, b) => nodes.indexOf(a) - nodes.indexOf(b));
  const story = moments.map((n) => {
    const review = report.moves[n.id];
    if (n === loss) {
      const side =
        nodes[nodes.indexOf(n) - 1].fen.split(' ')[1] === 'w'
          ? 'White'
          : 'Black';
      return `${side}’s biggest drop came with ${event(n)} (${review.loss!.toFixed(1)} percentage points).`;
    }
    return `${event(n)} was a ${review.label} move.`;
  });
  if (!story.length)
    story.push(
      !graded.length
        ? 'Every move followed the opening book.'
        : 'No major evaluation drop stood out in this review.',
    );
  if (reversals && graded.length)
    story.unshift(
      reversals === 1
        ? 'The evaluation swung between sides once.'
        : `The evaluation swung between sides ${reversals} times.`,
    );
  if (outcome) story.push(outcome);
  return story.join(' ');
}
