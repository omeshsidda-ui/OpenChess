export interface CachedAudioClip {
  pcm: Float32Array;
  sampleRate: number;
}

export interface AudioCacheStats {
  entries: number;
  bytes: number;
}

export interface AudioCache {
  get(key: string): CachedAudioClip | undefined;
  set(key: string, clip: CachedAudioClip): void;
  has(key: string): boolean;
  clear(): void;
  stats(): AudioCacheStats;
}

export const DEFAULT_MAX_CLIPS = 40;
export const DEFAULT_MAX_BYTES = 20 * 1024 * 1024; // ~20 MB

export function createAudioCache(
  maxEntries = DEFAULT_MAX_CLIPS,
  maxBytes = DEFAULT_MAX_BYTES,
): AudioCache {
  const map = new Map<string, CachedAudioClip>();
  let totalBytes = 0;

  function removeEntry(key: string): void {
    const existing = map.get(key);
    if (!existing) return;
    totalBytes -= existing.pcm.byteLength;
    map.delete(key);
  }

  return {
    get(key: string): CachedAudioClip | undefined {
      const entry = map.get(key);
      if (!entry) return undefined;
      // Refresh LRU order.
      map.delete(key);
      map.set(key, entry);
      return entry;
    },

    set(key: string, clip: CachedAudioClip): void {
      const clipBytes = clip.pcm.byteLength;
      if (clipBytes <= 0 || clipBytes > maxBytes) return;

      if (map.has(key)) {
        removeEntry(key);
      }

      map.set(key, clip);
      totalBytes += clipBytes;

      while (map.size > maxEntries || totalBytes > maxBytes) {
        const oldestKey = map.keys().next().value;
        if (oldestKey === undefined) break;
        removeEntry(oldestKey);
      }
    },

    has(key: string): boolean {
      return map.has(key);
    },

    clear(): void {
      map.clear();
      totalBytes = 0;
    },

    stats(): AudioCacheStats {
      return { entries: map.size, bytes: totalBytes };
    },
  };
}

export const sharedAudioCache = createAudioCache();

/** Engines render the same voice slot differently, so the engine is part of the key. */
export function makeAudioCacheKey(
  engine: string,
  voiceId: string,
  chunkText: string,
): string {
  return `${engine}:${voiceId}::${chunkText}`;
}

export function clearAudioCache(): void {
  sharedAudioCache.clear();
}
