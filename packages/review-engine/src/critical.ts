import type { Decision, Judgment } from './decision';
import { moveIdea, replayLine, type LineReplay } from './coaching';
import { PIECE_NAMES } from './pieces';
import { tacticalIdea } from './tactics';
import type { CoachingLine } from './index';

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
  if (mate && tail.length <= 5)
    return `the line ends in mate with ${tail.map((e) => e.san).join(' ')}`;
  const follow = tail[0];
  if (!follow) return 'the engine sees enough compensation';
  if (follow.check) return `${follow.san} gives check`;
  if (follow.captured)
    return `${follow.san} takes the ${PIECE_NAMES[follow.captured]} on ${follow.capturedSquare}`;
  return `the engine suggests ${follow.san}`;
}

export function criticalLesson(
  d: Decision,
  judgment: Judgment,
  nextFen?: string,
) {
  if (judgment.label !== 'brilliant' && judgment.label !== 'great') return;
  const main = replayLine(d.parentFen, d.best.line.pv, d.mover);
  if (!main) return;
  const [first, defense] = main.events;
  const actual = gameReply(d, nextFen);
  if (judgment.label === 'brilliant') {
    const accepted = replayLine(d.parentFen, judgment.acceptance.pv, d.mover);
    const take = accepted?.events[1];
    if (!accepted || !take?.captured) return;
    const example =
      defense?.uci === take.uci && main.finalBoard.isCheckmate()
        ? main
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
