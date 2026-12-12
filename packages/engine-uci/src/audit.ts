import { Chess } from 'chess.js';
import type { SearchLine } from './root';
import type { createSearch } from './native';

// Independent full windows for every defense. Keep the strongest response
// per category and each piece capture (offers may involve different pieces).
export function auditReplies(
  kernel: ReturnType<typeof createSearch>,
  fen: string,
  history: string[],
  played: string,
  expired: () => boolean,
) {
  const board = new Chess(fen);
  board.move(played);
  const replies = board.moves({ verbose: true });
  if (!replies.some((m) => m.captured && m.captured !== 'p')) return;
  const groups = new Map<string, SearchLine>();
  kernel.prepare(board.fen(), [...history, fen]);
  try {
    for (const move of replies) {
      if (expired()) return;
      const branch = kernel.search(move.lan, 2, Infinity);
      if (!branch) return;
      // Child search starts one ply later. Restore the original mate distance.
      const score =
        branch.score -
        (Math.abs(branch.score) >= 99900 ? Math.sign(branch.score) : 0);
      const key =
        move.captured && move.captured !== 'p'
          ? move.lan
          : move.san.includes('+') || move.san.includes('#')
            ? 'check'
            : move.captured || move.promotion
              ? 'forcing'
              : 'quiet';
      if (score < (groups.get(key)?.score ?? Infinity))
        groups.set(key, { score, pv: [played, move.lan, ...branch.pv] });
    }
    return { count: replies.length, lines: [...groups.values()] };
  } finally {
    kernel.prepare(fen, history);
  }
}
