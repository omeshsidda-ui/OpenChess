import { KITTEN_TOTAL_BYTES } from './kittenTts';
import type { DowngradeTier, VoiceQualityMode } from './voicePreferences';

export type VoiceTier = 'webgpu' | 'wasm' | 'local';
export type TtsEngine = 'kokoro' | 'kitten';

export interface DeviceSignals {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  saveData: boolean;
  onLine: boolean;
  hasWebGpu: boolean;
  persistedDowngrade?: DowngradeTier;
}

export interface DeviceProfile {
  tier: VoiceTier;
  reason: string;
  isIosSafari: boolean;
  isMobile: boolean;
  saveData: boolean;
  onLine: boolean;
  hasWebGpu: boolean;
  deviceMemory?: number;
  hardwareConcurrency?: number;
}

export interface NeuralBackendConfig {
  engine: TtsEngine;
  device: 'webgpu' | 'wasm';
  /**
   * CRITICAL: kokoro-js silently outputs static noise on WebGPU when quantized
   * (`q8`/`q4`/`fp16`). WebGPU MUST always use `fp32`; WASM uses `q8`.
   */
  dtype: 'fp32' | 'q8';
  numThreads?: 1;
}

export function isIosSafariSignals(
  userAgent: string,
  platform: string,
  maxTouchPoints: number,
): boolean {
  const isIosDevice =
    /iPad|iPhone|iPod/i.test(userAgent) ||
    (platform === 'MacIntel' && maxTouchPoints > 1);
  if (!isIosDevice) return false;
  // All iOS browsers use WebKit; flag iOS Safari / WebKit for memory safety.
  return /WebKit/i.test(userAgent);
}

export function isMobileSignals(
  userAgent: string,
  platform: string,
  maxTouchPoints: number,
): boolean {
  return (
    isIosSafariSignals(userAgent, platform, maxTouchPoints) ||
    /Android|Mobile|iPhone|iPad|iPod/i.test(userAgent)
  );
}

/**
 * Pure tier evaluation given collected device signals.
 * - Tier 3 (Studio GPU): Desktop + WebGPU + (>= 8 GB or unknown desktop) + !saveData
 * - Tier 2 (Balanced CPU Neural): Non-iOS-Safari + (>= 4 GB or unknown) + !saveData
 * - Tier 1 (Instant Local): iOS Safari, < 4 GB, saveData, offline, or persisted downgrade
 */
export function evaluateDeviceProfile(signals: DeviceSignals): DeviceProfile {
  const isIosSafari = isIosSafariSignals(
    signals.userAgent,
    signals.platform,
    signals.maxTouchPoints,
  );
  const isMobile = isMobileSignals(
    signals.userAgent,
    signals.platform,
    signals.maxTouchPoints,
  );

  const base = {
    isIosSafari,
    isMobile,
    saveData: signals.saveData,
    onLine: signals.onLine,
    hasWebGpu: signals.hasWebGpu,
    deviceMemory: signals.deviceMemory,
    hardwareConcurrency: signals.hardwareConcurrency,
  };

  if (signals.persistedDowngrade === 'local') {
    return {
      ...base,
      tier: 'local',
      reason: 'Previously downgraded to instant device voice',
    };
  }
  if (!signals.onLine) {
    return { ...base, tier: 'local', reason: 'Offline mode' };
  }
  if (signals.saveData) {
    return { ...base, tier: 'local', reason: 'Data Saver enabled' };
  }
  if (isIosSafari) {
    return { ...base, tier: 'local', reason: 'iOS Safari memory guard' };
  }
  if (signals.deviceMemory != null && signals.deviceMemory < 4) {
    return { ...base, tier: 'local', reason: 'Low device memory (< 4 GB)' };
  }

  const desktopMemoryOk =
    signals.deviceMemory == null || signals.deviceMemory >= 8;
  if (
    !isMobile &&
    signals.hasWebGpu &&
    desktopMemoryOk &&
    signals.persistedDowngrade !== 'wasm'
  ) {
    return { ...base, tier: 'webgpu', reason: 'Desktop WebGPU available' };
  }

  return {
    ...base,
    tier: 'wasm',
    reason:
      signals.persistedDowngrade === 'wasm'
        ? 'Downgraded to CPU neural voice'
        : 'Balanced CPU neural voice',
  };
}

/**
 * Tier 3 (desktop WebGPU) keeps the expressive Kokoro-82M. Everything else that
 * can run a neural voice uses KittenTTS Nano: ~25 MB, single-threaded WASM.
 */
export function neuralConfigForTier(
  tier: Exclude<VoiceTier, 'local'>,
): NeuralBackendConfig {
  if (tier === 'webgpu') {
    return { engine: 'kokoro', device: 'webgpu', dtype: 'fp32' };
  }
  return { engine: 'kitten', device: 'wasm', dtype: 'q8', numThreads: 1 };
}

/** Approximate one-time download so the UI can be upfront about it. */
export function neuralDownloadBytes(tier: Exclude<VoiceTier, 'local'>): number {
  return tier === 'webgpu' ? 330 * 1024 * 1024 : KITTEN_TOTAL_BYTES;
}

export function formatMegabytes(bytes: number): string {
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

export const ENGINE_LABEL: Record<TtsEngine, string> = {
  kokoro: 'Studio GPU',
  kitten: 'Fast Neural',
};

export function resolveEffectiveTier(
  quality: VoiceQualityMode,
  profile: DeviceProfile,
  persistedDowngrade?: DowngradeTier,
): VoiceTier {
  if (quality === 'local') return 'local';
  if (quality === 'auto') return profile.tier;

  // Explicit 'neural' request: respect offline, otherwise try best neural tier.
  if (!profile.onLine) return 'local';
  if (
    !profile.isMobile &&
    profile.hasWebGpu &&
    persistedDowngrade !== 'wasm' &&
    persistedDowngrade !== 'local'
  ) {
    return 'webgpu';
  }
  return 'wasm';
}

type NavigatorWithExtras = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
  gpu?: { requestAdapter?: () => Promise<unknown | null> };
};

export async function detectDeviceProfile(
  persistedDowngrade?: DowngradeTier,
): Promise<DeviceProfile> {
  const nav = (globalThis.navigator ?? {}) as Partial<NavigatorWithExtras>;
  let hasWebGpu = false;
  try {
    if (typeof nav.gpu?.requestAdapter === 'function') {
      const adapter = await nav.gpu.requestAdapter();
      hasWebGpu = Boolean(adapter);
    }
  } catch {
    hasWebGpu = false;
  }

  return evaluateDeviceProfile({
    userAgent: nav.userAgent ?? '',
    platform: nav.platform ?? '',
    maxTouchPoints: nav.maxTouchPoints ?? 0,
    deviceMemory:
      typeof nav.deviceMemory === 'number' ? nav.deviceMemory : undefined,
    hardwareConcurrency:
      typeof nav.hardwareConcurrency === 'number'
        ? nav.hardwareConcurrency
        : undefined,
    saveData: Boolean(nav.connection?.saveData),
    onLine: nav.onLine !== false,
    hasWebGpu,
    persistedDowngrade,
  });
}
