import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { reviewGame, type Evaluation, type ReviewNode } from './index';

function game(ucis: string[], fen?: string): ReviewNode[] {
  const chess = new Chess(fen);
  const nodes: ReviewNode[] = [
    { id: '0', fen: chess.fen(), san: null, uci: null },
  ];
  ucis.forEach((uci, index) => {
    const move = chess.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4],
    });
    nodes.push({
      id: String(index + 1),
      fen: chess.fen(),
      san: move.san,
      uci,
    });
  });
  return nodes;
}

const ev = (
  cp: number | null,
  pv: string[] = [],
  mate: number | null = null,
): Evaluation => ({ cp, pv, mate, depth: 18 });

describe('factual loss coaching', () => {
  describe('positive evidence from legal PV replay', () => {
    it('identifies a hanging piece other than the moved piece and recommends the best move', () => {
      const nodes = game(['e2e4', 'e7e5', 'g1f3', 'a7a6']);
      const report = reviewGame(nodes, {
        '3': ev(20, ['b8c6', 'f1b5']),
        '4': ev(160, ['f3e5', 'd7d6']),
      });
      expect(report.moves['4'].coach).toBe(
        'The engine line captures the pawn on e5 with Nxe5. Consider Nc6 instead.',
      );
    });

    it('reports multi-ply check followed by a capture in the opponent PV', () => {
      // 1. a3?? allows 1... Qa5+ (open a5-e1 diagonal) 2. c3 Qxe5
      const checkNodes = game(
        ['a2a3'],
        '3qk3/8/8/4N3/8/8/PPP1PPPP/RNBQKB1R w KQ - 0 1',
      );
      const report = reviewGame(checkNodes, {
        '0': ev(300, ['e5f3']),
        '1': ev(0, ['d8a5', 'c2c3', 'a5e5']),
      });
      expect(report.moves['1'].coach).toBe(
        'The engine line plays Qa5+ with check, then captures the knight on e5 with Qxe5. Consider Nf3 instead.',
      );
    });

    it('skips an equal immediate trade and highlights the actual material won later in the PV', () => {
      // White plays 1. g3?? allowing 1... Bxc3+ 2. bxc3 Qxa1+
      const nodes = game(
        ['g2g3'],
        '4k3/8/8/q7/1b6/2N5/1P4PP/R3K3 w Q - 0 1',
      );
      const report = reviewGame(nodes, {
        '0': ev(50, ['a1b1']),
        '1': ev(-500, ['b4c3', 'b2c3', 'a5a1']),
      });
      expect(report.moves['1'].coach).toBe(
        'The engine line plays Bxc3+ with check, then captures the rook on a1 with Qxa1+. Consider Rb1 instead.',
      );
    });

    it('detects pawn promotion in the opponent PV', () => {
      const nodes = game(
        ['b1a1'],
        '8/8/8/8/8/5k2/6p1/1K6 w - - 0 1',
      );
      const report = reviewGame(nodes, {
        '0': ev(-50, ['b1c2']),
        '1': ev(-900, ['g2g1q']),
      });
      expect(report.moves['1'].coach).toBe(
        'The engine line promotes a pawn with g1=Q+. Consider Kc2 instead.',
      );
    });

    it('reports forced king replies and non-forced checks accurately', () => {
      // 1. e4 e5 2. f3 Nc6 3. g4 Qh4+ (Ke2 is the only legal reply)
      const forcedNodes = game(['e2e4', 'e7e5', 'f2f3', 'b8c6', 'g2g4']);
      const forcedReport = reviewGame(forcedNodes, {
        '4': ev(0, ['d2d4']),
        '5': ev(-400, ['d8h4', 'e1e2']),
      });
      expect(forcedReport.moves['5'].coach).toBe(
        'This allows Qh4+, forcing Ke2. Consider d4 instead.',
      );

      // General check with multiple legal defenses (e.g. g3 or Ke2)
      const checkNodes = game(
        ['e2e4'],
        '3qk3/8/8/8/8/8/PPPPP1PP/RNBQKBNR w KQ - 0 1',
      );
      const checkReport = reviewGame(checkNodes, {
        '0': ev(50, ['d2d4']),
        '1': ev(-150, ['d8h4', 'g2g3']),
      });
      expect(checkReport.moves['1'].coach).toBe(
        'This allows Qh4+ with check. Consider d4 instead.',
      );
    });

    it('identifies a precise threatened piece when the opponent PV attacks it without capturing yet', () => {
      // White moves queen to b3, allowing Nd4 threatening the queen on b3.
      const nodes = game(
        ['d1b3'],
        '4k3/8/2n5/8/8/8/PP1PPPPP/RNBQKBNR w KQ - 0 1',
      );
      const report = reviewGame(nodes, {
        '0': ev(50, ['g1f3']),
        '1': ev(-120, ['c6d4', 'b3d3']),
      });
      expect(report.moves['1'].coach).toBe(
        'This allows Nd4, threatening the queen on b3. Consider Nf3 instead.',
      );
    });

    it('explains missed tactical wins, checks, threats, forks, and castling in the best PV', () => {
      // Missed capture on ply 0 of best PV while reply is quiet
      const capNodes = game(
        ['a2a3'],
        '4k3/8/8/4n3/8/5N2/PPPPPPPP/RNBQKB1R w KQ - 0 1',
      );
      const capReport = reviewGame(capNodes, {
        '0': ev(320, ['f3e5', 'd7d6']),
        '1': ev(0, ['e5c6']),
      });
      expect(capReport.moves['1'].coach).toBe(
        'Consider Nxe5, which captures the knight on e5.',
      );

      // Missed fork by best move (Nxf7 forks Qd8 and Rh8, defended by Bc4)
      const forkNodes = game(
        ['a2a3'],
        '3qk2r/5p2/8/6N1/2B5/8/PPPPPPPP/RNBQK2R w KQ - 0 1',
      );
      const forkReport = reviewGame(forkNodes, {
        '0': ev(450, ['g5f7', 'd8e7']),
        '1': ev(0, ['e8g8']),
      });
      expect(forkReport.moves['1'].coach).toBe(
        'Consider Nxf7. The knight forks the queen on d8 and the rook on h8.',
      );

      // Missed check by best move
      const checkNodes = game(
        ['a2a3'],
        '4k3/8/8/8/8/8/PPPP1PPP/RNBQKB1R w KQ - 0 1',
      );
      const checkReport = reviewGame(checkNodes, {
        '0': ev(120, ['f1b5', 'c7c6']),
        '1': ev(0, ['g8f6']),
      });
      expect(checkReport.moves['1'].coach).toBe(
        'Consider Bb5+, which gives check.',
      );

      // Missed castling recommendation
      const castleNodes = game(
        ['h2h3'],
        '4k3/8/8/8/8/5N2/PPPPBPPP/RNBQK2R w KQ - 0 1',
      );
      const castleReport = reviewGame(castleNodes, {
        '0': ev(120, ['e1g1', 'e8d7']),
        '1': ev(0, ['e8d7']),
      });
      expect(castleReport.moves['1'].coach).toBe(
        'Consider castling with O-O.',
      );
    });

    it('reports check with a simultaneous attack on another piece and multi-target non-check threats', () => {
      // 1. a3?? allows 1... Qa5+ checking Ke1 (open a5-e1) and attacking undefended knight on f5.
      const checkForkNodes = game(
        ['a2a3'],
        '3qk3/8/8/5N2/8/8/PPP1PPPP/R1BQKB1R w KQ - 0 1',
      );
      const checkForkReport = reviewGame(checkForkNodes, {
        '0': ev(100, ['f5d6']),
        '1': ev(-250, ['d8a5', 'c2c3']),
      });
      expect(checkForkReport.moves['1'].coach).toBe(
        'This allows Qa5+, checking the king and attacking the knight on f5. Consider Nd6+ instead.',
      );

      // 1. a3?? allows 1... Nd4 attacking undefended queen on b3 and undefended bishop on e2.
      const doubleAttackNodes = game(
        ['a2a3'],
        '4k3/8/2n5/8/8/1Q6/PPPPBPPP/RNB2RK1 w - - 0 1',
      );
      const doubleAttackReport = reviewGame(doubleAttackNodes, {
        '0': ev(100, ['b3d3']),
        '1': ev(-350, ['c6d4', 'b3d3']),
      });
      expect(doubleAttackReport.moves['1'].coach).toBe(
        'This allows Nd4, attacking the queen on b3 and the bishop on e2. Consider Qd3 instead.',
      );
    });

    it('explains multi-ply captures and non-check threats in the best PV', () => {
      // Missed multi-ply capture (not a fork): 1. Bb5+ Nc6 2. Bxc6+ (Ke8 escapes to d8/e7/f8).
      const nodes = game(
        ['h2h3'],
        '1n2k3/5ppp/8/8/8/8/PPPP1PPP/RNBQKB1R w KQ - 0 1',
      );
      const report = reviewGame(nodes, {
        '0': ev(350, ['f1b5', 'b8c6', 'b5c6']),
        '1': ev(0, ['e8d7']),
      });
      expect(report.moves['1'].coach).toBe(
        'Consider Bb5+ with check, leading to Bxc6+ capturing the knight on c6.',
      );

      // Missed threat in best PV: Bg5 threatening Black's queen on d8
      const threatNodes = game(
        ['h2h3'],
        '3qk3/5p2/8/8/8/8/PPP1PPPP/RNBQKB1R w KQ - 0 1',
      );
      const threatReport = reviewGame(threatNodes, {
        '0': ev(120, ['c1g5', 'f7f6']),
        '1': ev(0, ['e8d7']),
      });
      expect(threatReport.moves['1'].coach).toBe(
        'Consider Bg5, threatening the queen on d8.',
      );
    });
    it('reports the actual captured pawn square on en passant captures', () => {
      const nodes = game(['e2e4', 'd7d5', 'e4e5', 'f7f5', 'a2a3']);
      const report = reviewGame(nodes, {
        '4': ev(120, ['e5f6', 'e7e6']),
        '5': ev(0, ['g8f6']),
      });
      expect(report.moves['5'].coach).toBe(
        'Consider exf6, which captures the pawn on f5.',
      );
    });
  });

  describe('negative tests preventing speculative or false claims', () => {
    it('does not claim a hanging piece when the opponent merely completes an equal trade', () => {
      const nodes = game(
        ['b5c6'],
        'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1',
      );
      const report = reviewGame(nodes, {
        '0': ev(120, ['b5a4']),
        '1': ev(-20, ['d7c6']),
      });
      expect(report.moves['1'].coach).toBe(
        'Consider Ba4, the engine’s preferred move.',
      );
      expect(report.moves['1'].coach).not.toContain('captures the bishop');
    });

    it('does not claim material gain from a truncated 1-ply PV capturing a defended equal/higher piece', () => {
      const nodes = game(
        ['a7a6'],
        'r1bqkb1r/pppp1ppp/2n2n2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 0 1',
      );
      const report = reviewGame(nodes, {
        '0': ev(0, ['f8c5']),
        '1': ev(150, ['f3e5']),
      });
      expect(report.moves['1'].coach).not.toContain('captures');
      expect(report.moves['1'].coach).toBe(
        'Consider Bc5, the engine’s preferred move.',
      );
    });

    it('does not claim a fork when the forking move loses material or only attacks defended lesser pieces', () => {
      // Case A: Nd5 attacks Qd8 and Rc7, but is immediately captured by e6xd5 (net loss).
      const unsafeFork = game(
        ['a2a3'],
        '3qk3/2r5/4p3/8/8/2N5/PPPPPPPP/RNBQKBNR w KQ - 0 1',
      );
      const unsafeReport = reviewGame(unsafeFork, {
        '0': ev(120, ['c3d5', 'e6d5']),
        '1': ev(0, ['e8f7']),
      });
      expect(unsafeReport.moves['1'].coach).not.toContain('forks');

      // Case B: Qd5 attacks Rb7 (defended by a6) and Nb5 (defended by a6).
      const defendedTargets = game(
        ['a2a3'],
        '4k3/1r6/p7/1n6/8/8/PPPPPPPP/RNBQKBNR w KQ - 0 1',
      );
      const defendedReport = reviewGame(defendedTargets, {
        '0': ev(150, ['d1d5', 'e8f8']),
        '1': ev(0, ['e8f8']),
      });
      expect(defendedReport.moves['1'].coach).not.toContain('forks');
      expect(defendedReport.moves['1'].coach).not.toContain('threatening');
    });

    it('does not invent tactical claims when PVs are empty or illegal', () => {
      const nodes = game(['e2e4']);
      const report = reviewGame(nodes, {
        '0': ev(120, ['d2d4']),
        '1': ev(-200, ['e7e3']),
      });
      expect(report.moves['1'].coach).toBe(
        'Consider d4, the engine’s preferred move.',
      );

      const noBestReport = reviewGame(nodes, {
        '0': ev(120, []),
        '1': ev(-200, []),
      });
      expect(noBestReport.moves['1'].coach).toBe(
        'This move worsens the position according to the engine.',
      );
    });

    it('does not claim material gain when an odd-length PV ends on a capture that can be recaptured at a loss', () => {
      // 3-ply opponent PV ending with Qxe4 while e4 is defended by Nc3.
      const nodes = game(
        ['a2a3'],
        '3qk3/8/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQ - 0 1',
      );
      const report = reviewGame(nodes, {
        '0': ev(100, ['g1f3']),
        '1': ev(-200, ['d8d4', 'b1c3', 'd4e4']),
      });
      expect(report.moves['1'].coach).not.toContain('captures the pawn');
    });

    it('keeps book and non-loss coaching untouched even when PVs contain captures', () => {
      const nodes = game(['e2e4', 'e7e5', 'f1c4']);
      const report = reviewGame(
        nodes,
        {
          '0': ev(300, ['d2d4']),
          '1': ev(-200, ['d8h4']),
          '2': ev(-200, ['d8h4']),
        },
        new Set(['1']),
      );
      expect(report.moves['1'].label).toBe('book');
      expect(report.moves['1'].coach).toBe(
        'This move follows the opening book.',
      );
    });
  });
});
