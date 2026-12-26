import { Chess, type Color, type Move, type Square } from 'chess.js';
import type { CandidateEvidence, LineScore } from '@openchess/engine-uci/types';
import type { ReviewNode, ReviewReport } from './index';
import type { Phase } from './phases';
import { replayLine } from './coaching';
import { missedConversion, winPercent } from './grading';
import { PIECE_VALUES } from './pieces';

function validatedLine(
  fen: string,
  side: Color,
  line: LineScore,
  depth: number,
) {
  if (!Number.isInteger(depth) || line.depth !== depth || !line.pv.length)
    return;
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

  return replay;
}

function inspect(fen: string, side: Color, line: LineScore, depth: number) {
  const replay = validatedLine(fen, side, line, depth);
  if (!replay) return;
  const { events } = replay;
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
  const played =
    data.played === data.best
      ? best
      : inspect(before.fen, mover, data.played, depth);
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

// Measure the commitment at the point of acceptance. Include the material
// already won and the best legal recapture (a pinned defender cannot take).
function offer(move: Move, reply: Move) {
  if (!reply.captured || reply.captured === 'p' || reply.promotion) return;
  const cost =
    PIECE_VALUES[reply.captured] -
    (move.captured ? PIECE_VALUES[move.captured] : 0);
  if (cost < 2) return;
  const direct = move.to === reply.to;
  if (!direct && PIECE_VALUES[reply.captured] < 5) return;
  const accepted = new Chess(reply.after);
  const responses = accepted.isAttacked(reply.to, move.color)
    ? accepted.moves({ verbose: true })
    : [];
  const refund = Math.max(
    0,
    ...responses.map((m) =>
      m.to === reply.to && m.captured
        ? PIECE_VALUES[m.captured] +
          (m.promotion ? PIECE_VALUES[m.promotion] - 1 : 0)
        : 0,
    ),
  );
  const net = cost - refund;
  // Some deflections look like equal trades. Only probe them if there is
  // a check elsewhere. Grading will require mate instead of the recapture.
  if (
    net < 2 &&
    !(
      net === 0 &&
      direct &&
      !move.captured &&
      responses.some((m) => m.to !== reply.to && /[+#]/.test(m.san))
    )
  )
    return;
  return { direct, net };
}

// The fallback audit cannot prove compensation for a piece that was
// already hanging or a nominal exchange with a recapture available.
function offerCost(move: Move, reply: Move, parent: Chess) {
  const candidate = offer(move, reply);
  return candidate &&
    (candidate.direct || !parent.isAttacked(reply.to, reply.color))
    ? candidate.net
    : 0;
}

// Spend the extra search on real offers, including quiet moves whose
// compensation is beyond the sweep horizon. This is not a grading rule.
export function refinementPlan(
  nodes: readonly ReviewNode[],
  report: ReviewReport,
) {
  const offers: { root: number; priority: number; reply: Move }[] = [];
  const evasions: number[] = [];
  const swings: { root: number; priority: number }[] = [];
  for (let i = 1; i < nodes.length; i++) {
    const node = nodes[i],
      grade = report.moves[node.id];
    if (
      !node.uci ||
      !grade ||
      grade.label === 'book' ||
      grade.forced ||
      grade.loss == null
    )
      continue;
    const root = i - 1;
    const next = report.moves[nodes[i + 1]?.id];
    const previous = report.moves[nodes[root].id];
    if (grade.loss >= 7) {
      // An error immediately handed back needs both parent searches.
      const adjacent = Math.max(previous?.loss ?? 0, next?.loss ?? 0);
      swings.push({ root, priority: grade.loss + Math.min(20, adjacent) });
    }
    if (node.san?.endsWith('#')) continue;
    if (grade.label === 'best' && nodes[root].san?.endsWith('+'))
      evasions.push(root);
    const board = new Chess(node.fen);
    const target = node.uci.slice(2, 4) as Square;
    const exposed = board
      .board()
      .some((row) =>
        row.some(
          (piece) =>
            piece &&
            piece.color !== board.turn() &&
            PIECE_VALUES[piece.type] >= (piece.square === target ? 3 : 5) &&
            board.isAttacked(piece.square, board.turn()),
        ),
      );
    if (!exposed || board.isGameOver()) continue;
    const parent = new Chess(nodes[root].fen);
    const move = parent
      .moves({ square: node.uci.slice(0, 2) as Square, verbose: true })
      .find((m) => m.lan === node.uci && m.after === node.fen);
    if (!move || move.promotion) continue;
    const loss = grade.loss;
    const captures = board
      .moves({ verbose: true })
      .filter((m) => m.captured && m.captured !== 'p');
    const candidates = captures.flatMap((reply) => {
      const candidate = offer(move, reply);
      if (!candidate) return [];
      const { net, direct } = candidate;
      // A short sweep may miss the point of a direct offer entirely.
      // Only prune speculative trades and unrelated hanging pieces.
      if (loss > 15 && !board.inCheck() && (!direct || !net)) return [];
      // Prefer commitments on the moved square and captures seen in play.
      // A queen left hanging can be the point of an interposition.
      const priority =
        Math.min(net, 6) +
        (direct ? 4 : 0) +
        (reply.lan === nodes[i + 1]?.uci ? 3 : 0) +
        (board.inCheck() ? 3 : 0) +
        (reply.piece === 'k' ? 3 : 0) +
        (net === 0 ? 1 : 0) -
        Math.min(loss, 8) / 4;
      return [{ root, priority, reply }];
    });
    const choice = candidates.sort((a, b) => b.priority - a.priority)[0];
    if (choice) offers.push(choice);
  }
  const sacrifices = new Map(
    offers
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 4)
      // Search adjacent offers in order so the child search cannot
      // overwrite the completed ranking at the next root.
      .sort((a, b) => a.root - b.root)
      .map((o) => [o.root, o.reply] as const),
  );
  const roots = new Set(sacrifices.keys());
  const ranked = swings.sort((a, b) => b.priority - a.priority);
  for (const { root } of ranked.slice(0, 8))
    if (roots.size < 10) roots.add(root);
  for (const { root } of ranked.slice(0, 4)) {
    if (
      roots.size < 10 &&
      root + 2 < nodes.length &&
      !report.moves[nodes[root + 2].id]?.forced
    )
      roots.add(root + 1);
  }
  for (const root of evasions.slice(0, 2)) if (roots.size < 10) roots.add(root);
  return { roots, sacrifices };
}

export function refinementRoots(
  nodes: readonly ReviewNode[],
  report: ReviewReport,
) {
  return refinementPlan(nodes, report).roots;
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
  | {
      label: 'brilliant';
      acceptance: LineScore;
      decline?: LineScore;
      defensive?: boolean;
    };

// Each piece acceptance needs its own line. Other replies are searched
// together by type, keeping the strongest reply within each group.
export function defenseGroup(move: Move) {
  if (move.captured && move.captured !== 'p') return move.lan;
  if (/[+#]/.test(move.san)) return 'check';
  return move.captured || move.promotion ? 'forcing' : 'quiet';
}

// An offer and its soundness are different questions. Check the unrestricted
// defense against the parent evaluations before considering the illustrative
// line where the opponent accepts (often a much weaker move).
function verifiedOffer(
  d: Decision,
  data: CandidateEvidence,
): Judgment | undefined {
  if (
    data.backend !== 'stockfish' ||
    !data.verification ||
    !data.previous ||
    !data.runnerUp ||
    data.best.depth < 9
  )
    return;
  const { defense, reply, accepted } = data.verification;
  const side = d.mover;
  const played = data.played.pv[0];
  // Defensive compensation is often positional. Allow a sub-pawn gap
  // only if already worse, the same direct offer is accepted by the best
  // defense, and all searches keep the mover in contention.
  const defensive =
    defense.pv[0] === reply &&
    reply.slice(2, 4) === played.slice(2, 4) &&
    [data.best, data.previous.best].every((line) => value(line, side) < 0) &&
    [data.played, data.previous.played, defense, accepted].every(
      (line) => value(data.best, side) - value(line, side) < 100,
    );
  for (const pass of [data.previous, data]) {
    const top = value(pass.best, side),
      actual = value(pass.played, side);
    if (
      actual <= -180 ||
      (defensive
        ? top - actual >= 100
        : winPercent(top) - winPercent(actual) >= 5) ||
      (pass.best.mate !== null && pass.played.mate !== pass.best.mate)
    )
      return;
  }
  if (
    defense.depth < 9 ||
    accepted.depth < 8 ||
    !validatedLine(d.played.after, side, defense, defense.depth) ||
    [defense, accepted].some(
      (line) =>
        value(line, side) <= -180 ||
        (!defensive &&
          winPercent(value(data.best, side)) - winPercent(value(line, side)) >=
            8),
    )
  )
    return;

  const board = new Chess(d.parentFen);
  const move = board.move(played);
  const take = board.moves({ verbose: true }).find((m) => m.lan === reply);
  if (!take || move.promotion || board.isGameOver()) return;
  const candidate = offer(move, take);
  if (!candidate) return;
  // Both plies have been added, so the mate origin shifts by one full
  // move. Never use this line as a root score or change its White sign.
  const acceptance: LineScore = {
    depth: accepted.depth + 2,
    pv: [played, reply, ...accepted.pv],
    cp: accepted.cp,
    mate:
      accepted.mate === null ? null : accepted.mate + Math.sign(accepted.mate),
  };
  const branch = validatedLine(d.parentFen, side, acceptance, acceptance.depth);
  if (!branch) return;
  const [first, capture, follow] = branch.events;
  if (!follow) return;
  if (accepted.mate !== null) {
    // A recapturable piece counts only when declining the recapture
    // immediately forces mate. A routine exchange never qualifies.
    if (!candidate.net && (!follow.check || follow.to === take.to)) return;
  } else {
    if (!candidate.net || accepted.pv.length < 3) return;
    const recovered =
      first.capturedValue +
      follow.capturedValue +
      (follow.promotion ? PIECE_VALUES[follow.promotion] - 1 : 0);
    const checks = branch.events.filter(
      (e) => e.side === side && e.check,
    ).length;
    // Ignore immediate material swaps, including captures elsewhere.
    // A king drawn out into another check can start a longer attack.
    if (
      capture.capturedValue - recovered < 2 &&
      !(take.piece === 'k' && first.check && follow.check && checks >= 3)
    )
      return;
    // A hanging piece elsewhere may have nothing to do with this move.
    if (
      !candidate.direct &&
      (!follow.check ||
        checks < 2 ||
        data.best.pv[0] !== played ||
        data.previous.best.pv[0] !== played)
    )
      return;
    // Evaluate the exchange locally. Recovering material several moves
    // later can be the compensation, and depends on where the PV stops.
    const [, , , counter, next] = branch.events;
    const deficit =
      capture.capturedValue +
      counter.capturedValue -
      recovered -
      next.capturedValue;
    if (!checks && deficit <= 0) return;
    // A quiet positional offer needs a lasting commitment, even when
    // the strongest defense delays or declines the capture.
    if (
      !follow.check &&
      deficit < 2 &&
      (defensive || (d.played.reply !== reply && defense.pv[0] !== reply))
    )
      return;
  }
  return { label: 'brilliant', acceptance, defensive };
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
  for (const line of new Set([prev.best, prev.played, prev.runnerUp]))
    if (!validatedLine(d.parentFen, side, line, depth - 1)) return;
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
  // Scores from the same ranking must agree at each completed depth.
  for (const p of passes) {
    if (value(p.runnerUp, side) > value(p.best, side)) return;
    for (const candidate of [p.best, p.runnerUp]) {
      if (
        candidate.pv[0] === played &&
        (candidate.cp !== p.played.cp || candidate.mate !== p.played.mate)
      )
        return;
    }
  }
  const sacrifice = verifiedOffer(d, data);
  if (sacrifice) return sacrifice;
  // Great and Miss depend on rank order. A separately searched move may
  // narrowly outrank the runner-up due to search noise, never the leader.
  for (const p of passes) {
    const first = value(p.best, side),
      next = value(p.runnerUp, side),
      actual = value(p.played, side);
    if (
      actual > first ||
      (played !== p.best.pv[0] &&
        actual > next &&
        (actual >= first || actual - next > 5))
    )
      return;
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
  const opportunity =
    (opponentLoss ?? 0) >= 10 &&
    (beforeOpponent == null || beforeOpponent < winPercent(180));
  // The specific winning move may change between depths. What matters
  // for a Miss is that both searches find a win and neither sees the
  // played move losing. Also recognize a decisive win reduced to equality.
  if (
    played !== d.best.line.pv[0] &&
    (depth >= 9 || prev.best.pv[0] === d.best.line.pv[0]) &&
    passes.every((p) => {
      const best = value(p.best, side),
        actual = value(p.played, side);
      return missedConversion(
        winPercent(best),
        winPercent(actual),
        opponentLoss,
        beforeOpponent,
      );
    })
  )
    return { label: 'miss' };

  const parent = new Chess(d.parentFen);
  const board = new Chess(d.parentFen);
  const move = board.move(played);
  if (move.san.endsWith('#') || move.promotion || board.isGameOver()) return;

  // Two deep searches that both accept a real offer test compensation
  // directly against the strongest reply. A four-ply material audit can
  // easily stop in the middle of a king hunt or a pawn race.
  if (
    !data.verification &&
    data.backend === 'stockfish' &&
    depth >= 9 &&
    passes.every(
      (p) =>
        p.best.pv[0] === played &&
        value(p.played, side) >= 75 &&
        value(p.runnerUp, side) < Math.max(180, value(p.played, side) - 30) &&
        p.played.pv[1] === d.played.reply,
    ) &&
    (d.played.line.mate === null || data.alternativeMate === null)
  ) {
    const take = board
      .moves({ verbose: true })
      .find((m) => m.lan === d.played.reply);
    if (
      take &&
      offerCost(move, take, parent) &&
      (d.played.line.mate !== null ||
        (d.played.line.pv.length >= 5 && !d.played.material.recovered))
    )
      return { label: 'brilliant', acceptance: d.played.line };
  }

  const stableLeader = passes.every(
    (p) =>
      p.best.pv[0] === played &&
      value(p.best, side) >= -50 &&
      value(p.runnerUp, side) < value(p.best, side),
  );
  if (d.played.line.mate !== null && data.alternativeMate !== null) return;
  const clearChoice =
    stableLeader && passes.every((p) => value(p.runnerUp, side) < 180);
  // Already winning alternatives require stronger tactical evidence:
  // multiple distinct ways of accepting the offer that lead to mate.
  const nearBestWin =
    data.backend === 'stockfish' &&
    depth >= 9 &&
    passes.every(
      (p) =>
        value(p.played, side) >= 300 &&
        winPercent(value(p.best, side)) - winPercent(value(p.played, side)) <=
          3,
    );
  const audit = data.defenses;
  if (!data.verification && audit && (clearChoice || nearBestWin)) {
    const mates: LineScore[] = [];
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
      if (!offerCost(move, reply, parent)) continue;
      if (line.mate !== null) mates.push(line);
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
    if (missing.size) return;
    if (nearBestWin && mates.length >= 2) {
      const shortest = mates.sort((a, b) => a.pv.length - b.pv.length)[0];
      return { label: 'brilliant', acceptance: shortest };
    }
    if (clearChoice && acceptance)
      return { label: 'brilliant', acceptance, decline };
  }
  if (
    !stableLeader ||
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
