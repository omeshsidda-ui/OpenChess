import { describe, expect, it } from 'vitest';
import { mainline, parseGame, playMove } from '../src/index';

describe('game tree', () => {
  it('parses nested variations, comments and tags without disrupting the main line', () => {
    const tree = parseGame(
      '[Event "Study"]\n[Date "2024.01.02"]\n\n1. e4 {King pawn} e5 (1... c5 2. Nf3 (2. Nc3) d6) 2. Nf3 *',
    );
    const line = mainline(tree);
    expect(line.map((node) => node.san)).toEqual([null, 'e4', 'e5', 'Nf3']);
    expect(tree.tags.Date).toBe('2024.01.02');
    expect(line[1].comment).toBe('King pawn');
    const sicilian = tree.nodes[line[1].children[1]];
    expect(sicilian.san).toBe('c5');
    expect(sicilian.children.map((id) => tree.nodes[id].san)).toEqual([
      'Nf3',
      'Nc3',
    ]);
  });

  it('opens raw FEN and accepts a legal underpromotion', () => {
    const fen = '7k/P7/8/8/8/8/8/7K w - - 0 1';
    const tree = parseGame(fen);
    expect(mainline(tree).map((node) => node.fen)).toEqual([fen]);
    const played = playMove(tree, tree.rootId, 'a7a8n');
    expect(played.tree.nodes[played.nodeId].san).toBe('a8=N');
  });

  it('starts from FEN and supports promotion', () => {
    const tree = parseGame(
      '[SetUp "1"]\n[FEN "4k3/P7/8/8/8/8/8/4K3 w - - 0 1"]\n\n1. a8=Q+ *',
    );
    expect(mainline(tree)[1].uci).toBe('a7a8q');
    expect(mainline(tree)[0].fen).toContain('4k3/P7');
  });

  it('adds legal branches immutably, reuses existing moves, and rejects illegal ones', () => {
    const original = parseGame('1. e4 e5 *');
    const e4 = mainline(original)[1];
    const added = playMove(original, e4.id, 'c7c5');
    expect(original.nodes[e4.id].children).toHaveLength(1);
    expect(added.tree.nodes[added.nodeId].san).toBe('c5');
    expect(playMove(added.tree, e4.id, 'c7c5').nodeId).toBe(added.nodeId);
    expect(() => playMove(original, e4.id, 'e2e4')).toThrow();
    expect(() => playMove(original, 'missing', 'e2e4')).toThrow();
  });

  it('retains numeric WhiteElo and BlackElo as string tags plus Result, without inventing absent ratings', () => {
    const withRatings = parseGame(
      '[Event "Rated"]\n[White "Alice"]\n[Black "Bob"]\n[WhiteElo "1520"]\n[BlackElo "1480"]\n[Result "1-0"]\n\n1. e4 e5 1-0',
    );
    expect(withRatings.tags.WhiteElo).toBe('1520');
    expect(withRatings.tags.BlackElo).toBe('1480');
    expect(withRatings.tags.Result).toBe('1-0');

    const withoutRatings = parseGame(
      '[Event "Casual"]\n[Result "*"]\n\n1. d4 *',
    );
    expect(withoutRatings.tags.Result).toBe('*');
    expect(withoutRatings.tags.WhiteElo).toBeUndefined();
    expect(withoutRatings.tags.BlackElo).toBeUndefined();
  });
});
