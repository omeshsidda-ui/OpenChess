import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import calibrationGames from './fixtures/calibration-games.json';
import heldoutGames from './fixtures/heldout-games.json';

type FixtureCheckpoint = {
  ply: number;
  san: string;
  uci?: string;
  bestUci?: string;
  expectedOneOf: readonly string[];
  note: string;
};

type FixtureGame = {
  id: string;
  source: string;
  license: string;
  pgn: string;
  checkpoints: readonly FixtureCheckpoint[];
  lichessAnalysis?: ReadonlyArray<{
    ply: number;
    san: string | null;
    cp?: number;
    mate?: number;
    best?: string;
    lichessJudgment?: string;
  }>;
};

const calibration = calibrationGames as readonly FixtureGame[];
const heldout = heldoutGames as readonly FixtureGame[];

describe('game review calibration & held-out fixtures', () => {
  it('keeps calibration and held-out game IDs disjoint', () => {
    const calIds = new Set(calibration.map((g) => g.id));
    const heldIds = new Set(heldout.map((g) => g.id));
    expect(calIds.size).toBe(16);
    expect(heldIds.size).toBe(8);
    for (const id of heldIds) expect(calIds.has(id)).toBe(false);
  });

  it.each([...calibration, ...heldout])(
    'parses $id PGN and aligns every checkpoint ply/SAN/UCI',
    (game) => {
      const chess = new Chess();
      chess.loadPgn(game.pgn);
      const history = chess.history({ verbose: true });
      expect(history.length).toBeGreaterThan(20);
      expect(game.checkpoints.length).toBeGreaterThan(0);

      for (const cp of game.checkpoints) {
        const move = history[cp.ply - 1];
        expect(move).toBeDefined();
        expect(move.san).toBe(cp.san);
        if (cp.uci) expect(move.lan).toBe(cp.uci);
        if (cp.bestUci) {
          const parent = new Chess(move.before);
          expect(
            parent.moves({ verbose: true }).some((m) => m.lan === cp.bestUci),
          ).toBe(true);
        }
        expect(cp.expectedOneOf.length).toBeGreaterThan(0);
      }

      if (game.lichessAnalysis) {
        expect(game.lichessAnalysis.length).toBeLessThanOrEqual(history.length);
        for (const entry of game.lichessAnalysis) {
          const move = history[entry.ply - 1];
          expect(move).toBeDefined();
          if (entry.san) expect(move.san).toBe(entry.san);
        }
      }
    },
  );
});
