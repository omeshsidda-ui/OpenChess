import { positionalIdea } from './position';
import { intermediateCheck } from './combinations';
import { criticalLesson } from './critical';
import { gameRating } from './performance';
import { decisionGrade, missedConversion, winPercent } from './grading';
import { Chess, type Color } from 'chess.js';
import type { CandidateEvidence } from '@openchess/engine-uci/types';
import { decisionEvidence, specialGrade } from './decision';
import { gameAccuracy, phaseScores, decisionPhases } from './phases';
import { tacticalIdea } from './tactics';
import { buildLossCoaching, moveIdea, replayLine } from './coaching';
import { drawingDefense } from './drawing-defense';

export { refinementPlan, refinementRoots } from './decision';
export { retryHints } from './retry';
export { drawingDefense, gradeRetry } from './drawing-defense';

export type ReviewNode = {
  id: string;
  fen: string;
  san: string | null;
  uci: string | null;
};
/** Engine scores are always from White's point of view. PV entries are UCI moves. */
export type Evaluation = {
  cp: number | null;
  mate: number | null;
  pv: readonly string[];
  depth: number;
  comparison?: Omit<Evaluation, 'comparison' | 'candidates'>;
  candidates?: CandidateEvidence;
};
export type MoveLabel =
  | 'brilliant'
  | 'great'
  | 'book'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder'
  | 'unscored';
export type CoachingLine = {
  moves: readonly string[];
  source: 'engine' | 'checkmate' | 'tablebase';
};
export type CoachingLines = {
  played?: CoachingLine;
  alternative?: CoachingLine;
};
export type MoveReview = {
  forced?: boolean;
  evidence?: NonNullable<ReturnType<typeof decisionEvidence>>;
  label: MoveLabel;
  coach: string;
  bestMove: string | null;
  lines?: CoachingLines;
  /** Expected win percentage points lost, from the mover's perspective. */
  loss: number | null;
};
export type ReviewReport = {
  rating?: ReturnType<typeof gameRating>;
  phases: ReturnType<typeof phaseScores>;
  moves: Record<string, MoveReview>;
  turningPoints: string[];
  accuracy: { white: number | null; black: number | null };
};

// Convert white-centric engine scores to an approximate expected score (0–100).
function score(e: Evaluation | undefined, fen: string): number | null {
  if (!e) return null;
  if (e.mate !== null && Number.isFinite(e.mate)) {
    if (e.mate > 0) return 100;
    if (e.mate < 0) return 0;
    try {
      const board = new Chess(fen);
      return board.isCheckmate() ? (board.turn() === 'w' ? 0 : 100) : null;
    } catch {
      return null;
    }
  }
  if (e.cp !== null && Number.isFinite(e.cp)) return winPercent(e.cp);
  return null;
}
function play(chess: Chess, uci: string): boolean {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return false;
  try {
    return !!chess.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4],
    });
  } catch {
    return false;
  }
}
function legalPV(
  fen: string,
  pv: readonly string[],
): { board: Chess; moves: string[] } | null {
  try {
    const board = new Chess(fen);
    const moves: string[] = [];
    for (const move of pv) {
      if (board.isGameOver() || !play(board, move)) break;
      moves.push(move);
    }
    return { board, moves };
  } catch {
    return null;
  }
}
function verifiedMateAgainst(current: Evaluation, fen: string, mover: Color) {
  const { mate, pv } = current;
  if (
    !mate ||
    mate * (mover === 'w' ? 1 : -1) >= 0 ||
    current.cp !== null ||
    pv.length !== 2 * Math.abs(mate) - 1
  )
    return false;
  const reply = legalPV(fen, pv);
  return (
    reply?.moves.length === pv.length &&
    reply.board.isCheckmate() &&
    reply.board.turn() === mover
  );
}

function sanFor(fen: string, uci: string): string {
  try {
    return new Chess(fen).move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4],
    }).san;
  } catch {
    return uci;
  }
}
// Core generates SAN from legal moves. Confirm the final board independently.
export function decisionBeforeMate(nodes: readonly ReviewNode[]) {
  const last = nodes.at(-1);
  if (nodes.length < 3 || !last?.san?.endsWith('#')) return undefined;
  return new Chess(last.fen).isCheckmate() ? nodes.at(-2)?.id : undefined;
}

// The web sweep recomputes the report as each result arrives. Cache
// move counts by immutable node without retaining finished games.
const forcedNodes = new WeakMap<ReviewNode, boolean>();
function soleReply(node: ReviewNode) {
  let forced = forcedNodes.get(node);
  if (forced === undefined) {
    forced = new Chess(node.fen).moves().length === 1;
    forcedNodes.set(node, forced);
  }
  return forced;
}

/** Review a chronological game, beginning with its starting position. */
export function reviewGame(
  nodes: readonly ReviewNode[],
  evaluations: Readonly<Record<string, Evaluation | undefined>>,
  bookIds?: ReadonlySet<string>,
  tags?: Readonly<Record<string, string>>,
): ReviewReport {
  const moves: Record<string, MoveReview> = Object.create(null);
  const losses: Record<Color, number[]> = { w: [], b: [] };
  const turning: { id: string; loss: number; index: number }[] = [];
  const mateDecision = decisionBeforeMate(nodes);
  const phases = decisionPhases(nodes);
  const scores = nodes.map((node) => score(evaluations[node.id], node.fen));
  for (let i = 1; i < nodes.length; i++) {
    const before = nodes[i - 1],
      after = nodes[i];
    const mover: Color = before.fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const prior = evaluations[before.id],
      current = evaluations[after.id];
    // A local played branch is comparable only at the same completed
    // depth. Keep terminal results and imported scores authoritative.
    const candidate = prior?.comparison;
    const paired =
      candidate &&
      candidate.depth >= 3 &&
      candidate.depth === prior?.depth &&
      candidate.pv[0] === after.uci &&
      current &&
      current.depth > 0 &&
      // A deeper search from the resulting position can uncover a
      // different defense or tactic beyond the comparison horizon.
      current.depth < candidate.depth + 2 &&
      !(
        current.candidates?.previous &&
        current.depth >= candidate.depth - 1 &&
        current.pv[0] === current.candidates.best.pv[0] &&
        current.pv[0] === current.candidates.previous.best.pv[0] &&
        current.pv[0] !== candidate.pv[1]
      ) &&
      current.mate === null &&
      candidate.mate === null &&
      candidate.cp !== null &&
      Number.isFinite(candidate.cp);
    const beforeScore = scores[i - 1],
      afterScore =
        after.id === mateDecision
          ? mover === 'w'
            ? 0
            : 100
          : score(paired ? candidate : current, after.fen);
    const defense = after.uci && drawingDefense(before.fen, after.uci);
    const legal = legalPV(before.fen, prior?.pv ?? []);
    // A deeper child can disprove a shallow top choice. Never recommend
    // that same move as a fix when the verified reply ends in mate.
    const refuted =
      prior?.mate === null &&
      beforeScore !== null &&
      (mover === 'w' ? beforeScore : 100 - beforeScore) > winPercent(-180) &&
      after.uci === legal?.moves[0] &&
      current &&
      current.depth > prior.depth &&
      verifiedMateAgainst(current, after.fen, mover);
    const bestMove =
      (defense && defense.bestMove) ||
      (refuted ? null : legal?.moves[0]) ||
      null;
    const evidence =
      tags &&
      prior?.candidates &&
      decisionEvidence(
        nodes,
        i,
        prior.candidates,
        phases.get(after.id)!,
        !!bookIds?.has(after.id),
        tags,
      );
    // A provider or deeper sweep may share a first move with a local
    // ranking while assigning it a different score. Keep those sources apart.
    const previousMove = moves[before.id];
    const opponentLoss =
      previousMove?.label === 'book' ? null : previousMove?.loss;
    const childScore = scores[i];
    const disagrees =
      current &&
      childScore !== null &&
      evidence &&
      (current.mate !== null || current.depth >= evidence.best.line.depth) &&
      (mover === 'w' ? childScore : 100 - childScore) < 35;
    const earlier = scores[i - 2] ?? null;
    const moverScore = (white: number | null) =>
      white == null || mover === 'w' ? white : 100 - white;
    const judgment =
      evidence &&
      prior?.candidates &&
      !disagrees &&
      !defense &&
      after.id !== mateDecision &&
      bestMove === evidence.best.line.pv[0] &&
      prior.depth === evidence.best.line.depth &&
      prior.cp === evidence.best.line.cp &&
      prior.mate === evidence.best.line.mate
        ? specialGrade(
            evidence,
            prior.candidates,
            opponentLoss,
            moverScore(earlier),
          )
        : undefined;
    const special = judgment?.label;
    const equalChoice = special === 'best';
    const forced =
      beforeScore !== null &&
      afterScore !== null &&
      !defense &&
      soleReply(before);
    const isBest =
      forced || (!!bestMove && (after.uci === bestMove || equalChoice));
    const loss = defense
      ? defense.draws
        ? 0
        : 50
      : beforeScore === null || afterScore === null
        ? null
        : isBest
          ? 0
          : Math.max(
              0,
              Math.round(
                (beforeScore - afterScore) * (mover === 'w' ? 1 : -1) * 100,
              ) / 100,
            );
    const teachable = loss !== null && loss >= 5 && !isBest;
    const replyMoves = teachable
      ? paired
        ? candidate.pv.slice(1)
        : (current?.pv ?? [])
      : [];
    const reply = teachable ? legalPV(after.fen, replyMoves) : null;
    const remaining = moverScore(afterScore);
    const missedMate =
      teachable &&
      loss >= 7 &&
      remaining !== null &&
      remaining < winPercent(180) &&
      remaining > winPercent(-180) &&
      prior?.pv.length === 1 &&
      legal?.moves.length === 1 &&
      legal.board.isCheckmate() &&
      !reply?.board.isCheckmate() &&
      current?.mate == null;
    // A sweep can also verify a missed chance when a MultiPV ranking
    // was unavailable or its runner-up changed. Require complete legal
    // continuations and agreement with the independent child search.
    const available = moverScore(beforeScore);
    const actual = moverScore(childScore);
    const missedWin =
      teachable &&
      loss >= 10 &&
      !defense &&
      !disagrees &&
      prior &&
      current &&
      prior.depth >= 9 &&
      current.depth >= 9 &&
      legal &&
      legal.moves.length >= 2 &&
      legal.moves.length === prior.pv.length &&
      reply &&
      reply.moves.length >= 2 &&
      reply.moves.length === replyMoves.length &&
      available !== null &&
      actual !== null &&
      remaining !== null &&
      [actual, remaining].every((result) =>
        missedConversion(available, result, opponentLoss, moverScore(earlier)),
      );
    const label = ((): MoveLabel => {
      if (bookIds?.has(after.id) && after.id !== mateDecision) return 'book';
      if (loss === null) return 'unscored';
      if (
        teachable &&
        loss >= 10 &&
        current &&
        verifiedMateAgainst(current, after.fen, mover)
      )
        return 'blunder';
      // A verified defensive sacrifice can be slightly below the top
      // choice. Keep its measured loss for accuracy and the graph.
      if (judgment?.label === 'brilliant' && judgment.defensive && loss < 10)
        return judgment.label;
      if (special && special !== 'miss' && loss < 5) return special;
      if (
        missedMate ||
        missedWin ||
        (special === 'miss' &&
          loss >= 7 &&
          remaining !== null &&
          remaining > winPercent(-180) &&
          remaining < winPercent(180))
      )
        return 'miss';
      return decisionGrade(loss, isBest, remaining);
    })();
    if (loss !== null && label !== 'book' && !forced) {
      losses[mover].push(loss);
      if (label === 'brilliant' || label === 'great')
        turning.push({ id: after.id, loss: 0, index: i });
      if (loss >= 7) turning.push({ id: after.id, loss, index: i });
    }
    const lesson = (() => {
      if (forced || defense || after.id === mateDecision) return;
      if (evidence && judgment && (label === 'great' || label === 'brilliant'))
        return criticalLesson(evidence, judgment, nodes[i + 1]?.fen, current);
      // Only use a continuation rooted at the played move, never the
      // recommendation's reply grafted onto a different position.
      if (!tags || !after.uci || !['best', 'good', 'excellent'].includes(label))
        return;
      const top = after.uci === bestMove;
      if (top && legal?.moves.length !== prior?.pv.length) return;
      const pv = top
        ? legal!.moves
        : paired
          ? candidate.pv
          : [after.uci, ...(current?.pv ?? [])];
      const replay = replayLine(before.fen, pv, mover);
      if (
        replay?.firstBoard.fen() !== after.fen ||
        replay.events.length !== pv.length
      )
        return;
      const tactic =
        intermediateCheck(replay, nodes[i - 2]?.fen, before.uci) ??
        tacticalIdea(replay);
      const coach = tactic ?? moveIdea(replay, phases.get(after.id)!, before);
      if (!coach) return;
      const line: CoachingLine | undefined =
        top &&
        legal &&
        legal.moves.length > 1 &&
        (tactic ||
          replay.finalBoard.isCheckmate() ||
          positionalIdea(replay, phases.get(after.id)!))
          ? {
              moves: legal.moves,
              source: legal.board.isCheckmate() ? 'checkmate' : 'engine',
            }
          : undefined;
      return { coach, line };
    })();
    const coach =
      lesson?.coach ??
      (() => {
        if (forced && label !== 'book')
          return `${after.san} is the only legal move.`;
        if (defense) return defense.explanation;
        if (after.id === mateDecision)
          return isBest
            ? `${nodes[i + 1].san} delivers checkmate even after ${after.san}.`
            : `This allows checkmate in one, and the game continued with ${nodes[i + 1].san}.`;
        switch (label) {
          case 'brilliant':
            return 'You offered material and the engine found compensation even if your opponent accepts.';
          case 'great':
            return 'You found a critical move. The next best option gives up much of your position.';
          case 'book':
            return 'This move follows the opening book.';
          case 'unscored':
            return 'There is not enough evaluation data to assess this move.';
          case 'best':
            return equalChoice
              ? 'This move scored as well as the engine’s first choice in two searches.'
              : 'This matches the engine’s first choice.';
          case 'excellent':
          case 'good':
            return 'This move keeps the position close to the engine’s evaluation.';
          default:
            return buildLossCoaching({
              missedAfter:
                label === 'miss' ? (before.san ?? undefined) : undefined,
              phase: tags ? phases.get(after.id) : undefined,
              beforeFen: before.fen,
              afterFen: after.fen,
              mover,
              lineMoves:
                !refuted && legal && legal.moves.length === prior?.pv.length
                  ? legal.moves
                  : [],
              replyMoves:
                reply?.moves.length === replyMoves.length ? reply.moves : [],
              bestSan: bestMove ? sanFor(before.fen, bestMove) : null,
            });
        }
      })();
    const lines: CoachingLines = lesson?.line ? { played: lesson.line } : {};
    if (teachable && label !== 'book' && after.uci) {
      if (defense && !defense.draws) {
        lines.played = {
          moves: [after.uci, ...defense.punishment],
          source: 'tablebase',
        };
        lines.alternative = { moves: defense.alternative, source: 'tablebase' };
      } else {
        const playedMate = after.id === mateDecision && nodes[i + 1].uci;
        if (playedMate) {
          lines.played = {
            moves: [after.uci, playedMate],
            source: 'checkmate',
          };
        } else if (reply?.moves.length) {
          lines.played = {
            moves: [after.uci, ...reply.moves],
            source: reply.board.isCheckmate() ? 'checkmate' : 'engine',
          };
        }
        if (
          !refuted &&
          legal?.moves.length &&
          (legal.moves.length > 1 || legal.board.isGameOver())
        ) {
          lines.alternative = {
            moves: legal.moves,
            source: legal.board.isCheckmate() ? 'checkmate' : 'engine',
          };
        }
      }
    }
    moves[after.id] = {
      ...(evidence ? { evidence } : {}),
      ...(forced && { forced }),
      label,
      coach,
      bestMove,
      loss,
      ...(lines.played || lines.alternative ? { lines } : {}),
    };
  }
  return {
    moves,
    phases: phaseScores(nodes, moves, phases),
    turningPoints: turning
      .sort((a, b) => b.loss - a.loss || a.index - b.index)
      .map((x) => x.id),
    accuracy: gameAccuracy(nodes, moves, scores),
    rating:
      tags && !Object.values(moves).some((m) => m.label === 'unscored')
        ? gameRating(tags, losses)
        : undefined,
  };
}
export { narrate, gameRecap, type Audience } from './narration';
export { bestPreview } from './preview';
export { teachingMarks, type TeachingMark } from './marks';
export { reviewedSkills, type Skill, type SkillMoment } from './skills';
