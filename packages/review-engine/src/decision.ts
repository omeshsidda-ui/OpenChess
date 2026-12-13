import { Chess, type Color, type Move, type Square } from 'chess.js';
import type { CandidateEvidence, LineScore } from '@openchess/engine-uci';
import type { ReviewNode, ReviewReport } from './index';
import type { Phase } from './phases';
import { replayLine } from './coaching';
import { winPercent } from './grading';
import { PIECE_VALUES } from './pieces';

function inspect(fen: string, side: Color, line: LineScore, depth: number) {
  if (line.depth !== depth || !line.pv.length) return;
  const replay = replayLine(fen, line.pv, side);
  if (!replay || replay.events.length !== line.pv.length) return;
  const { finalBoard, events } = replay;
  if (line.mate !== null) {
    const sign = finalBoard.turn() === 'b' ? 1 : -1;
    if (
      line.cp !== null ||
      !finalBoard.isCheckmate() ||
      line.mate !== sign * Math.ceil(events.length / 2)
    )
      return;
  } else if (!Number.isFinite(line.cp) || finalBoard.isCheckmate()) return;

  let delta = 0,
    trough = 0;
  let recovered = false;
  for (const event of events) {
    const promotion = event.promotion
      ? PIECE_VALUES[event.promotion] - PIECE_VALUES.p
      : 0;
    delta += (event.side === side ? 1 : -1) * (event.capturedValue + promotion);
    trough = Math.min(trough, delta);
    if (event.ply >= 2 && delta > -2) recovered = true;
  }
  return {
    line,
    reply: events[1]?.uci ?? null,
    // Includes captures of exposed pieces other than the one that moved.
    captureReplies: replay.firstBoard.isGameOver()
      ? []
      : replay.firstBoard
          .moves({ verbose: true })
          .filter((move) => move.captured)
          .map((move) => move.lan),
    checks: events.filter((e) => e.check).map((e) => e.uci),
    material: {
      recovered,
      trough,
      net: replay.netGain,
      recaptureEstimate: replay.worstCaseNetGain,
    },
    after: replay.firstBoard.fen(),
  };
}

// A replay describes what happens on one searched line. A temporary material
// deficit alone never proves a sound sacrifice or a unique saving move.
export function decisionEvidence(
  nodes: readonly ReviewNode[],
  i: number,
  data: CandidateEvidence,
  phase: Phase,
  book: boolean,
  tags: Readonly<Record<string, string>>,
) {
  const before = nodes[i - 1],
    after = nodes[i];
  if (
    !before ||
    !after ||
    data.source !== 'openchess-local' ||
    data.parentFen !== before.fen ||
    data.played.pv[0] !== after.uci
  )
    return;
  const board = new Chess(before.fen);
  const mover = board.turn();
  const depth = data.best.depth;
  if (
    !Number.isInteger(depth) ||
    depth < 2 ||
    data.legalMoves !== board.moves().length ||
    data.legalMoves > 1 !== !!data.runnerUp ||
    data.best.pv[0] === data.runnerUp?.pv[0]
  )
    return;
  const best = inspect(before.fen, mover, data.best, depth);
  const played = inspect(before.fen, mover, data.played, depth);
  const runnerUp =
    data.runnerUp && inspect(before.fen, mover, data.runnerUp, depth);
  if (
    !best ||
    !played ||
    played.after !== after.fen ||
    (data.runnerUp && !runnerUp)
  )
    return;
  for (const candidate of [best, runnerUp]) {
    if (
      candidate &&
      candidate.line.pv[0] === after.uci &&
      (candidate.line.cp !== played.line.cp ||
        candidate.line.mate !== played.line.mate)
    )
      return;
  }
  const tag = mover === 'w' ? 'WhiteElo' : 'BlackElo';
  const rating = Number(tags[tag]);
  return {
    parentFen: before.fen,
    beforeOpponentFen: nodes[i - 2]?.fen ?? null,
    opponentMove: before.uci,
    actualReply: nodes[i + 1]?.uci ?? null,
    mover,
    phase,
    book,
    rating:
      Number.isSafeInteger(rating) && rating > 0
        ? { tag, value: rating }
        : null,
    result: ['1-0', '0-1', '1/2-1/2'].includes(tags.Result)
      ? tags.Result
      : null,
    backend: data.backend,
    budgetMs: data.budgetMs,
    legalMoves: data.legalMoves,
    best,
    played,
    runnerUp,
    tied:
      !!runnerUp &&
      best.line.cp === runnerUp.line.cp &&
      best.line.mate === runnerUp.line.mate,
  };
}

// The loss ranking alone never selects a successful save. Reserve up to two
// extra roots for good moves facing a concrete threat or a possible sacrifice.
// These are search priorities only, never classification criteria.
export function refinementRoots(
  nodes: readonly ReviewNode[],
  report: ReviewReport,
) {
  const roots = new Set<number>();
  for (const id of report.turningPoints.slice(0, 4)) {
    const i = nodes.findIndex((node) => node.id === id);
    if (i > 0) {
      roots.add(i - 1);
      roots.add(i);
    }
  }
  const checkingOffers: number[] = [],
    offers: number[] = [],
    evasions: number[] = [];
  for (let i = 1; i < nodes.length; i++) {
    const move = nodes[i];
    if (
      roots.has(i - 1) ||
      report.moves[move.id]?.label !== 'best' ||
      !move.uci
    )
      continue;
    const board = new Chess(move.fen);
    if (board.isGameOver()) continue;
    const target = move.uci.slice(2, 4) as Square;
    const piece = board.get(target);
    const highValueExposed = board
      .board()
      .some((row) =>
        row.some(
          (p) =>
            p &&
            p.color !== board.turn() &&
            PIECE_VALUES[p.type] >= 5 &&
            board.isAttacked(p.square, board.turn()),
        ),
      );
    if (
      highValueExposed ||
      (piece &&
        PIECE_VALUES[piece.type] >= 3 &&
        board.isAttacked(target, board.turn()))
    )
      (board.isCheck() ? checkingOffers : offers).push(i - 1);
    else if (nodes[i - 1].san?.endsWith('+')) evasions.push(i - 1);
  }
  for (const root of [...checkingOffers, ...offers, ...evasions].slice(0, 2))
    roots.add(root);
  return roots;
}

// Scores are oriented to the decision maker. These are conservative OpenChess
// gates in centipawns, independent of displayed win percentages.
function value(line: LineScore, side: Color) {
  return (
    (side === 'w' ? 1 : -1) * (line.cp ?? Math.sign(line.mate!) * Infinity)
  );
}

export type Decision = NonNullable<ReturnType<typeof decisionEvidence>>;
export type Judgment =
  | { label: 'great' | 'best' | 'miss' }
  | { label: 'brilliant'; acceptance: LineScore; decline?: LineScore };

// Each piece acceptance needs its own line. Other replies are searched
// together by type, keeping the strongest reply within each group.
export function defenseGroup(move: Move) {
  if (move.captured && move.captured !== 'p') return move.lan;
  if (/[+#]/.test(move.san)) return 'check';
  return move.captured || move.promotion ? 'forcing' : 'quiet';
}

export function specialGrade(
  d: Decision,
  data: CandidateEvidence,
  opponentLoss: number | null | undefined,
  beforeOpponent?: number | null,
): Judgment | undefined {
  const prev = data.previous,
    second = d.runnerUp;
  const depth = d.best.line.depth;
  if (!prev || !second || d.book || d.legalMoves < 2) return;
  const side = d.mover,
    played = d.played.line.pv[0];
  for (const line of [prev.best, prev.played, prev.runnerUp])
    if (!inspect(d.parentFen, side, line, depth - 1)) return;
  if (prev.played.pv[0] !== played || prev.best.pv[0] === prev.runnerUp.pv[0])
    return;
  const passes = [
    prev,
    { best: d.best.line, played: d.played.line, runnerUp: second.line },
  ];
  // A short search can still produce a complete mate tree. Grant the
  // depth exception only when both passes force opposite outcomes.
  if (
    depth < 4 &&
    !passes.every(
      (p) =>
        p.best.mate !== null &&
        value(p.best, side) > 0 &&
        p.runnerUp.mate !== null &&
        value(p.runnerUp, side) < 0 &&
        p.played.pv[0] === p.best.pv[0],
    )
  )
    return;
  // A ranked alternative may be the played move, but cannot have
  // two different scores. A separately searched move may narrowly
  // outrank the runner-up due to search noise, never the top choice.
  for (const p of passes) {
    const first = value(p.best, side),
      next = value(p.runnerUp, side),
      actual = value(p.played, side);
    if (
      next > first ||
      actual > first ||
      (played !== p.best.pv[0] &&
        actual > next &&
        (actual >= first || actual - next > 5))
    )
      return;
    for (const candidate of [p.best, p.runnerUp]) {
      if (
        candidate.pv[0] === played &&
        (candidate.cp !== p.played.cp || candidate.mate !== p.played.mate)
      )
        return;
    }
  }
  if (
    d.tied &&
    played !== d.best.line.pv[0] &&
    // Tied moves can swap order. Both choices must still share the top
    // score at the prior depth.
    [prev.best, prev.runnerUp].some(
      (line) =>
        line.pv[0] === d.best.line.pv[0] &&
        line.cp === prev.best.cp &&
        line.mate === prev.best.mate,
    ) &&
    passes.every(
      (p) => p.best.cp === p.played.cp && p.best.mate === p.played.mate,
    )
  )
    return { label: 'best' };
  if (prev.best.pv[0] !== d.best.line.pv[0]) return;
  // A previous error must have *created* the chance. Convert the earlier
  // White score at the call site, before comparing the same player's odds.
  const opportunity =
    (opponentLoss ?? 0) >= 10 &&
    passes.every(
      (p) =>
        beforeOpponent == null ||
        (value(p.best, side) >= 180
          ? beforeOpponent < winPercent(180)
          : beforeOpponent <= winPercent(-180)),
    );

  if (played !== d.best.line.pv[0]) {
    if (
      opportunity &&
      passes.every(
        (p) =>
          (value(p.best, side) >= 180 &&
            value(p.played, side) <= 50 &&
            value(p.played, side) > -180) ||
          (value(p.best, side) >= -50 &&
            value(p.best, side) <= 50 &&
            value(p.played, side) <= -180),
      )
    )
      return { label: 'miss' };
    return;
  }
  if (
    !passes.every(
      (p) =>
        value(p.best, side) === value(p.played, side) &&
        value(p.best, side) >= -50 &&
        value(p.runnerUp, side) < value(p.best, side),
    )
  )
    return;
  if (d.best.line.mate !== null && data.alternativeMate !== null) return;
  const board = new Chess(d.parentFen);
  const move = board.move(played);
  if (move.san.endsWith('#') || move.promotion || board.isGameOver()) return;
  // Second place bounds every other move, including every safe alternative.
  // If even this bound is winning we abstain from awarding a sacrifice.
  const audit = data.defenses;
  if (audit && passes.every((p) => value(p.runnerUp, side) < 180)) {
    const replies = board.moves({ verbose: true });
    if (audit.count !== replies.length) return;
    const missing = new Set(replies.map(defenseGroup));
    let acceptance: LineScore | undefined;
    let decline: LineScore | undefined;
    for (const line of audit.lines) {
      const reply = replies.find((m) => m.lan === line.pv[1]);
      const branch = inspect(d.parentFen, side, line, 4);
      if (
        !reply ||
        !branch ||
        line.pv[0] !== played ||
        !missing.delete(defenseGroup(reply)) ||
        value(line, side) < -50
      )
        return;

      if (
        !reply.captured &&
        (!decline || value(line, side) < value(decline, side))
      )
        decline = line;
      if (!reply.captured || reply.captured === 'p' || reply.promotion)
        continue;
      if (
        reply.to !== move.to &&
        new Chess(d.parentFen).isAttacked(reply.to, board.turn())
      )
        continue;
      const cost =
        PIECE_VALUES[reply.captured] -
        (move.captured ? PIECE_VALUES[move.captured] : 0);
      // A PV may choose a stronger continuation instead of taking a
      // piece straight back. Check the legal recaptures independently.
      if (cost < 2) continue;
      const accepted = new Chess(reply.after);
      if (
        accepted
          .moves({ verbose: true })
          .some(
            (m) =>
              m.to === reply.to &&
              m.captured &&
              cost -
                PIECE_VALUES[m.captured] -
                (m.promotion ? PIECE_VALUES[m.promotion] - 1 : 0) <
                2,
          )
      )
        continue;
      // Require a sustained deficit or a forced mate, never a simple trade.
      if (
        line.mate !== null ||
        (branch.material.net <= -2 &&
          !branch.material.recovered &&
          line.pv.length >= 4 &&
          !branch.checks.includes(line.pv.at(-1)!))
      ) {
        // Keep the strongest qualifying acceptance from this same audit.
        if (!acceptance || value(line, side) < value(acceptance, side))
          acceptance = line;
      }
    }
    if (acceptance && missing.size === 0)
      return { label: 'brilliant', acceptance, decline };
  }
  if (
    move.captured ||
    // A queen retreat compared only to leaving the queen en prise is
    // weak evidence of a difficult save.
    (move.piece === 'q' &&
      !board.inCheck() &&
      second.reply?.slice(2, 4) === move.from &&
      second.line.pv[0].slice(0, 2) !== move.from) ||
    // Do not keep handing out Great for successive checks in a mating line.
    (d.best.line.mate !== null && !opportunity) ||
    !passes.every(
      (p) =>
        winPercent(value(p.best, side)) - winPercent(value(p.runnerUp, side)) >=
        10,
    ) ||
    (!opportunity && !passes.every((p) => value(p.runnerUp, side) <= -180))
  )
    return;
  if (
    passes.every(
      (p) =>
        value(p.runnerUp, side) <= -180 ||
        (value(p.best, side) >= 180 && value(p.runnerUp, side) <= 50),
    )
  )
    return { label: 'great' };
}
