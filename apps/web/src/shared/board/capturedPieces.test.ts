import { describe, expect, it } from 'vitest';
import { computeCapturedPieces } from './capturedPieces';
import { START_FEN } from './playGameShared';

describe('computeCapturedPieces', () => {
  it('returns empty groups and 0 advantage at startpos', () => {
    expect(computeCapturedPieces(START_FEN, START_FEN)).toEqual({
      byWhite: [],
      byBlack: [],
      materialDiff: 0,
      whiteAdvantage: 0,
      blackAdvantage: 0,
    });
  });

  it('tracks a single pawn capture for White', () => {
    const afterExd5 =
      'rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2';
    expect(computeCapturedPieces(START_FEN, afterExd5)).toEqual({
      byWhite: [{ type: 'p', count: 1 }],
      byBlack: [],
      materialDiff: 1,
      whiteAdvantage: 1,
      blackAdvantage: 0,
    });
  });

  it('matches the reference 20... Nxa7 position (+11 for Black)', () => {
    // White: K f1, P a2 b2 c3 f2 g2 h2 (missing 2P, 2N, 2B, 2R, 1Q)
    // Black: K c8, R h8, B f8, N a7, P a6 b7 c7 e5 g4 h7 (missing 2P, 1N, 1B, 1R, 1Q)
    const fen = '2k2b1r/npp4p/p7/4p3/6p1/2P5/PP3PPP/5K2 w - - 0 21';
    expect(computeCapturedPieces(START_FEN, fen)).toEqual({
      byWhite: [
        { type: 'p', count: 2 },
        { type: 'n', count: 1 },
        { type: 'b', count: 1 },
        { type: 'r', count: 1 },
        { type: 'q', count: 1 },
      ],
      byBlack: [
        { type: 'p', count: 2 },
        { type: 'n', count: 2 },
        { type: 'b', count: 2 },
        { type: 'r', count: 2 },
        { type: 'q', count: 1 },
      ],
      materialDiff: -11,
      whiteAdvantage: 0,
      blackAdvantage: 11,
    });
  });

  it('handles promotions without negative capture counts and includes promoted material', () => {
    // White promoted the a-pawn to a second queen on a3; no Black pieces captured.
    const fen =
      'rnbqkbnr/pppppppp/8/8/8/Q7/1PPPPPPP/RNBQKBNR b KQkq - 0 1';
    expect(computeCapturedPieces(START_FEN, fen)).toEqual({
      byWhite: [],
      byBlack: [{ type: 'p', count: 1 }],
      materialDiff: 8,
      whiteAdvantage: 8,
      blackAdvantage: 0,
    });
  });

  it('diffs against a custom initialFen', () => {
    const start = '4k3/pp6/8/8/8/8/PP6/4K3 w - - 0 1';
    const current = '4k3/p7/8/8/8/8/PP6/4K3 b - - 0 1';
    expect(computeCapturedPieces(start, current)).toEqual({
      byWhite: [{ type: 'p', count: 1 }],
      byBlack: [],
      materialDiff: 1,
      whiteAdvantage: 1,
      blackAdvantage: 0,
    });
  });

  it('returns an empty summary for malformed FEN input', () => {
    expect(computeCapturedPieces(START_FEN, 'not-a-fen')).toEqual({
      byWhite: [],
      byBlack: [],
      materialDiff: 0,
      whiteAdvantage: 0,
      blackAdvantage: 0,
    });
    expect(computeCapturedPieces('bad/fen', START_FEN)).toEqual({
      byWhite: [],
      byBlack: [],
      materialDiff: 0,
      whiteAdvantage: 0,
      blackAdvantage: 0,
    });
  });
});
