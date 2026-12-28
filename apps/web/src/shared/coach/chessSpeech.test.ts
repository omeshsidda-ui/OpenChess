import { describe, expect, it } from 'vitest';
import {
  normalizeChessSpeech,
  splitSpeechChunks,
  streamingChunks,
} from './chessSpeech';

describe('normalizeChessSpeech', () => {
  it('converts piece moves, captures, checks, checkmates, and move numbers', () => {
    expect(normalizeChessSpeech('6...Nf3')).toBe('move 6, knight to f3');
    expect(normalizeChessSpeech('1.e4')).toBe('move 1, e4');
    expect(normalizeChessSpeech('Bxf7+')).toBe('bishop takes f7, check');
    expect(normalizeChessSpeech('Rxd8#')).toBe('rook takes d8, checkmate');
    expect(normalizeChessSpeech('After Nf6, White can play Qxf7#.')).toBe(
      'After knight to f6, White can play queen takes f7, checkmate.',
    );
  });

  it('converts castling, promotions, disambiguated moves, and pawn captures', () => {
    expect(normalizeChessSpeech('O-O')).toBe('castles kingside');
    expect(normalizeChessSpeech('O-O-O+')).toBe('castles queenside, check');
    expect(normalizeChessSpeech('e8=Q+')).toBe('e8 promotes to queen, check');
    expect(normalizeChessSpeech('Nbd2')).toBe('knight from b to d2');
    expect(normalizeChessSpeech('R1e2')).toBe('rook from rank 1 to e2');
    expect(normalizeChessSpeech('exd5')).toBe('e takes d5');
  });

  it('converts numeric and mate evaluations', () => {
    expect(normalizeChessSpeech('Advantage +2.4 for White')).toBe(
      'Advantage plus 2.4 for White',
    );
    expect(normalizeChessSpeech('Drops to -1.5 after the blunder.')).toBe(
      'Drops to minus 1.5 after the blunder.',
    );
    expect(normalizeChessSpeech('White has #3 here.')).toBe(
      'White has mate in 3 here.',
    );
    expect(normalizeChessSpeech('Black threatens #-2.')).toBe(
      'Black threatens mate in 2 for Black.',
    );
  });

  it('preserves ordinary English words and square references', () => {
    expect(
      normalizeChessSpeech('A good plan. I think Be careful, No rush, Ok.'),
    ).toBe('A good plan. I think Be careful, No rush, Ok.');
    expect(
      normalizeChessSpeech('Open the a-file and put the knight on f3.'),
    ).toBe('Open the a-file and put the knight on f3.');
  });
});

describe('splitSpeechChunks', () => {
  it('returns empty array for blank input and single chunk for short text', () => {
    expect(splitSpeechChunks('   ')).toEqual([]);
    expect(splitSpeechChunks('Knight to f3 develops a piece.', 150)).toEqual([
      'Knight to f3 develops a piece.',
    ]);
  });

  it('splits long text on sentence and clause boundaries within maxChars', () => {
    const text =
      'White develops smoothly with knight to f3. Black should challenge the center right away, otherwise White gets a lasting space advantage, strong king safety, and an easy attack on the kingside.';
    const chunks = splitSpeechChunks(text, 90);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(90);
    }
    expect(chunks.join(' ')).toBe(text);
  });
});

describe('streamingChunks', () => {
  it('keeps the first chunk short for fast first audio', () => {
    const text =
      'White develops the knight toward the center and prepares to castle kingside quickly. Black should answer by challenging the center.';
    const chunks = streamingChunks(text);
    expect(chunks[0].length).toBeLessThanOrEqual(70);
    expect(chunks.join(' ').replace(/\s+/g, ' ')).toBe(text);
    expect(streamingChunks('Short line.')).toEqual(['Short line.']);
  });
});
