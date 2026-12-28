import { describe, expect, it } from 'vitest';
import {
  evaluateDeviceProfile,
  neuralConfigForTier,
  resolveEffectiveTier,
  type DeviceSignals,
} from './deviceProfile';
import { evaluateNeuralLatency, validatePcm } from './speechRuntime';
import { rankLocalEnglishVoices } from './voicePreferences';

const DESKTOP_CHROME: DeviceSignals = {
  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36',
  platform: 'MacIntel',
  maxTouchPoints: 0,
  deviceMemory: 8,
  hardwareConcurrency: 8,
  saveData: false,
  onLine: true,
  hasWebGpu: true,
};

describe('evaluateDeviceProfile', () => {
  it('selects Tier 3 WebGPU fp32 on capable desktop with WebGPU', () => {
    const profile = evaluateDeviceProfile(DESKTOP_CHROME);
    expect(profile.tier).toBe('webgpu');
    // Kokoro on WebGPU must stay fp32: quantized WebGPU output is static noise.
    expect(neuralConfigForTier('webgpu')).toEqual({
      engine: 'kokoro',
      device: 'webgpu',
      dtype: 'fp32',
    });
  });

  it('selects Tier 2 WASM q8 single-threaded on mid-range non-WebGPU devices', () => {
    const profile = evaluateDeviceProfile({
      ...DESKTOP_CHROME,
      hasWebGpu: false,
      deviceMemory: 4,
    });
    expect(profile.tier).toBe('wasm');
    // Everything below desktop-GPU uses the ~25 MB KittenTTS Nano on WASM.
    expect(neuralConfigForTier('wasm')).toEqual({
      engine: 'kitten',
      device: 'wasm',
      dtype: 'q8',
      numThreads: 1,
    });
  });

  it('selects Tier 1 Local on iOS Safari, saveData, low RAM, offline, or persisted downgrade', () => {
    expect(
      evaluateDeviceProfile({
        ...DESKTOP_CHROME,
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
        platform: 'iPhone',
        maxTouchPoints: 5,
      }).tier,
    ).toBe('local');

    expect(
      evaluateDeviceProfile({ ...DESKTOP_CHROME, saveData: true }).tier,
    ).toBe('local');

    expect(
      evaluateDeviceProfile({ ...DESKTOP_CHROME, deviceMemory: 2 }).tier,
    ).toBe('local');

    expect(
      evaluateDeviceProfile({ ...DESKTOP_CHROME, onLine: false }).tier,
    ).toBe('local');

    expect(
      evaluateDeviceProfile({
        ...DESKTOP_CHROME,
        persistedDowngrade: 'wasm',
      }).tier,
    ).toBe('wasm');

    expect(
      evaluateDeviceProfile({
        ...DESKTOP_CHROME,
        persistedDowngrade: 'local',
      }).tier,
    ).toBe('local');
  });

  it('respects explicit quality overrides in resolveEffectiveTier', () => {
    const desktop = evaluateDeviceProfile(DESKTOP_CHROME);
    expect(resolveEffectiveTier('local', desktop)).toBe('local');
    expect(resolveEffectiveTier('auto', desktop)).toBe('webgpu');
    expect(resolveEffectiveTier('neural', desktop)).toBe('webgpu');
  });
});

describe('rankLocalEnglishVoices', () => {
  it('filters remote/non-English voices and ranks natural voices above robotic ones', () => {
    const ranked = rankLocalEnglishVoices([
      { name: 'Remote Neural', lang: 'en-US', localService: false },
      { name: 'Fred', lang: 'en-US', localService: true },
      { name: 'French Local', lang: 'fr-FR', localService: true },
      { name: 'Standard EN', lang: 'en-GB', localService: true },
      { name: 'Samantha', lang: 'en-US', localService: true },
      { name: 'Ava (Enhanced)', lang: 'en-US', localService: true },
      { name: 'eSpeak English', lang: 'en-US', localService: true },
    ]);
    expect(ranked.map((v) => v.name)).toEqual([
      'Ava (Enhanced)',
      'Samantha',
      'Standard EN',
      'Fred',
      'eSpeak English',
    ]);
  });
});

describe('validatePcm', () => {
  it('accepts clean speech-like PCM and rejects silence, NaN, and clipped static', () => {
    const good = new Float32Array(256);
    for (let i = 0; i < good.length; i += 1) {
      good[i] = Math.sin(i * 0.2) * 0.4;
    }
    expect(validatePcm(good).ok).toBe(true);

    const silent = new Float32Array(256);
    expect(validatePcm(silent).ok).toBe(false);

    const badNan = new Float32Array(good);
    badNan[12] = Number.NaN;
    expect(validatePcm(badNan).ok).toBe(false);

    const staticNoise = new Float32Array(256).fill(1.0);
    expect(validatePcm(staticNoise).ok).toBe(false);
  });
});

describe('evaluateNeuralLatency', () => {
  it('flags slow first audio and sustained slower-than-real-time synthesis', () => {
    expect(
      evaluateNeuralLatency({
        elapsedMs: 3500,
        audioSeconds: 6,
        isFirstChunk: true,
      }),
    ).toMatch(/Slow neural synthesis/);
    // A long first sentence on a slow-but-steady CPU keeps ahead of playback.
    expect(
      evaluateNeuralLatency({
        elapsedMs: 1800,
        audioSeconds: 3,
        isFirstChunk: true,
      }),
    ).toBeNull();
    expect(
      evaluateNeuralLatency({
        elapsedMs: 5000,
        audioSeconds: 3,
        isFirstChunk: false,
      }),
    ).toMatch(/slower than real time/);
    expect(
      evaluateNeuralLatency({
        elapsedMs: 5000,
        audioSeconds: 0.4,
        isFirstChunk: false,
      }),
    ).toBeNull();
  });
});
