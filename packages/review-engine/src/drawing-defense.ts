import type { CandidateEvidence } from '@openchess/engine-uci/types';
import { compareRetry } from './retry-comparison';
import { matesImmediately } from './retry';
import fixtures from './drawing-defenses.json';

type Lesson = {
  preferred: readonly string[];
  draws: Record<string, string>;
  explanation: string;
  losses: Record<string, readonly string[]>;
};

const lessons = new Map<string, Lesson>(Object.entries(fixtures));

// Match the board, side to move and halfmove clock. Fullmove numbers do not
// affect the outcomes. See docs/game-review/parity/pilot.md for verification.
export function drawingDefense(fen: string, move: string) {
  const lesson = lessons.get(fen.split(' ').slice(0, 5).join(' '));
  if (!lesson) return null;
  if (Object.hasOwn(lesson.draws, move))
    return {
      draws: true,
      bestMove: move,
      explanation: lesson.draws[move],
    } as const;
  if (Object.hasOwn(lesson.losses, move))
    return {
      draws: false,
      bestMove: lesson.preferred[0],
      alternative: lesson.preferred,
      explanation: lesson.explanation,
      punishment: lesson.losses[move],
    } as const;
  return null;
}

export function gradeRetry(
  fen: string,
  move: string,
  recommendation: string,
  evidence?: CandidateEvidence,
): {
  accepted: boolean;
  uncertain?: true;
  verified: boolean;
  explanation: string;
  punishment?: readonly string[];
} {
  const defense = drawingDefense(fen, move);
  if (defense)
    return {
      accepted: defense.draws,
      verified: true,
      explanation: defense.explanation,
      punishment: defense.draws ? undefined : defense.punishment,
    };
  if (matesImmediately(fen, move))
    return {
      accepted: true,
      verified: true,
      explanation: 'Correct. That move delivers checkmate.',
    };
  const accepted = move === recommendation;
  if (!accepted && evidence) {
    const comparison = compareRetry(fen, move, recommendation, evidence);
    if (comparison) return comparison;
  }
  return {
    accepted,
    verified: false,
    uncertain: accepted ? undefined : true,
    explanation: accepted
      ? 'Correct. You found the recommended move.'
      : 'This move is legal. The review can’t tell whether it’s as strong as the suggested move.',
  };
}
