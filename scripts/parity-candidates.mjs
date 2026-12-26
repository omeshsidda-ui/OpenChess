// Compare equal-budget local candidate searches against the verified WDL labels.
import { createRequire } from 'node:module';
import lessons from '../packages/review-engine/src/drawing-defenses.json' with { type: 'json' };

const workerUrl = new URL(
  '../packages/engine-uci/src/worker.ts',
  import.meta.url,
);
const { Chess } = createRequire(workerUrl)('chess.js');
const depth = 18;
const budgetMs = 280;
let response;
globalThis.self = {
  postMessage: (message) => {
    response = message;
  },
};
await import(workerUrl);

function evaluate(fen) {
  self.onmessage({ data: { fen, depth, budgetMs } });
  if (!response?.result) throw new Error(response?.error ?? 'No engine result');
  return response.result;
}

let falseRejections = 0;
let falseAccepts = 0;
let draws = 0;
let losses = 0;
for (const [position, lesson] of Object.entries(lessons)) {
  const fen = `${position} 1`;
  const candidates = new Chess(fen).moves({ verbose: true }).map((move) => {
    const result = evaluate(move.after);
    // Fixed FENs are Black to move. Convert the White-centric score using
    // the reviewer's expected-score curve, then invert for Black.
    const expected =
      result.mate === null
        ? 100 / (1 + Math.exp(0.00368208 * result.cp))
        : result.mate < 0
          ? 100
          : 0;
    return { move, result, expected };
  });
  const best = Math.max(...candidates.map(({ expected }) => expected));
  console.log(fen);
  for (const { move, result, expected } of candidates) {
    const exactDraw = Object.hasOwn(lesson.draws, move.lan);
    // Experimental cutoff uses the reviewer's 7 pp turning-point threshold.
    // This rule is only measured here and does not drive retry verdicts.
    const accepted = best - expected < 7;
    if (exactDraw) {
      draws++;
      if (!accepted) falseRejections++;
    } else {
      losses++;
      if (accepted) falseAccepts++;
    }
    const score =
      result.mate === null ? `${result.cp} cp` : `mate ${result.mate}`;
    console.log(
      `  ${move.san} | ${exactDraw ? 'draw' : 'loss'} | ${score}, depth ${result.depth} | ` +
        `${accepted ? 'accept' : 'reject'} | ${result.pv.join(' ')}`,
    );
  }
}
console.log(
  `False rejections: ${falseRejections}/${draws}. False accepts: ${falseAccepts}/${losses}.`,
);
