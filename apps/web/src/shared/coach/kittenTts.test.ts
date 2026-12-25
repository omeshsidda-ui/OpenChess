import { describe, expect, it } from 'vitest';
import {
  basicEnglishTokenize,
  buildKittenInputs,
  parseVoicesNpz,
  phonemesToTokenIds,
  splitForPhonemizer,
  trimKittenTail,
} from './kittenTts';

// Reference IDs produced by the upstream Python TextCleaner + tokenizer.
describe('KittenTTS tokenizer parity', () => {
  it('matches the reference symbol table and start/end tokens', () => {
    expect(phonemesToTokenIds('hɛlˈoʊ, wˈɜːld.')).toEqual([
      0, 50, 86, 54, 156, 57, 135, 16, 3, 16, 65, 156, 87, 158, 54, 46, 16, 4,
      10, 0,
    ]);
    expect(phonemesToTokenIds('nˈaɪt tˈuː ɛf θɹˈiː.')).toEqual([
      0, 56, 156, 43, 102, 62, 16, 62, 156, 63, 158, 16, 86, 48, 16, 119, 123,
      156, 51, 158, 16, 4, 10, 0,
    ]);
  });

  it('splits combining marks like Python \\w and drops unknown symbols', () => {
    expect(basicEnglishTokenize('ɛk\u0329 ɪt?')).toEqual([
      'ɛk',
      '\u0329',
      'ɪt',
      '?',
    ]);
    expect(phonemesToTokenIds('ðɪs ɪz ɐ tˈɛst! ʧˈɛk\u0329 ɪt?')).toEqual([
      0, 81, 102, 61, 16, 102, 68, 16, 70, 16, 62, 156, 86, 61, 62, 16, 5, 16,
      133, 156, 86, 53, 16, 175, 16, 102, 62, 16, 6, 10, 0,
    ]);
    // Digits and emoji are not in the table and are skipped, never thrown.
    const skipped = phonemesToTokenIds('a 7 \u{1f600}');
    expect(skipped).toHaveLength(6);
    expect(skipped.slice(2)).toEqual([16, 16, 10, 0]);
  });
});

function zipStoredNpz(entries: Record<string, Float32Array[]>) {
  // Minimal stored zip using zip64-style local headers like numpy.savez.
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const enc = new TextEncoder();
  for (const [name, rows] of Object.entries(entries)) {
    const cols = rows[0].length;
    const header = enc.encode(
      `{'descr': '<f4', 'fortran_order': False, 'shape': (${rows.length}, ${cols}), }`.padEnd(
        118,
        ' ',
      ) + '\n',
    );
    const npy = new Uint8Array(10 + header.length + rows.length * cols * 4);
    npy.set([0x93, 0x4e, 0x55, 0x4d, 0x50, 0x59, 1, 0]);
    new DataView(npy.buffer).setUint16(8, header.length, true);
    npy.set(header, 10);
    rows.forEach((row, r) =>
      npy.set(
        new Uint8Array(row.buffer),
        10 + header.length + r * cols * 4,
      ),
    );
    const fileName = enc.encode(name + '.npy');
    const extra = new Uint8Array(20); // zip64 extra block placeholder
    const local = new Uint8Array(30 + fileName.length + extra.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint32(18, 0xffffffff, true);
    lv.setUint32(22, 0xffffffff, true);
    lv.setUint16(26, fileName.length, true);
    lv.setUint16(28, extra.length, true);
    local.set(fileName, 30);
    chunks.push(local, npy);
    const cd = new Uint8Array(46 + fileName.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint32(20, npy.length, true);
    cv.setUint32(24, npy.length, true);
    cv.setUint16(28, fileName.length, true);
    cv.setUint32(42, offset, true);
    cd.set(fileName, 46);
    central.push(cd);
    offset += local.length + npy.length;
  }
  const centralSize = central.reduce((n, c) => n + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(10, central.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  const all = [...chunks, ...central, eocd];
  const out = new Uint8Array(all.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const c of all) {
    out.set(c, at);
    at += c.length;
  }
  return out.buffer;
}

describe('parseVoicesNpz', () => {
  it('reads float32 voice matrices and selects the style row by text length', () => {
    const rows = Array.from({ length: 6 }, (_, r) =>
      Float32Array.from({ length: 4 }, (_, c) => r * 10 + c),
    );
    const voices = parseVoicesNpz(
      zipStoredNpz({ 'expr-voice-5-m': rows, 'expr-voice-2-f': rows }),
    );
    expect([...voices.keys()].sort()).toEqual([
      'expr-voice-2-f',
      'expr-voice-5-m',
    ]);
    const leo = voices.get('expr-voice-5-m')!;
    expect(leo.rows).toBe(6);
    expect(leo.cols).toBe(4);

    const short = buildKittenInputs('abc', 'a', 'Leo', leo, 1);
    expect([...short.style]).toEqual([30, 31, 32, 33]);
    // Row index is clamped to the last available row.
    const long = buildKittenInputs('x'.repeat(100), 'a', 'Leo', leo, 1);
    expect([...long.style]).toEqual([50, 51, 52, 53]);
    expect(short.speed[0]).toBeCloseTo(0.8); // expr-voice-5-m prior
    expect(short.inputIds[0]).toBe(0n);
  });

  it('rejects non-zip data', () => {
    expect(() => parseVoicesNpz(new ArrayBuffer(64))).toThrow(/zip/);
  });
});

describe('text helpers', () => {
  it('keeps punctuation pieces while isolating spoken text', () => {
    expect(splitForPhonemizer('Hello, world.')).toEqual([
      { match: false, text: 'Hello' },
      { match: true, text: ', ' },
      { match: false, text: 'world' },
      { match: true, text: '.' },
    ]);
  });

  it('trims the silent tail only when long enough', () => {
    expect(trimKittenTail(new Float32Array(6000)).length).toBe(1000);
    expect(trimKittenTail(new Float32Array(100)).length).toBe(100);
  });
});
