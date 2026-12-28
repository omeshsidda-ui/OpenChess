import {
  readStorageItem,
  removeStorageItem,
  writeStorageItem,
} from '@/shared/lib/safeStorage';

export const VOICE_PREFS_STORAGE_KEY = 'openchess-coach-voice';

export type CoachName = 'Leo' | 'Pip';
export type VoiceQualityMode = 'auto' | 'local' | 'neural';
export type DowngradeTier = 'wasm' | 'local';

export type KokoroVoiceId =
  | 'am_michael'
  | 'af_heart'
  | 'am_fenrir'
  | 'af_bella'
  | 'bm_george'
  | 'bf_emma';

export interface CuratedVoice {
  id: KokoroVoiceId;
  label: string;
  accent: 'US' | 'UK';
  defaultFor?: CoachName;
}

export const CURATED_KOKORO_VOICES: readonly CuratedVoice[] = [
  {
    id: 'am_michael',
    label: 'Michael (US)',
    accent: 'US',
    defaultFor: 'Leo',
  },
  {
    id: 'af_heart',
    label: 'Heart (US)',
    accent: 'US',
    defaultFor: 'Pip',
  },
  {
    id: 'am_fenrir',
    label: 'Fenrir (US)',
    accent: 'US',
  },
  {
    id: 'af_bella',
    label: 'Bella (US)',
    accent: 'US',
  },
  {
    id: 'bm_george',
    label: 'George (UK)',
    accent: 'UK',
  },
  {
    id: 'bf_emma',
    label: 'Emma (UK)',
    accent: 'UK',
  },
] as const;

const VALID_VOICE_IDS = new Set<string>(
  CURATED_KOKORO_VOICES.map((voice) => voice.id),
);

export function defaultVoiceForCoach(coach: CoachName): KokoroVoiceId {
  return coach === 'Pip' ? 'af_heart' : 'am_michael';
}

export interface VoicePreferences {
  quality: VoiceQualityMode;
  voices: Record<CoachName, KokoroVoiceId>;
  downgradedTo?: DowngradeTier;
  downgradeReason?: string;
}

export function defaultVoicePreferences(): VoicePreferences {
  return {
    quality: 'auto',
    voices: {
      Leo: defaultVoiceForCoach('Leo'),
      Pip: defaultVoiceForCoach('Pip'),
    },
  };
}

function normalizeVoiceId(
  value: unknown,
  fallback: KokoroVoiceId,
): KokoroVoiceId {
  return typeof value === 'string' && VALID_VOICE_IDS.has(value)
    ? (value as KokoroVoiceId)
    : fallback;
}

export function readVoicePreferences(): VoicePreferences {
  const defaults = defaultVoicePreferences();
  const raw = readStorageItem(VOICE_PREFS_STORAGE_KEY);
  if (!raw) return defaults;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== 'object') return defaults;
    const quality: VoiceQualityMode =
      parsed.quality === 'local' || parsed.quality === 'neural'
        ? parsed.quality
        : 'auto';
    const rawVoices =
      parsed.voices && typeof parsed.voices === 'object'
        ? (parsed.voices as Record<string, unknown>)
        : {};
    const downgradedTo: DowngradeTier | undefined =
      parsed.downgradedTo === 'wasm' || parsed.downgradedTo === 'local'
        ? parsed.downgradedTo
        : undefined;
    const downgradeReason =
      typeof parsed.downgradeReason === 'string' && parsed.downgradeReason
        ? parsed.downgradeReason
        : undefined;
    return {
      quality,
      voices: {
        Leo: normalizeVoiceId(rawVoices.Leo, defaults.voices.Leo),
        Pip: normalizeVoiceId(rawVoices.Pip, defaults.voices.Pip),
      },
      ...(downgradedTo ? { downgradedTo } : {}),
      ...(downgradeReason ? { downgradeReason } : {}),
    };
  } catch {
    return defaults;
  }
}

export function writeVoicePreferences(prefs: VoicePreferences): void {
  writeStorageItem(VOICE_PREFS_STORAGE_KEY, JSON.stringify(prefs));
}

export function clearVoiceDowngradeQuirk(): VoicePreferences {
  const current = readVoicePreferences();
  const next: VoicePreferences = {
    quality: current.quality,
    voices: current.voices,
  };
  writeVoicePreferences(next);
  return next;
}

export function resetVoicePreferences(): void {
  removeStorageItem(VOICE_PREFS_STORAGE_KEY);
}

const PREMIUM_VOICE_RE = /\b(premium|enhanced|siri|natural)\b/i;
const PREFERRED_VOICE_RE =
  /\b(samantha|ava|zoe|daniel|karen|oliver|moira|tessa|serena|allison)\b/i;
const LEGACY_ROBOTIC_RE =
  /\b(fred|albert|bad news|good news|bahh|bells|boing|bubbles|cellos|deranged|hysterical|pipe organ|trinoids|whisper|zarvox|espeak)\b/i;

function localVoiceScore(voice: Pick<SpeechSynthesisVoice, 'name'>): number {
  const name = voice.name || '';
  if (LEGACY_ROBOTIC_RE.test(name)) return 0;
  if (PREMIUM_VOICE_RE.test(name)) return 3;
  if (PREFERRED_VOICE_RE.test(name)) return 2;
  return 1;
}

/**
 * Filters strictly to local (on-device) English voices and ranks natural OS
 * voices ahead of legacy robotic voices while preserving order within each tier.
 */
export function rankLocalEnglishVoices<
  T extends Pick<SpeechSynthesisVoice, 'localService' | 'lang' | 'name'>,
>(voices: readonly T[]): T[] {
  return voices
    .map((voice, index) => ({ voice, index }))
    .filter(
      ({ voice }) =>
        voice.localService === true && /^en(-|$)/i.test(voice.lang || ''),
    )
    .sort((a, b) => {
      const diff = localVoiceScore(b.voice) - localVoiceScore(a.voice);
      return diff !== 0 ? diff : a.index - b.index;
    })
    .map(({ voice }) => voice);
}
