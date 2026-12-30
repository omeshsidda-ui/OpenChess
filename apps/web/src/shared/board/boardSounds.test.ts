import { describe, expect, it } from 'vitest';
import { resolveMoveSoundCue } from './boardSounds';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER_E4_FEN =
  'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const FOOLS_MATE_FEN =
  'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';

describe('resolveMoveSoundCue', () => {
  it('distinguishes self vs opponent normal moves', () => {
    expect(resolveMoveSoundCue('e4', AFTER_E4_FEN, false)).toBe('move');
    expect(
      resolveMoveSoundCue('e4', AFTER_E4_FEN, false, { side: 'self' }),
    ).toBe('move');
    expect(
      resolveMoveSoundCue('e5', START_FEN, false, { side: 'opponent' }),
    ).toBe('move-opponent');
  });

  it('prioritizes promotion, check, castling, and capture', () => {
    expect(resolveMoveSoundCue('e8=Q', AFTER_E4_FEN, false)).toBe('promote');
    expect(resolveMoveSoundCue('Qh5+', AFTER_E4_FEN, false)).toBe('check');
    expect(resolveMoveSoundCue('O-O', AFTER_E4_FEN, false)).toBe('slide');
    expect(resolveMoveSoundCue('O-O-O', AFTER_E4_FEN, false)).toBe('slide');
    expect(resolveMoveSoundCue('exd5', AFTER_E4_FEN, false)).toBe('capture');
  });

  it('routes finished games to win, lose, or backwards-compatible game-end', () => {
    expect(resolveMoveSoundCue('Qh4#', FOOLS_MATE_FEN, true)).toBe('game-end');
    expect(
      resolveMoveSoundCue('Qh4#', FOOLS_MATE_FEN, true, { outcome: 'win' }),
    ).toBe('game-win');
    expect(
      resolveMoveSoundCue('Qh4#', FOOLS_MATE_FEN, true, { outcome: 'lose' }),
    ).toBe('game-lose');
    expect(
      resolveMoveSoundCue('Qh4#', FOOLS_MATE_FEN, true, { outcome: 'draw' }),
    ).toBe('game-end');
  });
});
