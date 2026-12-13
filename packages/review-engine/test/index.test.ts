import { retryHints } from '../src/retry';
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import lessons from '../src/drawing-defenses.json';
import {
  drawingDefense,
  gradeRetry,
  reviewGame,
  type Evaluation,
  type ReviewNode,
} from '../src/index';

function game(ucis: string[], fen?: string): ReviewNode[] {
  const chess = new Chess(fen);
  const nodes: ReviewNode[] = [
    { id: '0', fen: chess.fen(), san: null, uci: null },
  ];
  ucis.forEach((uci, i) => {
    const move = chess.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4],
    });
    nodes.push({ id: String(i + 1), fen: chess.fen(), san: move.san, uci });
  });
  return nodes;
}
const ev = (
  cp: number | null,
  pv: string[] = [],
  mate: number | null = null,
): Evaluation => ({ cp, pv, mate, depth: 18 });

describe('reviewGame', () => {
  it('scores loss from each mover’s perspective and preserves UCI best moves', () => {
    const nodes = game(['e2e4', 'e7e5', 'g1f3']);
    const result = reviewGame(nodes, {
      '0': ev(30, ['e2e4']),
      '1': ev(20, ['c7c5']),
      '2': ev(170, ['g1f3']),
      '3': ev(160),
    });
    expect(result.moves['1']).toMatchObject({
      label: 'best',
      bestMove: 'e2e4',
      loss: 0,
    });
    expect(result.moves['2']).toMatchObject({
      label: 'mistake',
      bestMove: 'c7c5',
      loss: 13.32,
    });
    expect(result.turningPoints).toEqual(['2']);
    expect(result.accuracy.white).toBeGreaterThan(result.accuracy.black!);
  });
  it('handles missing scores, book moves, and illegal PVs safely', () => {
    const nodes = game(['e2e4', 'e7e5']);
    const result = reviewGame(nodes, { '0': ev(0, ['e2e5']) }, new Set(['1']));
    expect(result.moves['1']).toMatchObject({
      label: 'book',
      loss: null,
      bestMove: null,
    });
    expect(result.moves['2'].label).toBe('unscored');
    expect(result.accuracy).toEqual({ white: null, black: null });
  });
  it('only claims mate when a replayed legal PV reaches mate', () => {
    const nodes = game(['f7e6'], '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1');
    const result = reviewGame(nodes, {
      '0': ev(null, ['f7g7'], 1),
      '1': ev(0),
    });
    expect(result.moves['1'].coach).toContain('checkmate');
    const incomplete = reviewGame(nodes, {
      '0': ev(null, ['f7e6'], 1),
      '1': ev(0),
    });
    expect(incomplete.moves['1'].coach).not.toContain('checkmate');
  });
  it('explains a demonstrated mate threat and recognizes terminal mate zero', () => {
    const nodes = game([
      'e2e4',
      'e7e5',
      'f1c4',
      'b8c6',
      'd1h5',
      'g8f6',
      'h5f7',
    ]);
    const result = reviewGame(nodes, {
      '5': ev(0, ['g7g6', 'h5f3']),
      '6': ev(null, ['h5f7'], 1),
      '7': ev(null, [], 0),
    });
    expect(result.moves['6']).toMatchObject({ label: 'blunder', loss: 50 });
    expect(result.moves['6'].coach).toContain('allows checkmate');
    expect(result.moves['6'].lines).toEqual({
      played: { source: 'checkmate', moves: ['g8f6', 'h5f7'] },
      alternative: { source: 'engine', moves: ['g7g6', 'h5f3'] },
    });
    expect(result.moves['7'].loss).toBe(0);
  });
  it('excludes book moves from accuracy and turning points', () => {
    const nodes = game(['e2e4']);
    const result = reviewGame(
      nodes,
      { '0': ev(500, ['d2d4']), '1': ev(-500) },
      new Set(['1']),
    );
    expect(result.moves['1'].label).toBe('book');
    expect(result.turningPoints).toEqual([]);
    expect(result.accuracy.white).toBeNull();
  });
  it('only describes a hanging capture if the actual PV demonstrates it', () => {
    const nodes = game(['d1h5'], '4k3/8/8/7r/8/8/8/3QK3 w - - 0 1');
    const before = ev(0, ['d1d2']);
    const captured = reviewGame(nodes, {
      '0': before,
      '1': ev(-500, ['h5h5']),
    });
    expect(captured.moves['1'].coach).not.toContain('captures the queen');
    // The rook can capture the queen after it moves to h5 from h4.
    const nodes2 = game(['d1h5'], '4k3/8/8/8/7r/8/8/3QK3 w - - 0 1');
    const demonstrated = reviewGame(nodes2, {
      '0': before,
      '1': ev(-500, ['h4h5']),
    });
    expect(demonstrated.moves['1'].coach).toContain('captures the queen');
  });
  it('returns empty results for no moves', () => {
    expect(reviewGame([], {}).turningPoints).toEqual([]);
    expect(reviewGame([], {}).accuracy).toEqual({ white: null, black: null });
  });
});

it('surfaces the losing book move only when the played reply really mates', () => {
  const nodes = game(['f2f3', 'e7e5', 'g2g4', 'd8h4']);
  const book = new Set(nodes.map((n) => n.id));
  const report = reviewGame(nodes, { '2': ev(0, ['e2e4']) }, book);
  expect(report.turningPoints).toEqual(['3']);
  expect(report.moves['3'].coach).toContain('Qh4#');
  expect(report.accuracy.black).toBeNull();
  const control = game(['e2e4', 'e7e5', 'f2f3', 'b8c6', 'g2g4', 'd8h4']);
  expect(new Chess(control.at(-1)!.fen).moves()).toEqual(['Ke2']);
  const quiet = reviewGame(control, {}, new Set(control.map((n) => n.id)));
  expect(quiet.turningPoints).toEqual([]);
  expect(quiet.moves['5'].label).toBe('book');
});

it.each(Object.entries(lessons))(
  'grades every legal defense at %s',
  (position, lesson) => {
    const fen = `${position} 1`;
    const moves = new Chess(fen)
      .moves({ verbose: true })
      .map((move) => move.lan);
    expect(moves.sort()).toEqual(
      [...Object.keys(lesson.draws), ...Object.keys(lesson.losses)].sort(),
    );
    expect(Object.keys(lesson.draws)).toHaveLength(2);

    for (const move of moves) {
      const draws = Object.hasOwn(lesson.draws, move);
      const verdict = gradeRetry(fen, move, lesson.preferred[0]);
      expect(verdict).toMatchObject({ accepted: draws, verified: true });
      const report = reviewGame(game([move], fen), {});
      expect(report.moves['1']).toMatchObject({
        label: draws ? 'best' : 'blunder',
        bestMove: draws ? move : lesson.preferred[0],
        loss: draws ? 0 : 50,
        coach: verdict.explanation,
      });
      expect(report.turningPoints).toEqual(draws ? [] : ['1']);
      if (draws) {
        expect(verdict.punishment).toBeUndefined();
      } else {
        expect(verdict.punishment?.length).toBeGreaterThan(0);
        const replay = game([move, ...verdict.punishment!], fen);
        expect(replay.at(-1)?.san).toContain('=Q');
      }
    }

    expect(drawingDefense(fen, 'a1a8')).toBeNull();
    const firstDraw = Object.keys(lesson.draws)[0];
    expect(drawingDefense(`${position} 10`, firstDraw)?.draws).toBe(true);
    expect(drawingDefense(fen.replace(' 0 1', ' 1 1'), firstDraw)).toBeNull();
  },
);

it('keeps the recommended-move verdict for positions without verified outcomes', () => {
  const fen = new Chess().fen();
  expect(gradeRetry(fen, 'e2e4', 'e2e4')).toMatchObject({
    accepted: true,
    verified: false,
  });
  expect(gradeRetry(fen, 'd2d4', 'e2e4')).toMatchObject({
    accepted: false,
    verified: false,
    uncertain: true,
  });
});

it('shows a missed mate and the opponent’s predicted reply from the same position', () => {
  const nodes = game(['f2f3', 'e7e5', 'g2g4', 'b8c6', 'f1g2']);
  const report = reviewGame(nodes, {
    '3': ev(null, ['d8h4'], -1),
    '4': ev(-160, ['b1c3', 'g8f6']),
  });
  expect(report.moves['4']).toMatchObject({
    label: 'miss',
    lines: {
      played: { source: 'engine', moves: ['b8c6', 'b1c3', 'g8f6'] },
      alternative: { source: 'checkmate', moves: ['d8h4'] },
    },
  });
  expect(report.turningPoints).toContain('4');
  expect(nodes[5].uci).not.toBe(report.moves['4'].lines?.played?.moves[1]);
});

it('does not offer a better line with an illegal reply or a consequence with no legal reply', () => {
  const nodes = game(['e2e4']);
  const report = reviewGame(nodes, {
    '0': ev(100, ['d2d4', 'e7e4']),
    '1': ev(-200, ['e7e3']),
  });
  expect(report.moves['1'].lines).toBeUndefined();
});

it('shows the checkmate available after a mistake even when the opponent played another move', () => {
  const nodes = game(['f2f3', 'e7e5', 'g2g4', 'b8c6']);
  const report = reviewGame(nodes, {
    '2': ev(0, ['e2e4', 'g8f6']),
    '3': ev(null, ['d8h4'], -1),
  });
  expect(report.turningPoints).toContain('3');
  expect(report.moves['3'].lines?.played).toEqual({
    source: 'checkmate',
    moves: ['g2g4', 'd8h4'],
  });
});

it('accepts an independently verified second mate and gives progressive hints', () => {
  const fen = '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1';
  expect(gradeRetry(fen, 'f7g7', 'f7f8')).toMatchObject({
    accepted: true,
    verified: true,
  });
  expect(gradeRetry(fen, 'f7e6', 'f7f8').accepted).toBe(false);
  expect(retryHints(fen, 'f7g7')).toEqual([
    'Look for a checkmate in one.',
    'Try moving the queen on f7.',
  ]);
  expect(retryHints(fen, 'a2a3')).toEqual([]);
});

it('requires matching played branch and depth before comparing candidate scores', () => {
  const nodes = game(['e2e4']);
  const prior = ev(10, ['d2d4']);
  const current = ev(-300, ['e7e5']);
  const label = (move: string, depth: number) =>
    reviewGame(nodes, {
      0: { ...prior, comparison: { ...ev(8, [move, 'e7e5']), depth } },
      1: current,
    }).moves['1'].label;
  expect(label('e2e4', 18)).toBe('excellent');
  expect(label('e2e4', 17)).toBe('blunder');
  expect(label('c2c4', 18)).toBe('blunder');
});

it('uses FEN move numbers and remaining material for phase accuracy and excludes book moves', () => {
  const nodes = game(
    ['e2e4', 'e7e5', 'g1f3'],
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 10',
  );
  const scores = { 0: ev(0), 1: ev(0), 2: ev(0), 3: ev(0) };
  const report = reviewGame(nodes, scores, new Set(['1']));
  expect(report.phases).toEqual([
    {
      phase: 'Opening',
      white: { count: 0, accuracy: null },
      black: { count: 1, accuracy: 100 },
    },
    {
      phase: 'Middlegame',
      white: { count: 1, accuracy: 100 },
      black: { count: 0, accuracy: null },
    },
  ]);
  const end = game(['a2a3'], '4k3/8/8/8/8/8/P7/4K3 w - - 0 1');
  expect(reviewGame(end, scores).phases[0].phase).toBe('Endgame');
});

it('withdraws a shallow top move if a deeper reply proves mate, never on an incomplete line', () => {
  const nodes = game(['f2f3', 'e7e5', 'g2g4']);
  const root = { ...ev(0, ['g2g4']), depth: 6 };
  const grade = (pv: string[]) =>
    reviewGame(nodes, {
      2: root,
      3: ev(null, pv, -1),
    }).moves['3'];
  expect(grade(['d8h4'])).toMatchObject({
    label: 'blunder',
    loss: 50,
    bestMove: null,
  });
  expect(grade(['d8h4']).lines?.alternative).toBeUndefined();
  expect(grade(['d8h4', 'a2a3']).label).toBe('best');
  expect(grade(['b8c6']).label).toBe('best');
});

it('distinguishes missing mate from keeping a clear win or throwing the game away', () => {
  const nodes = game(['f2f3', 'e7e5', 'g2g4', 'b8c6']);
  const result = (cp: number) =>
    reviewGame(nodes, {
      3: ev(null, ['d8h4'], -1),
      4: ev(cp, ['b1c3']),
    }).moves['4'];
  expect(result(-250).label).toBe('mistake');
  expect(result(0).label).toBe('miss');
  expect(result(260).label).toBe('blunder');
});

it('does not invent a recapture after a pawn push or narrate an invalid PV suffix', () => {
  const nodes = game(['e2e4', 'd7d5', 'e4d5', 'd8d5']);
  const report = reviewGame(
    nodes,
    {
      2: ev(0, ['e4d5', 'd8d5']),
      3: ev(0, ['d8d5']),
      4: ev(0),
    },
    undefined,
    {},
  );
  expect(report.moves['3'].coach).not.toContain('recapture');
  expect(report.moves['4'].coach).toContain('recapture');
  const invalid = reviewGame(nodes, {
    1: ev(-100, ['d7d6']),
    2: ev(300, ['e4d5', 'a1a1']),
  });
  expect(invalid.moves['2'].coach).not.toContain('captures');
});
