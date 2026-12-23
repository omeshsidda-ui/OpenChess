import { describe, expect, it } from 'vitest';
import { createAudioCache } from './audioCache';

function makeClip(samples: number, fill = 0.25) {
  const pcm = new Float32Array(samples);
  pcm.fill(fill);
  return { pcm, sampleRate: 24000 };
}

describe('createAudioCache', () => {
  it('evicts least-recently-used entries when maxEntries is exceeded', () => {
    const cache = createAudioCache(2, 1024 * 1024);
    cache.set('a', makeClip(10, 0.1));
    cache.set('b', makeClip(10, 0.2));
    // Touch 'a' so 'b' becomes LRU.
    expect(cache.get('a')?.pcm[0]).toBeCloseTo(0.1);
    cache.set('c', makeClip(10, 0.3));

    expect(cache.has('a')).toBe(true);
    expect(cache.has('b')).toBe(false);
    expect(cache.has('c')).toBe(true);
    expect(cache.stats().entries).toBe(2);
  });

  it('evicts oldest entries when byte budget is exceeded and clears cleanly', () => {
    // 100 float32 samples = 400 bytes; cap at 900 bytes => max 2 clips.
    const cache = createAudioCache(40, 900);
    cache.set('first', makeClip(100));
    cache.set('second', makeClip(100));
    expect(cache.stats().bytes).toBe(800);

    cache.set('third', makeClip(100));
    expect(cache.has('first')).toBe(false);
    expect(cache.has('second')).toBe(true);
    expect(cache.has('third')).toBe(true);
    expect(cache.stats().bytes).toBe(800);

    cache.clear();
    expect(cache.stats()).toEqual({ entries: 0, bytes: 0 });
  });
});
