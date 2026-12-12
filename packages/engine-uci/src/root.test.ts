import { expect, it } from 'vitest';
import { rankRoot } from './root';

function rank(scores: number[], played?: string) {
  return rankRoot(
    scores.map((_, i) => String(i)),
    (key) => key,
    (key, floor) => {
      // Fail hard at the bound. The truncated reply is never safe to publish.
      const score = scores[Number(key)];
      return score <= floor
        ? { score: -floor, pv: ['cut'] }
        : { score: -score, pv: ['reply' + key] };
    },
    played,
  );
}

it.each(['0', '1', '2'])(
  'preserves played rank %s independently of second place',
  (played) => {
    const result = rank([30, 20, 10], played)!;
    expect(result.pv).toEqual(['0', 'reply0']);
    expect(result.runnerUp).toEqual({ score: 20, pv: ['1', 'reply1'] });
    expect(result.comparison).toEqual({
      score: 30 - Number(played) * 10,
      pv: [played, 'reply' + played],
    });
  },
);

it('promotes the displaced best and keeps a later exact tie', () => {
  const result = rank([-50, -40, -20, -20, -60], '0')!;
  expect(result.score).toBe(-20);
  expect(result.pv[0]).toBe('2');
  expect(result.runnerUp).toEqual({ score: -20, pv: ['3', 'reply3'] });
});

it('does not invent an alternative on forced, terminal or unpaired roots', () => {
  expect(rank([1], '0')?.runnerUp).toBeUndefined();
  expect(rank([], '0')).toBeUndefined();
  expect(rank([1, 2])?.runnerUp).toBeUndefined();
  expect(rank([1, 2], '9')?.runnerUp).toBeUndefined();
});
