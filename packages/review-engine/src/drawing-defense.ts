import fixtures from './drawing-defenses.json';

type Lesson = {
  preferred: string;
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
    return { draws: true, bestMove: move, explanation: lesson.draws[move] } as const;
  if (Object.hasOwn(lesson.losses, move))
    return {
      draws: false,
      bestMove: lesson.preferred,
      explanation: lesson.explanation,
      punishment: lesson.losses[move],
    } as const;
  return null;
}

export function gradeRetry(fen: string, move: string, recommendation: string): {
  accepted: boolean;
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
  const accepted = move === recommendation;
  return {
    accepted,
    verified: false,
    explanation: accepted
      ? 'Correct. You found the recommended move.'
      : 'That move is legal. Try the recommended line or explore your move on the board.',
  };
}
