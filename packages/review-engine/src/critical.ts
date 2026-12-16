import type { Decision, Judgment } from './decision';
import { moveIdea, replayLine, type LineReplay } from './coaching';
import { PIECE_NAMES } from './pieces';
import { tacticalIdea } from './tactics';
import type { CoachingLine, Evaluation } from './index';

function demonstration(line: LineReplay): CoachingLine {
  return {
    moves: line.events.map((e) => e.uci),
    source: line.finalBoard.isCheckmate() ? 'checkmate' : 'engine',
  };
}

// Only attribute a reply to the game when both the move and the resulting
// position agree. SAN always comes from the replay, even for imported games.
function gameReply(d: Decision, nextFen?: string) {
  if (!d.actualReply || !nextFen) return;
  const replay = replayLine(
    d.played.after,
    [d.actualReply],
    d.mover === 'w' ? 'b' : 'w',
  );
  if (replay?.finalBoard.fen() === nextFen) return replay.events[0];
}

function continuation(line: LineReplay) {
  const tail = line.events.slice(2);
  const mate = tail.at(-1)?.checkmate;
  if (mate && tail.length === 1) return `${tail[0].san} is checkmate`;
  if (mate && tail.length <= 5)
    return `mate follows in the line ${tail.map((e) => e.san).join(' ')}`;
  const follow = tail[0];
  if (!follow) return 'the engine sees enough compensation';
  if (mate)
    return `${follow.san} starts a mating line ending in ${tail.at(-1)!.san}`;
  if (follow.piece === 'k' && tail[2]?.piece === 'k' && !follow.captured)
    return `${follow.san} brings the king into play. After ${tail[1].san}, it can continue to ${tail[2].to}`;
  if (follow.check && tail[2]?.check)
    return `${follow.san} keeps the king under attack. After ${tail[1].san}, ${tail[2].san} gives another check`;
  if (follow.check && tail[2]?.captured)
    return `${follow.san} gains time. After ${tail[1].san}, ${tail[2].san} takes the ${PIECE_NAMES[tail[2].captured]}`;
  if (follow.check) return `${follow.san} gives check`;
  if (
    line.events[1].captured === 'r' &&
    follow.to === line.events[1].to &&
    (follow.captured === 'b' || follow.captured === 'n') &&
    tail[2]
  )
    return `${follow.san} trades the rook for a ${PIECE_NAMES[follow.captured]}. After ${tail[1].san}, try ${tail[2].san}`;
  if (follow.captured)
    return `${follow.san} takes the ${PIECE_NAMES[follow.captured]} on ${follow.capturedSquare}`;
  return `the engine suggests ${follow.san}`;
}

export function criticalLesson(
  d: Decision,
  judgment: Judgment,
  nextFen?: string,
  child?: Evaluation,
) {
  if (judgment.label !== 'brilliant' && judgment.label !== 'great') return;
  const main = replayLine(d.parentFen, d.played.line.pv, d.mover);
  if (!main) return;
  const [first, defense] = main.events;
  const actual = gameReply(d, nextFen);
  if (judgment.label === 'brilliant') {
    const accepted = replayLine(d.parentFen, judgment.acceptance.pv, d.mover);
    const take = accepted?.events[1];
    if (!accepted || !take?.captured) return;
    // Prefer a deeper legal continuation after the same acceptance.
    // Keep the original ranking independent of this teaching example.
    const response =
      child &&
      child.depth > judgment.acceptance.depth &&
      child.pv[0] === take.uci &&
      replayLine(d.parentFen, [first.uci, ...child.pv], d.mover);
    const example =
      defense?.uci === take.uci && main.finalBoard.isCheckmate()
        ? main
        : response &&
            child &&
            response.events.length === child.pv.length + 1 &&
            response.events.length >= 3 &&
            !accepted.finalBoard.isCheckmate() &&
            !response.finalBoard.isGameOver()
          ? response
          : accepted;
    const offer = `${first.san} offers the ${PIECE_NAMES[take.captured]} on ${take.capturedSquare}.`;
    const forced = main.firstBoard.moves().length === 1;
    const condition = forced ? `${take.san} is forced and` : `If ${take.san},`;
    const played =
      actual && !forced && actual.uci !== take.uci
        ? ` The game continued with ${actual.san}.`
        : '';
    const idea = `${condition} ${continuation(example)}.`;
    const decline =
      !actual &&
      judgment.decline &&
      replayLine(d.parentFen, judgment.decline.pv, d.mover);
    const contrast =
      decline && decline.events[2] && !forced
        ? ` After ${decline.events[1].san}, ${continuation(decline)}.`
        : '';

    return {
      coach:
        played || contrast
          ? `${offer.slice(0, -1)} — ${idea.replace(/^If /, 'if ')}${played || contrast}`
          : `${offer} ${idea}`,
      line: demonstration(example),
    };
  }
  if (!d.runnerUp) return;
  const other = replayLine(d.parentFen, d.runnerUp.line.pv, d.mover);
  if (!other) return;
  const [alternative, reply] = other.events;
  const comparison = reply
    ? `${alternative.san} allows ${reply.san}${reply.captured ? ' taking the ' + PIECE_NAMES[reply.captured] + ' on ' + reply.capturedSquare : ''}`
    : `The engine rates ${alternative.san} lower`;
  const mainMate = main.finalBoard.isCheckmate();
  const tactic = tacticalIdea(main) ?? moveIdea(main, d.phase);
  const idea =
    mainMate && main.events.length <= 6
      ? `${first.san} leads to mate in this line — ${main.events
          .slice(1)
          .map((e) => e.san)
          .join(' ')}.`
      : reply?.captured && reply.capturedSquare === first.from
        ? `${first.san} moves the ${PIECE_NAMES[first.piece]} off ${first.from}.`
        : (tactic ?? `${first.san} is the key move here.`);
  return {
    coach: idea.includes('. ') ? idea : `${idea} ${comparison}.`,
    line: defense ? demonstration(main) : undefined,
  };
}
