import { Chess } from 'chess.js';
import { expect, it, vi } from 'vitest';
import { createSearch } from './native';
import { auditReplies } from './audit';

const fen =
  'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5';
it('searches every defense before grouping lines and discards an interrupted audit', () => {
  const position = new Chess(fen);
  position.move('f3e5');
  const replies = position.moves({ verbose: true });
  const kernel = createSearch(() => false);
  const spy = vi.spyOn(kernel, 'search');
  const audit = auditReplies(kernel, fen, [], 'f3e5', () => false)!;
  expect(spy.mock.calls).toEqual(replies.map((r) => [r.lan, 2, Infinity]));
  expect(audit.lines.length).toBeLessThan(replies.length);
  expect(audit.lines.some((l) => l.pv[1] === 'g4d1')).toBe(true);
  const worst = Math.min(...spy.mock.results.map((r) => r.value.score));
  expect(Math.min(...audit.lines.map((l) => l.score))).toBe(worst);
  spy.mockClear();
  expect(
    auditReplies(
      kernel,
      fen,
      [],
      'f3e5',
      () => spy.mock.calls.length === replies.length - 1,
    ),
  ).toBeUndefined();
  expect(kernel.perft(1)).toBe(new Chess(fen).moves().length);
});
