/**
 * Pure helpers for KittenTTS v0.8 Nano (Apache-2.0, KittenML/kitten-tts-nano-0.8-int8).
 *
 * These mirror the reference inference code in KittenML/KittenTTS
 * (`kittenml/kittentts_legacy/onnx_model.py`): the symbol table, the
 * `basic_english_tokenize` step, start/end tokens, the style-row lookup and the
 * ONNX input contract (`input_ids` int64, `style` float32 [1,256], `speed`
 * float32 [1]). Keeping them free of browser APIs makes them unit-testable.
 */
import type { KokoroVoiceId } from './voicePreferences';

export const KITTEN_REPO = 'KittenML/kitten-tts-nano-0.8-int8';
/** Pinned Hugging Face revision of KITTEN_REPO. */
export const KITTEN_REVISION = '84781d74e29ee25217551556398b42f80593a813';
export const KITTEN_MODEL_FILE = 'kitten_tts_nano_v0_8.onnx';
export const KITTEN_VOICES_FILE = 'voices.npz';
export const KITTEN_MODEL_BYTES = 24_369_971;
export const KITTEN_VOICES_BYTES = 3_278_902;
export const KITTEN_TOTAL_BYTES = KITTEN_MODEL_BYTES + KITTEN_VOICES_BYTES;
/** SHA-256 of the pinned ONNX file (Hugging Face LFS oid). */
export const KITTEN_MODEL_SHA256 =
  'f7b0afcbee92870b32b8e0276d855b954dc25470c9f051b376ac7eee537c76fc';
export const KITTEN_SAMPLE_RATE = 24000;
/** The reference implementation drops the final 5000 samples (silent tail). */
export const KITTEN_TAIL_TRIM = 5000;

export const KITTEN_SPEED_PRIORS: Record<string, number> = {
  'expr-voice-2-f': 0.8,
  'expr-voice-2-m': 0.8,
  'expr-voice-3-m': 0.8,
  'expr-voice-3-f': 0.8,
  'expr-voice-4-m': 0.9,
  'expr-voice-4-f': 0.8,
  'expr-voice-5-m': 0.8,
  'expr-voice-5-f': 0.8,
};

export const KITTEN_VOICE_ALIASES: Record<string, string> = {
  Bella: 'expr-voice-2-f',
  Jasper: 'expr-voice-2-m',
  Luna: 'expr-voice-3-f',
  Bruno: 'expr-voice-3-m',
  Rosie: 'expr-voice-4-f',
  Hugo: 'expr-voice-4-m',
  Kiki: 'expr-voice-5-f',
  Leo: 'expr-voice-5-m',
};

/**
 * OpenChess exposes one curated voice list. Each slot keeps the same gender
 * and accent family when the lighter KittenTTS engine is active.
 */
export const KITTEN_VOICE_FOR_CURATED: Record<KokoroVoiceId, string> = {
  am_michael: 'Leo',
  af_heart: 'Bella',
  am_fenrir: 'Bruno',
  af_bella: 'Luna',
  bm_george: 'Jasper',
  bf_emma: 'Rosie',
};

const PAD = '$';
const PUNCTUATION = ';:,.!?\u00a1\u00bf\u2014\u2026"\u00ab\u00bb"" ';
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const LETTERS_IPA =
  '\u0251\u0250\u0252\u00e6\u0253\u0299\u03b2\u0254\u0255\u00e7\u0257\u0256\u00f0\u02a4\u0259\u0258\u025a\u025b\u025c\u025d\u025e\u025f\u0284\u0261\u0260\u0262\u029b\u0266\u0267\u0127\u0265\u029c\u0268\u026a\u029d\u026d\u026c\u026b\u026e\u029f\u0271\u026f\u0270\u014b\u0273\u0272\u0274\u00f8\u0275\u0278\u03b8\u0153\u0276\u0298\u0279\u027a\u027e\u027b\u0280\u0281\u027d\u0282\u0283\u0288\u02a7\u0289\u028a\u028b\u2c71\u028c\u0263\u0264\u028d\u03c7\u028e\u028f\u0291\u0290\u0292\u0294\u02a1\u0295\u02a2\u01c0\u01c1\u01c2\u01c3\u02c8\u02cc\u02d0\u02d1\u02bc\u02b4\u02b0\u02b1\u02b2\u02b7\u02e0\u02e4\u02de\u2193\u2191\u2192\u2197\u2198\u0027\u0329\u0027\u1d7b';

const SYMBOL_INDEX: ReadonlyMap<string, number> = (() => {
  const symbols = [PAD, ...PUNCTUATION, ...LETTERS, ...LETTERS_IPA];
  const index = new Map<string, number>();
  // Later duplicates win, exactly like the reference dict construction.
  symbols.forEach((symbol, position) => index.set(symbol, position));
  return index;
})();

/** Equivalent of Python `re.findall(r"\w+|[^\w\s]", text)` (Unicode aware). */
export function basicEnglishTokenize(text: string): string[] {
  return text.match(/[\p{L}\p{N}_]+|[^\p{L}\p{N}_\s]/gu) ?? [];
}

export function phonemesToTokenIds(phonemes: string): number[] {
  const normalized = basicEnglishTokenize(phonemes).join(' ');
  const ids: number[] = [0];
  for (const char of normalized) {
    const id = SYMBOL_INDEX.get(char);
    if (id !== undefined) ids.push(id);
  }
  ids.push(10, 0);
  return ids;
}

export interface VoiceMatrix {
  data: Float32Array;
  rows: number;
  cols: number;
}

function readZipEntryBounds(view: DataView, bytes: Uint8Array) {
  // End-of-central-directory record (no archive comment in voices.npz).
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('voices.npz: not a zip archive');
  const count = view.getUint16(eocd + 10, true);
  let cursor = view.getUint32(eocd + 16, true);
  const entries: {
    name: string;
    method: number;
    size: number;
    offset: number;
  }[] = [];
  const decoder = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (view.getUint32(cursor, true) !== 0x02014b50)
      throw new Error('voices.npz: corrupt central directory');
    const method = view.getUint16(cursor + 10, true);
    const size = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const offset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(
      bytes.subarray(cursor + 46, cursor + 46 + nameLength),
    );
    entries.push({ name, method, size, offset });
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

/**
 * Parses the stored (uncompressed) `.npz` archive of float32 `.npy` voice
 * matrices shipped with KittenTTS, without any dependency.
 */
export function parseVoicesNpz(buffer: ArrayBuffer): Map<string, VoiceMatrix> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const voices = new Map<string, VoiceMatrix>();
  for (const entry of readZipEntryBounds(view, bytes)) {
    if (!entry.name.endsWith('.npy')) continue;
    if (entry.method !== 0)
      throw new Error('voices.npz: compressed entries are not supported');
    if (view.getUint32(entry.offset, true) !== 0x04034b50)
      throw new Error('voices.npz: corrupt local header');
    const nameLength = view.getUint16(entry.offset + 26, true);
    const extraLength = view.getUint16(entry.offset + 28, true);
    const start = entry.offset + 30 + nameLength + extraLength;
    const npy = new DataView(buffer, start, entry.size);
    // \x93NUMPY major minor headerLen
    if (npy.getUint8(0) !== 0x93 || npy.getUint8(1) !== 0x4e)
      throw new Error('voices.npz: invalid npy magic');
    const major = npy.getUint8(6);
    const headerLength =
      major === 1 ? npy.getUint16(8, true) : npy.getUint32(8, true);
    const headerStart = major === 1 ? 10 : 12;
    const header = new TextDecoder().decode(
      new Uint8Array(buffer, start + headerStart, headerLength),
    );
    if (
      !/'descr':\s*'<f4'/.test(header) ||
      /fortran_order':\s*True/.test(header)
    )
      throw new Error('voices.npz: expected C-ordered little-endian float32');
    const shape = /'shape':\s*\((\d+),\s*(\d+)\)/.exec(header);
    if (!shape) throw new Error('voices.npz: expected a 2-D voice matrix');
    const rows = Number(shape[1]);
    const cols = Number(shape[2]);
    const dataStart = start + headerStart + headerLength;
    const data = new Float32Array(
      buffer.slice(dataStart, dataStart + rows * cols * 4),
    );
    voices.set(entry.name.replace(/\.npy$/, ''), { data, rows, cols });
  }
  return voices;
}

export function resolveKittenVoice(voice: string): string {
  return KITTEN_VOICE_ALIASES[voice] ?? voice;
}

export interface KittenInputs {
  inputIds: BigInt64Array;
  style: Float32Array;
  speed: Float32Array;
}

/** Style row selection and speed shaping from the reference implementation. */
export function buildKittenInputs(
  text: string,
  phonemes: string,
  voice: string,
  matrix: VoiceMatrix,
  speed: number,
): KittenInputs {
  const resolved = resolveKittenVoice(voice);
  const ids = phonemesToTokenIds(phonemes);
  const row = Math.min(text.length, matrix.rows - 1);
  return {
    inputIds: BigInt64Array.from(ids, (id) => BigInt(id)),
    style: matrix.data.slice(row * matrix.cols, (row + 1) * matrix.cols),
    speed: Float32Array.of(speed * (KITTEN_SPEED_PRIORS[resolved] ?? 1)),
  };
}

export function trimKittenTail(waveform: Float32Array): Float32Array {
  return waveform.length > KITTEN_TAIL_TRIM
    ? waveform.slice(0, waveform.length - KITTEN_TAIL_TRIM)
    : waveform;
}

const PUNCTUATION_SPLIT =
  /(\s*[;:,.!?\u00a1\u00bf\u2014\u2026"\u00ab\u00bb\u201c\u201d(){}[\]]+\s*)+/g;

/**
 * Splits text into alternating speech and punctuation pieces so punctuation is
 * preserved (as the reference `preserve_punctuation=True`) while only the
 * spoken pieces go through the phonemizer.
 */
export function splitForPhonemizer(
  text: string,
): { match: boolean; text: string }[] {
  const pieces: { match: boolean; text: string }[] = [];
  let last = 0;
  for (const m of text.matchAll(PUNCTUATION_SPLIT)) {
    const index = m.index ?? 0;
    if (last < index)
      pieces.push({ match: false, text: text.slice(last, index) });
    if (m[0].length) pieces.push({ match: true, text: m[0] });
    last = index + m[0].length;
  }
  if (last < text.length) pieces.push({ match: false, text: text.slice(last) });
  return pieces;
}
