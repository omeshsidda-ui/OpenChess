import { Chess, type Color, type Square } from 'chess.js';
import type { CandidateEvidence, LineScore } from '@openchess/engine-uci';
import type { ReviewNode, ReviewReport } from './index';
import type { Phase } from './phases';
import { PIECE_VALUES, replayLine } from './coaching';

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
  for (const event of events) {
    const promotion = event.promotion
      ? PIECE_VALUES[event.promotion] - PIECE_VALUES.p
      : 0;
    delta += (event.side === side ? 1 : -1) * (event.capturedValue + promotion);
    trough = Math.min(trough, delta);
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
  const offers: number[] = [],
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
      offers.push(i - 1);
    else if (nodes[i - 1].san?.endsWith('+')) evasions.push(i - 1);
  }
  for (const root of [...offers, ...evasions].slice(0, 2)) roots.add(root);
  return roots;
}
