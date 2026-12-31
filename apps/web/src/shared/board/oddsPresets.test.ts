import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { START_FEN } from './playGameShared';
import {
  NON_STANDARD_ODDS_PRESETS,
  ODDS_PRESETS,
  buildOddsFen,
  getOddsPreset,
  identifyOddsPreset,
  isOddsPresetId,
  type OddsGiverColor,
} from './oddsPresets';

describe('oddsPresets', () => {
  it('builds valid chess.js FENs for every preset and giver color with accurate piece counts', () => {
    const colors: OddsGiverColor[] = ['w', 'b'];
    for (const preset of ODDS_PRESETS) {
      expect(isOddsPresetId(preset.id)).toBe(true);
      expect(getOddsPreset(preset.id)).toBe(preset);

      for (const giver of colors) {
        const fen = buildOddsFen(preset.id, giver);
        const chess = new Chess(fen);
        expect(chess.turn()).toBe('w');
        expect(chess.isGameOver()).toBe(false);

        const pieces = chess
          .board()
          .flat()
          .filter((sq) => sq !== null);
        const expectedTotal = preset.id === 'standard' ? 32 : 31;
        expect(pieces).toHaveLength(expectedTotal);

        if (preset.id === 'standard') {
          expect(fen).toBe(START_FEN);
        } else {
          const giverCount = pieces.filter((p) => p.color === giver).length;
          const receiverCount = pieces.filter((p) => p.color !== giver).length;
          expect(giverCount).toBe(15);
          expect(receiverCount).toBe(16);
        }
      }
    }
  });

  it('strips matching queenside castling right for rook odds so chess.js accepts the FEN', () => {
    const whiteRookOdds = buildOddsFen('rook', 'w');
    expect(whiteRookOdds.split(' ')[2]).toBe('Kkq');
    expect(new Chess(whiteRookOdds).get('a1')).toBeUndefined();

    const blackRookOdds = buildOddsFen('rook', 'b');
    expect(blackRookOdds.split(' ')[2]).toBe('KQk');
    expect(new Chess(blackRookOdds).get('a8')).toBeUndefined();
  });

  it('round-trips every preset via identifyOddsPreset and returns null for arbitrary FENs', () => {
    expect(identifyOddsPreset(START_FEN)).toEqual({
      presetId: 'standard',
      giverColor: 'w',
    });

    for (const preset of NON_STANDARD_ODDS_PRESETS) {
      for (const giverColor of ['w', 'b'] as const) {
        const fen = buildOddsFen(preset.id, giverColor);
        expect(identifyOddsPreset(fen)).toEqual({
          presetId: preset.id,
          giverColor,
        });
      }
    }

    expect(identifyOddsPreset('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1')).toBeNull();
    expect(isOddsPresetId('unknown')).toBe(false);
  });
});
