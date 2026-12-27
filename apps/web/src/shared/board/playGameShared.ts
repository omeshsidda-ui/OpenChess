import { Chess, type Square } from 'chess.js';
import type { EvaluateOptions, PositionEval } from '@openchess/engine-uci';

export interface ChessEngineAdapter {
  evaluate(fen: string, options?: EvaluateOptions): Promise<PositionEval>;
  dispose(): void;
}

export const START_FEN = new Chess().fen();

export interface MoveLogEntry {
  id: string;
  ply: number;
  san: string;
  uci: string;
  fen: string;
  clocksAfter?: { w: number; b: number };
}

export interface ClockAnchor {
  snapshot: { w: number; b: number };
  turn: 'w' | 'b';
  startedAt: number;
}

export function formatClockMs(ms: number): string {
  const clamped = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function parseUciMove(uci: string): {
  from: Square;
  to: Square;
  promotion?: 'q' | 'r' | 'b' | 'n';
} {
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    promotion: (uci.slice(4) || undefined) as 'q' | 'r' | 'b' | 'n' | undefined,
  };
}

export function formatPgnDate(date: Date): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd}`;
}

export function remainingClockMs(
  anchor: ClockAnchor,
  side: 'w' | 'b' = anchor.turn,
  now = performance.now(),
): number {
  if (side !== anchor.turn) return anchor.snapshot[side];
  const elapsed = Math.max(0, now - anchor.startedAt);
  return Math.max(0, anchor.snapshot[side] - elapsed);
}

export function createClockTicker({
  onTick,
  onTimeout,
}: {
  onTick: (clocks: { w: number; b: number }) => void;
  onTimeout?: (flaggedSide: 'w' | 'b') => void;
}) {
  let intervalId: ReturnType<typeof setInterval> | null = null;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  function stop() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  }

  function start(anchor: ClockAnchor | null) {
    stop();
    if (!anchor) return;
    const remainingAtStart = remainingClockMs(anchor, anchor.turn);
    if (onTimeout && remainingAtStart <= 0) {
      onTimeout(anchor.turn);
      return;
    }
    intervalId = setInterval(() => {
      const remaining = remainingClockMs(anchor, anchor.turn);
      onTick({
        ...anchor.snapshot,
        [anchor.turn]: remaining,
      });
    }, 100);
    if (onTimeout) {
      timeoutId = setTimeout(() => {
        onTimeout(anchor.turn);
      }, remainingAtStart);
    }
  }

  return { start, stop };
}
