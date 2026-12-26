import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { CandidateEvidence, LineScore } from '@openchess/engine-uci/types';
import { reviewGame, type ReviewNode } from '../src';
import { decisionEvidence, defenseGroup, specialGrade } from '../src/decision';

function buildNodes(fen: string, ucis: readonly string[]): ReviewNode[] {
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
    nodes.push({ id: String(index + 1), fen: chess.fen(), san: move.san, uci });
  });
  return nodes;
}

function line(
  pv: string[],
  cp: number | null,
  depth: number,
  mate: number | null = null,
): LineScore {
  return { cp, mate, pv, depth };
}

function makeEvidence(
  parentFen: string,
  best: LineScore,
  played: LineScore,
  runnerUp?: LineScore,
  previous?: CandidateEvidence['previous'],
  defenses?: CandidateEvidence['defenses'],
): CandidateEvidence {
  return {
    source: 'openchess-local',
    parentFen,
    budgetMs: 250,
    legalMoves: new Chess(parentFen).moves().length,
    best,
    played,
    ...(runnerUp ? { runnerUp } : {}),
    ...(previous ? { previous } : {}),
    ...(defenses ? { defenses } : {}),
  };
}

function gradeDirect(
  fen: string,
  uci: string,
  candidates: CandidateEvidence,
  opponentLoss?: number | null,
) {
  const nodes = buildNodes(fen, [uci]);
  const decision = decisionEvidence(nodes, 1, candidates, 'Endgame', false, {});
  expect(decision).toBeDefined();
  return specialGrade(decision!, candidates, opponentLoss)?.label;
}

describe('specialGrade', () => {
  describe('Great quiet save', () => {
    const quietFen = '3r2k1/5ppp/8/8/8/6P1/3B1P1P/6K1 w - - 0 1';
    const bestPv = ['d2e3', 'd8d1', 'g1g2', 'g8f8'];
    const badPv = ['g1g2', 'd8d2', 'h2h3', 'd2a2'];

    it('awards great to a quiet saving move when every alternative loses badly, even without opponent error', () => {
      const best4 = line(bestPv, 10, 4);
      const runner4 = line(badPv, -220, 4);
      const prev = {
        best: line(bestPv.slice(0, 3), 15, 3),
        played: line(bestPv.slice(0, 3), 15, 3),
        runnerUp: line(badPv.slice(0, 3), -200, 3),
      };
      const candidates = makeEvidence(quietFen, best4, best4, runner4, prev);

      expect(gradeDirect(quietFen, 'd2e3', candidates, 0)).toBe('great');
      expect(gradeDirect(quietFen, 'd2e3', candidates, null)).toBe('great');

      const nodes = buildNodes(quietFen, ['d2e3']);
      const report = reviewGame(
        nodes,
        {
          '0': { ...best4, candidates },
          '1': { cp: 10, mate: null, pv: bestPv.slice(1), depth: 4 },
        },
        new Set(),
        {},
      );
      expect(report.moves['1'].label).toBe('great');
      expect(report.moves['1'].coach).toContain('Be3 moves the bishop off d2');
      expect(report.moves['1'].coach).toContain(
        'Kg2 allows Rxd2 taking the bishop on d2',
      );
      expect(report.moves['1'].lines).toEqual({
        played: { source: 'engine', moves: bestPv },
      });
      expect(report.turningPoints).toEqual(['1']);
      for (const [depth, childCp] of [
        [5, 10],
        [4, -400],
      ]) {
        const checked = reviewGame(
          nodes,
          {
            '0': { ...best4, depth, candidates },
            '1': { cp: childCp, mate: null, pv: bestPv.slice(1), depth: 4 },
          },
          new Set(),
          {},
        );
        expect(checked.moves['1'].label).toBe('best');
      }
    });

    it('rejects captures, non-losing alternatives, or losing best moves as negative controls', () => {
      const captureFen = '3r2k1/5pp1/7p/8/8/6P1/3R1P1P/6K1 w - - 0 1';
      const capPv = ['d2d8', 'g8h7', 'g1g2', 'h7g6'];
      const capAltPv = ['g1g2', 'd8d2', 'h2h3', 'd2a2'];
      const capCandidates = makeEvidence(
        captureFen,
        line(capPv, 10, 4),
        line(capPv, 10, 4),
        line(capAltPv, -220, 4),
        {
          best: line(capPv.slice(0, 3), 15, 3),
          played: line(capPv.slice(0, 3), 15, 3),
          runnerUp: line(capAltPv.slice(0, 3), -200, 3),
        },
      );
      expect(gradeDirect(captureFen, 'd2d8', capCandidates, 0)).toBeUndefined();

      const mildAlt = makeEvidence(
        quietFen,
        line(bestPv, 10, 4),
        line(bestPv, 10, 4),
        line(badPv, -150, 4),
        {
          best: line(bestPv.slice(0, 3), 15, 3),
          played: line(bestPv.slice(0, 3), 15, 3),
          runnerUp: line(badPv.slice(0, 3), -150, 3),
        },
      );
      expect(gradeDirect(quietFen, 'd2e3', mildAlt, 0)).toBeUndefined();

      const stillLosing = makeEvidence(
        quietFen,
        line(bestPv, -80, 4),
        line(bestPv, -80, 4),
        line(badPv, -250, 4),
        {
          best: line(bestPv.slice(0, 3), -80, 3),
          played: line(bestPv.slice(0, 3), -80, 3),
          runnerUp: line(badPv.slice(0, 3), -250, 3),
        },
      );
      expect(gradeDirect(quietFen, 'd2e3', stillLosing, 0)).toBeUndefined();
    });
  });

  describe('Great opponent error', () => {
    const startFen = '6k1/5pp1/7p/8/3N4/7P/5PP1/6K1 b - - 0 1';
    const nodes = buildNodes(startFen, ['g8f8', 'd4f5']);
    const afterOppFen = nodes[1].fen;
    const bestPv = ['d4f5', 'f8g8', 'f5e7', 'g8h8'];
    const altPv = ['d4b5', 'f8e7', 'g1f1', 'e7d7'];
    const candidates = makeEvidence(
      afterOppFen,
      line(bestPv, 240, 4),
      line(bestPv, 240, 4),
      line(altPv, 20, 4),
      {
        best: line(bestPv.slice(0, 3), 230, 3),
        played: line(bestPv.slice(0, 3), 230, 3),
        runnerUp: line(altPv.slice(0, 3), 20, 3),
      },
    );

    it('awards great when capitalizing on an opponent error >= 10 win%', () => {
      const report = reviewGame(
        nodes,
        {
          '0': { cp: 0, mate: null, pv: ['g8h7'], depth: 4 },
          '1': { cp: 240, mate: null, pv: bestPv, depth: 4, candidates },
          '2': { cp: 240, mate: null, pv: bestPv.slice(1), depth: 4 },
        },
        new Set(),
        {},
      );
      expect(report.moves['1'].loss).toBeGreaterThanOrEqual(10);
      expect(report.moves['2'].label).toBe('great');
    });

    it('rejects great when opponent error < 10 win% or best < 180 or runner-up > 50', () => {
      const noErrorReport = reviewGame(
        nodes,
        {
          '0': { cp: 210, mate: null, pv: ['g8h7'], depth: 4 },
          '1': { cp: 240, mate: null, pv: bestPv, depth: 4, candidates },
          '2': { cp: 240, mate: null, pv: bestPv.slice(1), depth: 4 },
        },
        new Set(),
        {},
      );
      expect(noErrorReport.moves['1'].loss).toBeLessThan(10);
      expect(noErrorReport.moves['2'].label).toBe('best');

      const belowBestGate = makeEvidence(
        afterOppFen,
        line(bestPv, 150, 4),
        line(bestPv, 150, 4),
        line(altPv, 20, 4),
        {
          best: line(bestPv.slice(0, 3), 150, 3),
          played: line(bestPv.slice(0, 3), 150, 3),
          runnerUp: line(altPv.slice(0, 3), 20, 3),
        },
      );
      expect(
        gradeDirect(afterOppFen, 'd4f5', belowBestGate, 15),
      ).toBeUndefined();
    });
  });

  describe('Black conversion Miss', () => {
    const startFen = '6k1/5pp1/7p/8/2b5/7P/5PP1/4R1K1 w - - 0 1';
    const nodes = buildNodes(startFen, ['g1h2', 'c4a2']);
    const afterWhiteFen = nodes[1].fen;
    const bestPv = ['c4e6', 'e1e6', 'f7e6', 'h2g3'];
    const playedPv = ['c4a2', 'e1e2', 'a2e6', 'e2b2'];
    const runnerPv = ['c4d5', 'e1e5', 'd5e6', 'h2g3'];
    const candidates = makeEvidence(
      afterWhiteFen,
      line(bestPv, -240, 4),
      line(playedPv, 0, 4),
      line(runnerPv, -20, 4),
      {
        best: line(bestPv.slice(0, 3), -230, 3),
        played: line(playedPv.slice(0, 3), 0, 3),
        runnerUp: line(runnerPv.slice(0, 3), -20, 3),
      },
    );

    it('awards miss to Black when failing to convert a >= 10 win% opponent error', () => {
      const report = reviewGame(
        nodes,
        {
          '0': { cp: 0, mate: null, pv: ['e1e4'], depth: 4 },
          '1': { cp: -240, mate: null, pv: bestPv, depth: 4, candidates },
          '2': { cp: 0, mate: null, pv: playedPv.slice(1), depth: 4 },
        },
        new Set(),
        {},
      );
      expect(report.moves['1'].loss).toBeGreaterThanOrEqual(10);
      expect(report.moves['2'].label).toBe('miss');
      expect(report.turningPoints).toContain('2');
    });

    it('keeps a pre-existing Black win and a new opportunity separate', () => {
      const d = decisionEvidence(nodes, 2, candidates, 'Endgame', false, {})!;
      expect(specialGrade(d, candidates, 20, 50)?.label).toBe('miss');
      expect(specialGrade(d, candidates, 20, 75)).toBeUndefined();
    });

    it('rejects miss when White had no >= 10 win% error or Black kept > 50 cp', () => {
      const noWhiteError = reviewGame(
        nodes,
        {
          '0': { cp: -210, mate: null, pv: ['e1e4'], depth: 4 },
          '1': { cp: -240, mate: null, pv: bestPv, depth: 4, candidates },
          '2': { cp: 0, mate: null, pv: playedPv.slice(1), depth: 4 },
        },
        new Set(),
        {},
      );
      expect(noWhiteError.moves['1'].loss).toBeLessThan(10);
      expect(noWhiteError.moves['2'].label).toBe('blunder');

      const stillAdvantage = makeEvidence(
        afterWhiteFen,
        line(bestPv, -240, 4),
        line(playedPv, -80, 4),
        line(runnerPv, -20, 4),
        {
          best: line(bestPv.slice(0, 3), -230, 3),
          played: line(playedPv.slice(0, 3), -80, 3),
          runnerUp: line(runnerPv.slice(0, 3), -20, 3),
        },
      );
      expect(
        gradeDirect(afterWhiteFen, 'c4a2', stillAdvantage, 20),
      ).toBeUndefined();
    });
  });

  describe('Rejection of forced move', () => {
    const forcedFen = '7k/8/5K2/7R/8/8/8/8 b - - 0 1';
    const twoMoveFen = '7k/8/4K3/7R/8/8/8/8 b - - 0 1';

    it('rejects forced single-move positions', () => {
      const forcedPv = ['h8g8', 'h5g5', 'g8f8', 'g5a5'];
      const forcedCandidates = makeEvidence(
        forcedFen,
        line(forcedPv, 0, 4),
        line(forcedPv, 0, 4),
        undefined,
        {
          best: line(forcedPv.slice(0, 3), 0, 3),
          played: line(forcedPv.slice(0, 3), 0, 3),
          runnerUp: line(forcedPv.slice(0, 3), 300, 3),
        },
      );
      expect(forcedCandidates.legalMoves).toBe(1);
      expect(
        gradeDirect(forcedFen, 'h8g8', forcedCandidates, 25),
      ).toBeUndefined();

      const report = reviewGame(
        buildNodes(forcedFen, ['h8g8']),
        {
          '0': {
            cp: 0,
            mate: null,
            pv: forcedPv,
            depth: 4,
            candidates: forcedCandidates,
          },
          '1': { cp: 0, mate: null, pv: forcedPv.slice(1), depth: 4 },
        },
        new Set(),
        {},
      );
      expect(report.moves['1'].label).toBe('best');
    });

    it('awards great in the positive control with two legal moves where the alternative loses', () => {
      const savePv = ['h8g8', 'h5g5', 'g8f8', 'g5a5'];
      const losePv = ['h8g7', 'h5g5', 'g7f8', 'e6f6'];
      const twoCandidates = makeEvidence(
        twoMoveFen,
        line(savePv, 0, 4),
        line(savePv, 0, 4),
        line(losePv, 300, 4),
        {
          best: line(savePv.slice(0, 3), 0, 3),
          played: line(savePv.slice(0, 3), 0, 3),
          runnerUp: line(losePv.slice(0, 3), 280, 3),
        },
      );
      expect(twoCandidates.legalMoves).toBe(2);
      expect(gradeDirect(twoMoveFen, 'h8g8', twoCandidates, 0)).toBe('great');
    });
  });

  describe('Equally sound alternatives', () => {
    const fen = '6k1/5pp1/7p/8/3N4/7P/5PP1/6K1 w - - 0 1';
    const pvA = ['d4f5', 'g8h7', 'f5e7', 'g7g6'];
    const pvB = ['d4b5', 'g8f8', 'b5c7', 'f8e7'];

    it('rejects tied and near-equal sound alternatives', () => {
      const tiedPlayedAlt = makeEvidence(
        fen,
        line(pvA, 240, 4),
        line(pvB, 240, 4),
        line(pvB, 240, 4),
        {
          best: line(pvA.slice(0, 3), 240, 3),
          played: line(pvB.slice(0, 3), 240, 3),
          runnerUp: line(pvB.slice(0, 3), 240, 3),
        },
      );
      expect(gradeDirect(fen, 'd4b5', tiedPlayedAlt, 20)).toBe('best');

      const earlier = tiedPlayedAlt.previous!;
      expect(
        gradeDirect(
          fen,
          'd4b5',
          {
            ...tiedPlayedAlt,
            previous: {
              best: earlier.runnerUp,
              played: earlier.played,
              runnerUp: earlier.best,
            },
          },
          20,
        ),
      ).toBe('best');
      const tiedPlayedBest = makeEvidence(
        fen,
        line(pvA, 240, 4),
        line(pvA, 240, 4),
        line(pvB, 240, 4),
        {
          best: line(pvA.slice(0, 3), 240, 3),
          played: line(pvA.slice(0, 3), 240, 3),
          runnerUp: line(pvB.slice(0, 3), 240, 3),
        },
      );
      expect(gradeDirect(fen, 'd4f5', tiedPlayedBest, 20)).toBeUndefined();

      const report = reviewGame(
        buildNodes(fen, ['d4b5']),
        {
          '0': {
            cp: 240,
            mate: null,
            pv: pvA,
            depth: 4,
            candidates: tiedPlayedAlt,
          },
          '1': { cp: 240, mate: null, pv: pvB.slice(1), depth: 4 },
        },
        new Set(),
        {},
      );
      expect(report.moves['1']).toMatchObject({ label: 'best', loss: 0 });

      const nearEqual = makeEvidence(
        fen,
        line(pvA, 240, 4),
        line(pvA, 240, 4),
        line(pvB, 120, 4),
        {
          best: line(pvA.slice(0, 3), 240, 3),
          played: line(pvA.slice(0, 3), 240, 3),
          runnerUp: line(pvB.slice(0, 3), 120, 3),
        },
      );
      expect(gradeDirect(fen, 'd4f5', nearEqual, 20)).toBeUndefined();
    });

    it('awards great in the positive control once the runner-up is unsound', () => {
      const clearBest = makeEvidence(
        fen,
        line(pvA, 240, 4),
        line(pvA, 240, 4),
        line(pvB, 20, 4),
        {
          best: line(pvA.slice(0, 3), 240, 3),
          played: line(pvA.slice(0, 3), 240, 3),
          runnerUp: line(pvB.slice(0, 3), 20, 3),
        },
      );
      expect(gradeDirect(fen, 'd4f5', clearBest, 20)).toBe('great');
    });
  });

  describe('Rank instability', () => {
    const fen = '6k1/5pp1/7p/8/3N4/7P/5PP1/6K1 w - - 0 1';
    const pvA = ['d4f5', 'g8h7', 'f5e7', 'g7g6'];
    const pvB = ['d4b5', 'g8f8', 'b5c7', 'f8e7'];

    it('rejects great when depth-1 best move flips or fails threshold or tie-breaks only at depth 4', () => {
      const flipped = makeEvidence(
        fen,
        line(pvA, 240, 4),
        line(pvA, 240, 4),
        line(pvB, 20, 4),
        {
          best: line(pvB.slice(0, 3), 230, 3),
          played: line(pvA.slice(0, 3), 230, 3),
          runnerUp: line(pvA.slice(0, 3), 20, 3),
        },
      );
      expect(gradeDirect(fen, 'd4f5', flipped, 20)).toBeUndefined();

      const prevTied = makeEvidence(
        fen,
        line(pvA, 240, 4),
        line(pvA, 240, 4),
        line(pvB, 20, 4),
        {
          best: line(pvA.slice(0, 3), 230, 3),
          played: line(pvA.slice(0, 3), 230, 3),
          runnerUp: line(pvB.slice(0, 3), 230, 3),
        },
      );
      expect(gradeDirect(fen, 'd4f5', prevTied, 20)).toBeUndefined();

      const prevRunnerHigh = makeEvidence(
        fen,
        line(pvA, 240, 4),
        line(pvA, 240, 4),
        line(pvB, 20, 4),
        {
          best: line(pvA.slice(0, 3), 230, 3),
          played: line(pvA.slice(0, 3), 230, 3),
          runnerUp: line(pvB.slice(0, 3), 90, 3),
        },
      );
      expect(gradeDirect(fen, 'd4f5', prevRunnerHigh, 20)).toBeUndefined();
    });

    it('rejects miss when Black best move flips between depth 3 and depth 4', () => {
      const missFen = '6k1/5pp1/7p/8/2b5/7P/5PP1/4R1K1 b - - 0 1';
      const bestPv = ['c4e6', 'e1e6', 'f7e6', 'g1f1'];
      const altPv = ['c4d5', 'e1e5', 'd5e6', 'g1f1'];
      const playedPv = ['c4a2', 'e1e2', 'a2e6', 'e2b2'];

      const unstableMiss = makeEvidence(
        missFen,
        line(bestPv, -240, 4),
        line(playedPv, 0, 4),
        line(altPv, -20, 4),
        {
          best: line(altPv.slice(0, 3), -230, 3),
          played: line(playedPv.slice(0, 3), 0, 3),
          runnerUp: line(bestPv.slice(0, 3), -20, 3),
        },
      );
      expect(gradeDirect(missFen, 'c4a2', unstableMiss, 20)).toBeUndefined();

      const stableMiss = makeEvidence(
        missFen,
        line(bestPv, -240, 4),
        line(playedPv, 0, 4),
        line(altPv, -20, 4),
        {
          best: line(bestPv.slice(0, 3), -230, 3),
          played: line(playedPv.slice(0, 3), 0, 3),
          runnerUp: line(altPv.slice(0, 3), -20, 3),
        },
      );
      expect(gradeDirect(missFen, 'c4a2', stableMiss, 20)).toBe('miss');
    });
  });

  describe('Ordinary trades and brilliant sacrifice', () => {
    it('explains the forced queen capture in Réti–Tartakower without treating the engine finish as game history', () => {
      const fen = 'rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9';
      const pv = ['d3d8', 'e8d8', 'd2g5', 'd8e8', 'd1d8'];
      const played = [...pv.slice(0, 3), 'd8c7', 'g5d8'];
      const best = line(pv, null, 4, 3);
      const candidates = makeEvidence(
        fen,
        best,
        best,
        line(['d2f4'], -300, 4),
        {
          best: { ...best, depth: 3 },
          played: { ...best, depth: 3 },
          runnerUp: line(['d2f4'], -280, 3),
        },
        { count: 1, lines: [best] },
      );
      candidates.alternativeMate = null;
      const report = reviewGame(
        buildNodes(fen, played),
        {
          '0': { ...best, candidates },
          '1': line(pv.slice(1), null, 4, 2),
        },
        new Set(),
        {},
      );
      const lesson = report.moves['1'];
      expect(lesson.label).toBe('brilliant');
      expect(lesson.coach).toContain('Kxd8 is forced');
      expect(lesson.coach).toContain('Bg5+ Ke8 Rd8#');
      expect(lesson.coach).not.toContain('game continued with Ke8');
      expect(lesson.lines?.played).toEqual({ source: 'checkmate', moves: pv });
    });

    it('awards brilliant in the positive control for a sound piece sacrifice across all legal replies', () => {
      const fen = '6k1/5p1p/6p1/8/8/1B6/4Q3/6K1 w - - 0 1';
      const mainPv = ['b3f7', 'g8f7', 'e2d3', 'f7g7'];
      const altPv = ['e2c4', 'g8g7', 'c4f4', 'f7f5'];
      const defenseLines = [
        line(['b3f7', 'g8f7', 'e2d3', 'f7g7'], 120, 4),
        line(['b3f7', 'g8h8', 'e2c4', 'h8g7'], 160, 4),
      ];
      const candidates = makeEvidence(
        fen,
        line(mainPv, 120, 4),
        line(mainPv, 120, 4),
        line(altPv, 20, 4),
        {
          best: line(mainPv.slice(0, 3), 120, 3),
          played: line(mainPv.slice(0, 3), 120, 3),
          runnerUp: line(altPv.slice(0, 3), 20, 3),
        },
        { count: 4, lines: defenseLines },
      );

      expect(gradeDirect(fen, 'b3f7', candidates, 0)).toBe('brilliant');

      const report = reviewGame(
        buildNodes(fen, ['b3f7']),
        {
          '0': { cp: 120, mate: null, pv: mainPv, depth: 4, candidates },
          '1': { cp: 120, mate: null, pv: mainPv.slice(1), depth: 4 },
        },
        new Set(),
        {},
      );
      const lesson = report.moves['1'];
      expect(lesson.label).toBe('brilliant');
      expect(lesson.coach).toContain('Bxf7+ offers the bishop on f7');
      expect(lesson.coach).toContain('if Kxf7, the engine suggests Qd3');
      expect(lesson.coach).toContain('After Kh8, the engine suggests Qc4');
      expect(lesson.coach).not.toMatch(/forced|game continued/);
      expect(lesson.lines?.played?.moves).toEqual(mainPv);

      const nodes = buildNodes(fen, ['b3f7', 'g8h8']);
      const evaluate = () =>
        reviewGame(
          nodes,
          {
            '0': { ...candidates.best, candidates },
            '1': { cp: 120, mate: null, pv: mainPv.slice(1), depth: 4 },
          },
          new Set(),
          {},
        ).moves['1'];
      expect(evaluate().coach).toContain('The game continued with Kh8.');
      nodes[2].fen = fen;
      expect(evaluate().coach).not.toContain('game continued');
      defenseLines[0] = line([...mainPv, 'a1a8'], 120, 4);
      expect(evaluate().coach).not.toContain('offers');
      expect(evaluate().lines).toBeUndefined();
    });

    it('rejects equal piece trades (cost < 2) and immediate recapture trades (net > -2)', () => {
      const equalTradeFen = '6k1/5b1p/6p1/8/8/1B6/4Q3/6K1 w - - 0 1';
      const equalMain = ['b3f7', 'g8f7', 'e2d3', 'f7g7'];
      const equalAlt = ['e2c4', 'g8g7', 'c4f4', 'h7h6'];
      const equalCandidates = makeEvidence(
        equalTradeFen,
        line(equalMain, 120, 4),
        line(equalMain, 120, 4),
        line(equalAlt, 20, 4),
        {
          best: line(equalMain.slice(0, 3), 120, 3),
          played: line(equalMain.slice(0, 3), 120, 3),
          runnerUp: line(equalAlt.slice(0, 3), 20, 3),
        },
        {
          count: 4,
          lines: [
            line(['b3f7', 'g8f7', 'e2d3', 'f7g7'], 120, 4),
            line(['b3f7', 'g8h8', 'e2c4', 'h8g7'], 160, 4),
          ],
        },
      );
      expect(
        gradeDirect(equalTradeFen, 'b3f7', equalCandidates, 15),
      ).toBeUndefined();

      const recaptureFen = '6k1/5p1p/2n3p1/8/8/1B6/2Q5/6K1 w - - 0 1';
      const recapMain = ['b3f7', 'g8f7', 'c2c6', 'f7g7'];
      const recapAlt = ['c2c4', 'g8g7', 'c4f4', 'f7f5'];
      const recapCandidates = makeEvidence(
        recaptureFen,
        line(recapMain, 120, 4),
        line(recapMain, 120, 4),
        line(recapAlt, 20, 4),
        {
          best: line(recapMain.slice(0, 3), 120, 3),
          played: line(recapMain.slice(0, 3), 120, 3),
          runnerUp: line(recapAlt.slice(0, 3), 20, 3),
        },
        {
          count: 4,
          lines: [
            line(['b3f7', 'g8f7', 'c2c6', 'f7g7'], 120, 4),
            line(['b3f7', 'g8h8', 'c2a4', 'h8g7'], 160, 4),
          ],
        },
      );
      expect(
        gradeDirect(recaptureFen, 'b3f7', recapCandidates, 15),
      ).toBeUndefined();
    });
  });
});

it('rejects a supposed sacrifice if the PV ignores a legal equal recapture', () => {
  // Rxf6 can be met by Qxf6 even though the engine variation chooses Qd3.
  const position = '6k1/5r1p/6p1/8/3Q4/8/8/4RRK1 w - - 0 1';
  const main = ['f1f6', 'f7f6', 'd4d3', 'g8g7'];
  const other = ['d4d3', 'g8g7'];
  const best = line(main, 100, 4);
  const after = new Chess(position);
  after.move(main[0]);
  const replies = after.moves({ verbose: true });
  const lines = [best];
  const seen = new Set<string>();
  for (const reply of replies) {
    if (reply.lan === main[1]) continue;
    const group = defenseGroup(reply);
    if (seen.has(group)) continue;
    seen.add(group);
    lines.push(line([main[0], reply.lan], 100, 4));
  }
  const data = makeEvidence(
    position,
    best,
    best,
    line(other, 0, 4),
    {
      best: line(main, 100, 3),
      played: line(main, 100, 3),
      runnerUp: line(other, 0, 3),
    },
    { count: replies.length, lines },
  );
  expect(gradeDirect(position, main[0], data, 0)).toBeUndefined();
});

it('distinguishes a new winning chance from an actual reversal for Black', () => {
  const nodes = buildNodes(new Chess().fen(), ['e2e4', 'e7e5']);
  const best = line(['c7c5', 'g1f3'], -160, 12);
  function grade(cp: number) {
    const played = line(['e7e5', 'g1f3'], cp, 12);
    const candidates = makeEvidence(
      nodes[1].fen,
      best,
      played,
      line(['e7e6', 'g1f3'], -20, 12),
      {
        best: { ...best, depth: 11 },
        played: { ...played, depth: 11 },
        runnerUp: line(['e7e6', 'g1f3'], -20, 11),
      },
    );
    return reviewGame(
      nodes,
      {
        0: line(['d2d4'], 30, 12),
        1: { ...best, candidates },
        2: line(['g1f3'], cp, 12),
      },
      new Set(),
      {},
    ).moves['2'];
  }
  expect(grade(40)).toMatchObject({
    label: 'miss',
    coach: expect.stringContaining('After e4, c5'),
  });
  expect(grade(270).label).toBe('blunder');
});

it('trusts a fully replayed mating sacrifice over a shallow material deficit', () => {
  const fen = 'rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9';
  const pv = ['d3d8', 'e8d8', 'd2g5', 'd8e8', 'd1d8'];
  const best = line(pv, null, 12, 3);
  const data = makeEvidence(
    fen,
    best,
    best,
    line(['d2f4'], -250, 12),
    {
      best: { ...best, depth: 11 },
      played: { ...best, depth: 11 },
      runnerUp: line(['d2f4'], -270, 11),
    },
    { count: 1, lines: [line(pv.slice(0, 4), -600, 4)] },
  );
  data.backend = 'stockfish';
  data.alternativeMate = null;
  expect(gradeDirect(fen, pv[0], data)).toBe('brilliant');
  data.alternativeMate = 'd2f4';
  expect(gradeDirect(fen, pv[0], data)).toBeUndefined();
});

describe('independent Stockfish acceptance search', () => {
  function searches(
    fen: string,
    main: string[],
    alternative: string,
    reply: string,
    accepted: LineScore,
    cp: number,
  ) {
    const best = line(main, cp, 13);
    const other = line([alternative], cp, 13);
    const previous = { ...best, depth: 12 };
    const data = makeEvidence(fen, best, best, other, {
      best: previous,
      played: previous,
      runnerUp: { ...other, depth: 12 },
    });
    data.backend = 'stockfish';
    data.verification = {
      reply,
      defense: line(main.slice(1), cp, 15),
      accepted,
    };
    return data;
  }

  it('tests a declined offer separately and vetoes a refutation on either branch', () => {
    const fen = 'b2r3r/k4p1p/p2q1np1/NppP4/3p1Q2/P4PPB/1PP4P/1K1RR3 w - - 1 24';
    const data = searches(
      fen,
      ['d1d4', 'a7b6', 'b2b4', 'd6f4', 'd4f4'],
      'a5c6',
      'c5d4',
      line(['e1e7', 'a7b6', 'f4d4', 'b6a5', 'b2b4'], 20, 12),
      -30,
    );
    const grade = () => gradeDirect(fen, 'd1d4', data);
    expect(grade()).toBe('brilliant');
    const probe = data.verification!;
    probe.defense.cp = -310;
    expect(grade()).not.toBe('brilliant');
    probe.defense.cp = -30;
    probe.accepted.cp = -310;
    expect(grade()).not.toBe('brilliant');
    probe.accepted.cp = 20;
    probe.accepted.pv.push('a1a8');
    expect(grade()).not.toBe('brilliant');
  });

  it('allows a defensive exchange sacrifice that stays near the best alternative', () => {
    const fen =
      '3rq1k1/4rppp/2n3b1/pp2P3/2pP1QB1/P1P1R3/1B4PP/4R1K1 b - - 3 25';
    const data = searches(
      fen,
      ['e7e6', 'g4e6', 'f7e6', 'e3g3', 'c6e7'],
      'e7a7',
      'g4e6',
      line(['f7e6', 'e3g3', 'c6e7', 'e1f1', 'e7d5'], 106, 14),
      109,
    );
    data.runnerUp = data.played;
    data.best = line(['e7a7'], 85, 13);
    expect(gradeDirect(fen, 'e7e6', data)).toBe('brilliant');
    // Even in a difficult defense, keep the measured accuracy cost.
    data.best.cp = 35;
    const grade = reviewGame(
      buildNodes(fen, ['e7e6']),
      {
        '0': { ...data.best, candidates: data },
        '1': data.verification!.defense,
      },
      new Set(),
      {},
    ).moves['1'];
    expect(grade.label).toBe('brilliant');
    expect(grade.loss).toBeGreaterThan(5);
    data.best.cp = 5;
    expect(gradeDirect(fen, 'e7e6', data)).not.toBe('brilliant');
    data.best.cp = -210;
    expect(gradeDirect(fen, 'e7e6', data)).not.toBe('brilliant');
  });

  it('requires a replayed mate to count a deflection with an equal recapture available', () => {
    const fen = '2r3k1/pb4p1/4p3/1p3p1q/3b1Pn1/P1NQ3P/1P4P1/R1B2R1K b - - 3 23';
    const data = searches(
      fen,
      ['d4e3', 'c3d5', 'b7d5', 'd3d5', 'e6d5'],
      'h5h4',
      'c1e3',
      line(['h5h3', 'h1g1', 'h3g2'], null, 15, -2),
      -730,
    );
    const nodes = buildNodes(fen, ['d4e3', 'c3d5']);
    const decision = decisionEvidence(nodes, 1, data, 'Middlegame', false, {})!;
    expect(specialGrade(decision, data, null)).toMatchObject({
      label: 'brilliant',
      acceptance: { mate: -3, pv: ['d4e3', 'c1e3', 'h5h3', 'h1g1', 'h3g2'] },
    });
    data.verification!.accepted.mate = 2;
    expect(gradeDirect(fen, 'd4e3', data)).not.toBe('brilliant');
    data.verification!.accepted = line(['g4e3', 'c3d5', 'b7d5'], -700, 15);
    expect(gradeDirect(fen, 'd4e3', data)).not.toBe('brilliant');
  });

  it('names the exposed queen even when another piece moves and best defense declines', () => {
    const fen =
      'r3r1k1/pp3pbp/1qp3p1/2B5/2BP2b1/Q1n2N2/P4PPP/3R1K1R b - - 3 17';
    const data = searches(
      fen,
      ['g4e6', 'a3c3', 'b6c5', 'd4c5', 'g7c3'],
      'c3b5',
      'c5b6',
      line(['e6c4', 'f1g1', 'c3e2', 'g1f1', 'e2d4'], -500, 14),
      -250,
    );
    const nodes = buildNodes(fen, ['g4e6', 'a3c3']);
    const report = reviewGame(
      nodes,
      {
        '0': { ...data.best, candidates: data },
        '1': data.verification!.defense,
      },
      new Set(),
      {},
    );
    expect(report.moves['1']).toMatchObject({ label: 'brilliant', loss: 0 });
    expect(report.moves['1'].coach).toContain('queen on b6');
    expect(report.moves['1'].coach).toContain('Bxc4+');
    expect(report.moves['1'].coach).toContain('game continued with Qxc3');
  });

  it('allows material won back with check in a continuing king hunt', () => {
    const fen =
      'r4rk1/1b2bppp/ppq1p3/2ppB2n/5P2/1P1BP3/P1PPQ1PP/R4RK1 w - - 0 15';
    const data = searches(
      fen,
      ['d3h7', 'g8h7', 'e2h5', 'h7g8', 'e5g7'],
      'e2h5',
      'g8h7',
      line(['e2h5', 'h7g8', 'e5g7', 'g8g7', 'h5g4', 'g7h7'], 530, 15),
      540,
    );
    expect(gradeDirect(fen, 'd3h7', data)).toBe('brilliant');
    data.verification!.accepted.pv.length = 3;
    expect(gradeDirect(fen, 'd3h7', data)).not.toBe('brilliant');
  });

  it('rejects a trade and an immediate win of material on another square', () => {
    const trade =
      'b2r3r/k3qp1p/pn3np1/Npp5/3pPQ2/P1N2PPB/1PP4P/1K1RR3 w - - 0 22';
    const swap = searches(
      trade,
      ['c3d5', 'b6d5', 'e4d5'],
      'c3a2',
      'b6d5',
      line(['e4d5', 'e7d6', 'd1d4'], -30, 11),
      -50,
    );
    expect(gradeDirect(trade, 'c3d5', swap)).not.toBe('brilliant');
    const pin =
      'rnbqkb1r/pppp2pp/4pn2/6B1/3Pp3/2N5/PPP2PPP/R2QKBNR w KQkq - 0 5';
    const win = searches(
      pin,
      ['c3e4', 'f8e7', 'g5f6'],
      'f2f3',
      'f6e4',
      line(['g5d8', 'f8b4', 'e1e2'], 414, 15),
      83,
    );
    expect(gradeDirect(pin, 'c3e4', win)).not.toBe('brilliant');
  });
});
