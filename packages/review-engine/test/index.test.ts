import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { reviewGame, type Evaluation, type ReviewNode } from '../src/index';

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
