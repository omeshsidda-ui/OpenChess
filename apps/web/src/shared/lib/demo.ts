import type { PositionEval } from '@openchess/engine-uci';
import { parseGame, mainline } from '@openchess/core';

export const demoPgn = `[Event "Scholar’s Mate"]
[White "White"]
[Black "Black"]
[Result "1-0"]

1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6?? (3... g6 4. Qf3) 4. Qxf7# 1-0`;

export const demoTree = parseGame(demoPgn);

// Saved output of the bundled evaluator with a 650 ms search budget per position.
const demoResults: readonly PositionEval[] = [
  { cp: 0, mate: null, pv: ['b1c3', 'b8c6', 'g1f3', 'g8f6'], depth: 4 },
  { cp: 9, mate: null, pv: ['g8f6', 'b1c3', 'd7d5', 'f1d3'], depth: 4 },
  { cp: 0, mate: null, pv: ['b1c3', 'b8c6', 'g1e2', 'g8f6'], depth: 4 },
  { cp: -9, mate: null, pv: ['b8c6', 'b1c3', 'g8f6'], depth: 3 },
  { cp: 9, mate: null, pv: ['b1c3', 'g8f6', 'g1e2'], depth: 3 },
  { cp: -32, mate: null, pv: ['g7g6', 'h5g4', 'g8f6'], depth: 3 },
  { cp: null, mate: 1, pv: ['h5f7'], depth: 1 },
  { cp: null, mate: 0, pv: [], depth: 0 },
];

export function demoEvaluations(): Record<string, PositionEval> {
  return Object.fromEntries(
    mainline(demoTree).map((node, index) => [node.id, demoResults[index]]),
  );
}
