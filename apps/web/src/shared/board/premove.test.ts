import { afterEach, describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import {
  PREMOVE_STORAGE_KEY,
  getPremoveDestinations,
  getPremoveEnabled,
  isPremovePromotion,
  parseFenPlacement,
  projectPremoveBoard,
  resolveLegalPremoveUci,
  setPremoveEnabled,
} from './premove';

describe('premove rules and projection', () => {
  afterEach(() => {
    setPremoveEnabled(false);
    try {
      globalThis.localStorage?.removeItem(PREMOVE_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  });

  it('defaults premove preference to disabled and persists toggles', () => {
    expect(getPremoveEnabled()).toBe(false);
    setPremoveEnabled(true);
    expect(getPremoveEnabled()).toBe(true);
    setPremoveEnabled(false);
    expect(getPremoveEnabled()).toBe(false);
  });

  it('generates geometric pawn premoves including double-push and diagonals', () => {
    const { pieces, castling } = parseFenPlacement(new Chess().fen());
    const dests = getPremoveDestinations(pieces, 'e2', 'w', castling);
    expect(dests.sort()).toEqual(['d3', 'e3', 'e4', 'f3']);

    // Pawn off starting rank cannot double-push
    const { pieces: midPieces, castling: midCastling } = parseFenPlacement(
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    );
    expect(
      getPremoveDestinations(midPieces, 'e4', 'w', midCastling).sort(),
    ).toEqual(['d5', 'e5', 'f5']);
  });

  it('allows sliders to premove along full rays including recaptures on own pieces', () => {
    const { pieces, castling } = parseFenPlacement(new Chess().fen());
    const rookDests = getPremoveDestinations(pieces, 'a1', 'w', castling);
    expect(rookDests).toContain('a2'); // recapture on own pawn square
    expect(rookDests).toContain('a8'); // full file
    expect(rookDests).toContain('h1'); // full rank
    expect(rookDests).not.toContain('a1');
    expect(rookDests).toHaveLength(14);
  });

  it('includes castling premove targets only when castling rights remain', () => {
    const withRights = parseFenPlacement(
      'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1',
    );
    const whiteKing = getPremoveDestinations(
      withRights.pieces,
      'e1',
      'w',
      withRights.castling,
    );
    expect(whiteKing).toContain('g1');
    expect(whiteKing).toContain('c1');

    const noRights = parseFenPlacement('r3k2r/8/8/8/8/8/8/R3K2R b - - 0 1');
    const whiteKingNoRights = getPremoveDestinations(
      noRights.pieces,
      'e1',
      'w',
      noRights.castling,
    );
    expect(whiteKingNoRights).not.toContain('g1');
    expect(whiteKingNoRights).not.toContain('c1');
  });

  it('projects chained premoves including promotion and castling', () => {
    const fen = '8/4P3/8/8/8/8/8/R3K2R b KQ - 0 1';
    const projected = projectPremoveBoard(fen, [
      { from: 'e7', to: 'e8', promotion: 'n' },
      { from: 'e8', to: 'g7' },
      { from: 'e1', to: 'g1' },
    ]);

    expect(projected.pieces.e7).toBeUndefined();
    expect(projected.pieces.e8).toBeUndefined();
    expect(projected.pieces.g7).toEqual({ color: 'w', type: 'n' });
    expect(projected.pieces.g1).toEqual({ color: 'w', type: 'k' });
    expect(projected.pieces.f1).toEqual({ color: 'w', type: 'r' });
    expect(projected.pieces.h1).toBeUndefined();
    expect(projected.castling).toBe('-');

    // Knight on g7 can continue chaining
    const nextDests = getPremoveDestinations(
      projected.pieces,
      'g7',
      'w',
      projected.castling,
    );
    expect(nextDests).toContain('e6');
    expect(nextDests).toContain('f5');
  });

  it('detects premove promotions for both white and black pawns', () => {
    const { pieces } = parseFenPlacement('8/4P3/8/8/8/8/3p4/8 w - - 0 1');
    expect(isPremovePromotion(pieces, 'e7', 'e8', 'w')).toBe(true);
    expect(isPremovePromotion(pieces, 'e7', 'd8', 'w')).toBe(true);
    expect(isPremovePromotion(pieces, 'd2', 'd1', 'b')).toBe(true);
    expect(isPremovePromotion(pieces, 'd2', 'd1', 'w')).toBe(false);
  });

  it('validates queued premoves against the real position on execution', () => {
    const chess = new Chess(
      'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    );
    expect(resolveLegalPremoveUci(chess, { from: 'g1', to: 'f3' })).toBe(
      'g1f3',
    );
    // Diagonal pawn capture is illegal when no black piece is on d5
    expect(resolveLegalPremoveUci(chess, { from: 'e4', to: 'd5' })).toBeNull();
    // Promotion premove requires matching promotion piece
    const promoChess = new Chess('7k/4P3/8/8/8/8/8/4K3 w - - 0 1');
    expect(
      resolveLegalPremoveUci(promoChess, {
        from: 'e7',
        to: 'e8',
        promotion: 'n',
      }),
    ).toBe('e7e8n');
    expect(
      resolveLegalPremoveUci(promoChess, { from: 'e7', to: 'e8' }),
    ).toBeNull();
  });
});
