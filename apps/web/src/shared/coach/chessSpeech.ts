const PIECE_NAMES: Record<string, string> = {
  K: 'king',
  Q: 'queen',
  R: 'rook',
  B: 'bishop',
  N: 'knight',
};

function suffixForCheck(mark?: string): string {
  if (mark === '#') return ', checkmate';
  if (mark === '+') return ', check';
  return '';
}

function formatMovePrefix(moveNum?: string): string {
  return moveNum ? `move ${moveNum}, ` : '';
}

function formatDisambiguation(file?: string, rank?: string): string {
  if (file && rank) return ` from ${file}${rank}`;
  if (file) return ` from ${file}`;
  if (rank) return ` from rank ${rank}`;
  return '';
}

/**
 * Converts chess notation (SAN, castling, promotions, move numbers, and
 * evaluations) into natural spoken English for TTS only. Never mutate displayed
 * coach text or interactive square links with this output.
 */
export function normalizeChessSpeech(text: string): string {
  if (!text) return '';

  let out = text;

  // Replace middle-dot separators used in titles/labels with a natural pause.
  out = out.replace(/\s*·\s*/g, ', ');

  // 1. Castling with optional move number and check/checkmate suffix.
  out = out.replace(
    /(?<![A-Za-z0-9-])(?:(\d+)\.{1,3}\s*)?(?:O-O-O|0-0-0)([+#])?(?![A-Za-z0-9-])/g,
    (_, moveNum: string | undefined, check: string | undefined) =>
      `${formatMovePrefix(moveNum)}castles queenside${suffixForCheck(check)}`,
  );
  out = out.replace(
    /(?<![A-Za-z0-9-])(?:(\d+)\.{1,3}\s*)?(?:O-O|0-0)([+#])?(?![A-Za-z0-9-])/g,
    (_, moveNum: string | undefined, check: string | undefined) =>
      `${formatMovePrefix(moveNum)}castles kingside${suffixForCheck(check)}`,
  );

  // 2. Piece moves: Nf3, Bxf7+, Rxd8#, Nbd2, R1e2, Qh4e1, 6...Nf3, 12.Qxf7#
  out = out.replace(
    /(?<![A-Za-z0-9-])(?:(\d+)\.{1,3}\s*)?([KQRBN])([a-h])?([1-8])?(x)?([a-h][1-8])(?:=([QRBN]))?([+#])?(?![A-Za-z0-9-])/g,
    (
      _,
      moveNum: string | undefined,
      piece: string,
      fromFile: string | undefined,
      fromRank: string | undefined,
      capture: string | undefined,
      target: string,
      promo: string | undefined,
      check: string | undefined,
    ) => {
      const pieceName = PIECE_NAMES[piece];
      const disambig = formatDisambiguation(fromFile, fromRank);
      const action = capture ? ' takes ' : ' to ';
      const promotion = promo ? `, promotes to ${PIECE_NAMES[promo]}` : '';
      return `${formatMovePrefix(moveNum)}${pieceName}${disambig}${action}${target}${promotion}${suffixForCheck(check)}`;
    },
  );

  // 3. Pawn captures (with optional promotion & check/mate): exd5, exd8=Q+
  out = out.replace(
    /(?<![A-Za-z0-9-])(?:(\d+)\.{1,3}\s*)?([a-h])x([a-h][1-8])(?:=([QRBN]))?([+#])?(?![A-Za-z0-9-])/g,
    (
      _,
      moveNum: string | undefined,
      fromFile: string,
      target: string,
      promo: string | undefined,
      check: string | undefined,
    ) => {
      const promotion = promo ? `, promotes to ${PIECE_NAMES[promo]}` : '';
      return `${formatMovePrefix(moveNum)}${fromFile} takes ${target}${promotion}${suffixForCheck(check)}`;
    },
  );

  // 4. Pawn promotions without capture: e8=Q+, a1=N#
  out = out.replace(
    /(?<![A-Za-z0-9-])(?:(\d+)\.{1,3}\s*)?([a-h][18])=([QRBN])([+#])?(?![A-Za-z0-9-])/g,
    (
      _,
      moveNum: string | undefined,
      target: string,
      promo: string,
      check: string | undefined,
    ) =>
      `${formatMovePrefix(moveNum)}${target} promotes to ${PIECE_NAMES[promo]}${suffixForCheck(check)}`,
  );

  // 5. Pawn moves with move number or check/mate: 1.e4, 4...d5, f7+, g7#
  out = out.replace(
    /(?<![A-Za-z0-9-])(?:(\d+)\.{1,3}\s*)([a-h][1-8])([+#])?(?![A-Za-z0-9-])/g,
    (
      _,
      moveNum: string,
      target: string,
      check: string | undefined,
    ) => `${formatMovePrefix(moveNum)}${target}${suffixForCheck(check)}`,
  );
  out = out.replace(
    /(?<![A-Za-z0-9-])([a-h][1-8])([+#])(?![A-Za-z0-9-])/g,
    (_, target: string, check: string) => `${target}${suffixForCheck(check)}`,
  );

  // 6. Mate evaluations: #3, #+3, #-2, #0
  out = out.replace(
    /(?<![A-Za-z0-9])#([+-]?)(\d+)\b/g,
    (_, sign: string, count: string) => {
      if (count === '0') return 'checkmate';
      if (sign === '-') return `mate in ${count} for Black`;
      return `mate in ${count}`;
    },
  );

  // 7. Numeric evaluations: +2.4, -1.5, -0.32
  out = out.replace(
    /(?<![A-Za-z0-9/])([+-])(\d+(?:\.\d+)?)\b/g,
    (_, sign: string, value: string) =>
      `${sign === '+' ? 'plus' : 'minus'} ${value}`,
  );

  // Clean up redundant whitespace or punctuation artifacts.
  return out
    .replace(/,\s*,+/g, ',')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function splitLongSegment(segment: string, maxChars: number): string[] {
  if (segment.length <= maxChars) return [segment];

  // Try splitting on clause boundaries first.
  const clauses = segment
    .split(/(?<=[,;:])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (clauses.length > 1) {
    const merged: string[] = [];
    for (const clause of clauses) {
      if (clause.length > maxChars) {
        merged.push(...splitByWords(clause, maxChars));
      } else {
        const last = merged.at(-1);
        if (last && last.length + 1 + clause.length <= maxChars) {
          merged[merged.length - 1] = `${last} ${clause}`;
        } else {
          merged.push(clause);
        }
      }
    }
    return merged;
  }

  return splitByWords(segment, maxChars);
}

function splitByWords(segment: string, maxChars: number): string[] {
  const words = segment.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      chunks.push(current);
      current = word;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/**
 * Splits spoken text into sentence/clause chunks up to `maxChars` so neural
 * synthesis starts playback quickly and keeps mobile memory flat.
 */
export function splitSpeechChunks(text: string, maxChars = 150): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const limit = Math.max(20, maxChars);
  if (cleaned.length <= limit) return [cleaned];

  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length > limit) {
      chunks.push(...splitLongSegment(sentence, limit));
      continue;
    }
    const last = chunks.at(-1);
    if (last && last.length + 1 + sentence.length <= limit) {
      chunks[chunks.length - 1] = `${last} ${sentence}`;
    } else {
      chunks.push(sentence);
    }
  }

  return chunks;
}

/**
 * Chunks for neural streaming. The first chunk is kept short so audio starts
 * quickly even on slow CPUs; later chunks can be longer because synthesis
 * overlaps with playback of the earlier ones.
 */
export function streamingChunks(
  text: string,
  maxChars = 150,
  firstMaxChars = 70,
): string[] {
  const chunks = splitSpeechChunks(text, maxChars);
  if (chunks.length === 0 || chunks[0].length <= firstMaxChars) return chunks;
  return [...splitSpeechChunks(chunks[0], firstMaxChars), ...chunks.slice(1)];
}
