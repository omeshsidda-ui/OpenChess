import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Square, Volume2 } from 'lucide-react';
import portrait from './coach.svg';
import pip from './pip.svg';
import './coach.css';
import { makeAudioCacheKey, sharedAudioCache } from './audioCache';
import { normalizeChessSpeech, splitSpeechChunks } from './chessSpeech';
import {
  detectDeviceProfile,
  evaluateDeviceProfile,
  resolveEffectiveTier,
  type DeviceProfile,
  type VoiceTier,
} from './deviceProfile';
import { neuralVoiceClient, type NeuralStatus } from './neuralVoiceClient';
import {
  NEURAL_LATENCY_LIMIT_MS,
  speechRuntime,
  validatePcm,
} from './speechRuntime';
import {
  clearVoiceDowngradeQuirk,
  CURATED_KOKORO_VOICES,
  readVoicePreferences,
  rankLocalEnglishVoices,
  writeVoicePreferences,
  type CoachName,
  type DowngradeTier,
  type KokoroVoiceId,
  type VoicePreferences,
  type VoiceQualityMode,
} from './voicePreferences';

const key = 'openchess-coach';
const AUTO_SPEAK_DEBOUNCE_MS = 220;

type Preferences = {
  name: CoachName;
  tone: 'Direct' | 'Encouraging';
  avatar: boolean;
  voice: boolean;
};

function read(): Preferences {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    /* Use defaults when storage is unavailable. */
  }
  return {
    name: saved?.name === 'Pip' ? 'Pip' : 'Leo',
    tone: saved?.tone === 'Encouraging' ? 'Encouraging' : 'Direct',
    avatar: saved?.avatar !== false,
    voice: saved?.voice === true,
  };
}

function initialDeviceProfile(): DeviceProfile {
  return evaluateDeviceProfile({
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    platform: typeof navigator !== 'undefined' ? navigator.platform : '',
    maxTouchPoints:
      typeof navigator !== 'undefined' ? navigator.maxTouchPoints ?? 0 : 0,
    saveData: false,
    onLine: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
    hasWebGpu: false,
  });
}

type CoachContextValue = {
  prefs: Preferences;
  change: (update: Partial<Preferences>) => void;
  voicePrefs: VoicePreferences;
  changeVoicePrefs: (update: Partial<VoicePreferences>) => void;
  setCoachVoiceId: (coach: CoachName, voiceId: KokoroVoiceId) => void;
  localVoice?: SpeechSynthesisVoice;
  effectiveTier: VoiceTier;
  neuralStatus: NeuralStatus;
  neuralProgress: number;
  speaking: boolean;
  paused: boolean;
  game: string;
  engineBusy: boolean;
  speakNow: (text: string, options?: { allowWhenDisabled?: boolean }) => void;
  stopSpeech: (cancelSynth?: boolean) => void;
  prefetchText: (text: string | undefined) => void;
  clearVoiceCache: () => Promise<void>;
};

const Context = createContext<CoachContextValue>({
  prefs: { name: 'Leo', tone: 'Direct', avatar: true, voice: false },
  change: () => {},
  voicePrefs: readVoicePreferences(),
  changeVoicePrefs: () => {},
  setCoachVoiceId: () => {},
  effectiveTier: 'local',
  neuralStatus: 'idle',
  neuralProgress: 0,
  speaking: false,
  paused: true,
  game: '',
  engineBusy: false,
  speakNow: () => {},
  stopSpeech: () => {},
  prefetchText: () => {},
  clearVoiceCache: async () => {},
});

export function CoachProvider({
  children,
  paused,
  game,
  engineBusy = false,
}: {
  children: ReactNode;
  paused: boolean;
  game: string;
  engineBusy?: boolean;
}) {
  const [prefs, setPrefs] = useState(read);
  const [voicePrefs, setVoicePrefs] = useState<VoicePreferences>(
    readVoicePreferences,
  );
  const [localVoice, setLocalVoice] = useState<SpeechSynthesisVoice>();
  const [profile, setProfile] = useState<DeviceProfile>(initialDeviceProfile);
  const [neuralStatus, setNeuralStatus] = useState<NeuralStatus>('idle');
  const [neuralProgress, setNeuralProgress] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const voicePrefsRef = useRef(voicePrefs);
  voicePrefsRef.current = voicePrefs;
  const localVoiceRef = useRef(localVoice);
  localVoiceRef.current = localVoice;
  const engineBusyRef = useRef(engineBusy);
  engineBusyRef.current = engineBusy;

  const effectiveTier = useMemo(
    () =>
      resolveEffectiveTier(
        voicePrefs.quality,
        profile,
        voicePrefs.downgradedTo,
      ),
    [voicePrefs.quality, profile, voicePrefs.downgradedTo],
  );
  const effectiveTierRef = useRef(effectiveTier);
  effectiveTierRef.current = effectiveTier;

  useEffect(() => speechRuntime.subscribeSpeaking(setSpeaking), []);

  useEffect(() => {
    let active = true;
    void detectDeviceProfile(voicePrefs.downgradedTo).then((detected) => {
      if (active) setProfile(detected);
    });
    return () => {
      active = false;
    };
  }, [voicePrefs.downgradedTo]);

  const change = useCallback((update: Partial<Preferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...update };
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* Session only. */
      }
      return next;
    });
  }, []);

  const changeVoicePrefs = useCallback((update: Partial<VoicePreferences>) => {
    setVoicePrefs((prev) => {
      const next: VoicePreferences = { ...prev, ...update };
      writeVoicePreferences(next);
      return next;
    });
  }, []);

  const setCoachVoiceId = useCallback(
    (coach: CoachName, voiceId: KokoroVoiceId) => {
      setVoicePrefs((prev) => {
        const next: VoicePreferences = {
          ...prev,
          voices: { ...prev.voices, [coach]: voiceId },
        };
        writeVoicePreferences(next);
        return next;
      });
    },
    [],
  );

  const recordDowngrade = useCallback(
    (fromTier: Exclude<VoiceTier, 'local'>, reason: string) => {
      const target: DowngradeTier = fromTier === 'webgpu' ? 'wasm' : 'local';
      setVoicePrefs((prev) => {
        if (prev.downgradedTo === target) return prev;
        const next: VoicePreferences = {
          ...prev,
          downgradedTo: target,
          downgradeReason: reason,
        };
        writeVoicePreferences(next);
        return next;
      });
    },
    [],
  );

  useEffect(() => {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    if (!synth || typeof window.SpeechSynthesisUtterance === 'undefined') {
      return;
    }
    function refresh() {
      try {
        const ranked = rankLocalEnglishVoices(synth!.getVoices());
        const next =
          prefs.name === 'Pip' ? (ranked[1] ?? ranked[0]) : ranked[0];
        setLocalVoice((previous) =>
          previous &&
          next &&
          previous.voiceURI === next.voiceURI &&
          previous.lang === next.lang &&
          previous.name === next.name
            ? previous
            : next,
        );
      } catch {
        setLocalVoice(undefined);
      }
    }
    refresh();
    synth.addEventListener('voiceschanged', refresh);
    return () => synth.removeEventListener('voiceschanged', refresh);
  }, [prefs.name]);

  // Background-initialize neural voice only when Coach Voice is ON and the
  // resolved tier is neural (never auto-downloads on saveData or iOS Safari).
  useEffect(() => {
    if (!prefs.voice || effectiveTier === 'local') return;
    if (neuralVoiceClient.isReadyFor(effectiveTier)) {
      setNeuralStatus('ready');
      setNeuralProgress(1);
      return;
    }

    let cancelled = false;
    setNeuralStatus('loading');
    setNeuralProgress(0);

    void neuralVoiceClient
      .init(effectiveTier, (progress) => {
        if (!cancelled) setNeuralProgress(progress);
      })
      .then(() => {
        if (!cancelled) {
          setNeuralStatus('ready');
          setNeuralProgress(1);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setNeuralStatus('error');
        const msg = err instanceof Error ? err.message : 'Model init failed';
        recordDowngrade(effectiveTier, msg);
      });

    return () => {
      cancelled = true;
    };
  }, [prefs.voice, effectiveTier, recordDowngrade]);

  // Pause neural worker immediately while Stockfish is active.
  useEffect(() => {
    if (engineBusy) {
      neuralVoiceClient.cancel();
    }
  }, [engineBusy]);

  const stopSpeech = useCallback((cancelSynth = true) => {
    neuralVoiceClient.cancel();
    speechRuntime.cancel(cancelSynth);
  }, []);

  const speakNow = useCallback(
    (rawText: string, options?: { allowWhenDisabled?: boolean }) => {
      const currentPrefs = prefsRef.current;
      if (!rawText) return;
      if (!currentPrefs.voice && !options?.allowWhenDisabled) return;

      const spoken = normalizeChessSpeech(rawText);
      if (!spoken) return;

      const currentVoicePrefs = voicePrefsRef.current;
      const tier = effectiveTierRef.current;
      const voiceId = currentVoicePrefs.voices[currentPrefs.name];
      const rate = currentPrefs.name === 'Leo' ? 0.95 : 1.05;
      const neuralReady =
        tier !== 'local' &&
        !engineBusyRef.current &&
        neuralVoiceClient.isReadyFor(tier);

      if (!neuralReady) {
        const local = localVoiceRef.current;
        if (!local) return;
        const token = speechRuntime.beginSpeech(false);
        neuralVoiceClient.cancel();
        speechRuntime.speakLocal(spoken, local, rate, token);
        return;
      }

      const chunks = splitSpeechChunks(spoken, 150);
      if (chunks.length === 0) return;

      const token = speechRuntime.beginSpeech(false);
      neuralVoiceClient.cancel();
      speechRuntime.markSpeaking(token, true);

      // Play cached chunks first and synthesize uncached chunks in order.
      const playSequence = async () => {
        for (let i = 0; i < chunks.length; i += 1) {
          if (speechRuntime.currentToken() !== token) return;
          const chunkText = chunks[i];
          const cacheKey = makeAudioCacheKey(voiceId, chunkText);
          const cached = sharedAudioCache.get(cacheKey);
          if (cached) {
            const ok = await speechRuntime.playPcm(
              cached.pcm,
              cached.sampleRate,
              token,
            );
            if (!ok) return;
            continue;
          }

          // Synthesize remaining uncached chunks through the worker.
          const remaining = chunks.slice(i);
          const playbackQueue: Array<{
            pcm: Float32Array;
            sampleRate: number;
          }> = [];
          let streamDone = false;
          let streamFailed = false;
          let downgradeReason: string | null = null;
          let wakePlayback: (() => void) | null = null;

          const notifyPlayback = () => {
            if (wakePlayback) {
              const fn = wakePlayback;
              wakePlayback = null;
              fn();
            }
          };

          neuralVoiceClient.speak(remaining, voiceId, rate, token, {
            onChunk: (event) => {
              if (speechRuntime.currentToken() !== token) return;
              const check = validatePcm(event.pcm);
              if (!check.ok) {
                downgradeReason = check.reason ?? 'Invalid PCM output';
                streamFailed = true;
                neuralVoiceClient.cancel();
                notifyPlayback();
                return;
              }
              if (
                event.chunkIndex === 0 &&
                event.elapsedMs > NEURAL_LATENCY_LIMIT_MS
              ) {
                downgradeReason = `Slow neural synthesis (${Math.round(event.elapsedMs)} ms)`;
                recordDowngrade(tier, downgradeReason);
              }
              sharedAudioCache.set(makeAudioCacheKey(voiceId, event.chunkText), {
                pcm: event.pcm,
                sampleRate: event.sampleRate,
              });
              playbackQueue.push({
                pcm: event.pcm,
                sampleRate: event.sampleRate,
              });
              notifyPlayback();
            },
            onDone: () => {
              streamDone = true;
              notifyPlayback();
            },
            onError: (message) => {
              downgradeReason = message;
              streamFailed = true;
              notifyPlayback();
            },
          });

          while (true) {
            if (speechRuntime.currentToken() !== token) return;
            const nextAudio = playbackQueue.shift();
            if (nextAudio) {
              const ok = await speechRuntime.playPcm(
                nextAudio.pcm,
                nextAudio.sampleRate,
                token,
              );
              if (!ok) return;
              continue;
            }
            if (streamFailed) {
              if (downgradeReason) {
                recordDowngrade(tier, downgradeReason);
              }
              // Smooth fallback to instant local voice for remaining text.
              const fallbackText = remaining.join(' ');
              const local = localVoiceRef.current;
              if (local && speechRuntime.currentToken() === token) {
                speechRuntime.speakLocal(fallbackText, local, rate, token);
                return;
              }
              break;
            }
            if (streamDone) break;
            await new Promise<void>((resolve) => {
              wakePlayback = resolve;
            });
          }
          break;
        }
        speechRuntime.markSpeaking(token, false);
      };

      void playSequence();
    },
    [recordDowngrade],
  );

  const prefetchText = useCallback((rawText: string | undefined) => {
    if (!rawText || !prefsRef.current.voice || engineBusyRef.current) return;
    const tier = effectiveTierRef.current;
    if (tier === 'local' || !neuralVoiceClient.isReadyFor(tier)) return;
    const spoken = normalizeChessSpeech(rawText);
    if (!spoken) return;
    const chunks = splitSpeechChunks(spoken, 150);
    if (chunks.length === 0) return;
    const currentPrefs = prefsRef.current;
    const voiceId = voicePrefsRef.current.voices[currentPrefs.name];
    const rate = currentPrefs.name === 'Leo' ? 0.95 : 1.05;
    neuralVoiceClient.prefetch(chunks, voiceId, rate);
  }, []);

  const clearVoiceCache = useCallback(async () => {
    stopSpeech(false);
    await neuralVoiceClient.deleteCache();
    setNeuralStatus('idle');
    setNeuralProgress(0);
    setVoicePrefs(clearVoiceDowngradeQuirk());
  }, [stopSpeech]);

  return (
    <Context.Provider
      value={{
        prefs,
        change,
        voicePrefs,
        changeVoicePrefs,
        setCoachVoiceId,
        localVoice,
        effectiveTier,
        neuralStatus,
        neuralProgress,
        speaking,
        paused,
        game,
        engineBusy,
        speakNow,
        stopSpeech,
        prefetchText,
        clearVoiceCache,
      }}
    >
      {children}
    </Context.Provider>
  );
}

function formatLesson(text: string | undefined, prefs: Preferences): string | undefined {
  if (!text) return undefined;
  if (prefs.tone !== 'Encouraging') return text;
  return (
    (prefs.name === 'Pip'
      ? 'Take your time. '
      : 'Let’s work through this together. ') + text
  );
}

export function useLesson(
  text: string | undefined,
  position: string,
  silent = false,
  nextLessonText?: string,
) {
  const {
    prefs,
    localVoice,
    effectiveTier,
    neuralStatus,
    paused,
    game,
    engineBusy,
    speakNow,
    stopSpeech,
    prefetchText,
  } = useContext(Context);
  const lesson = formatLesson(text, prefs);
  const nextFormatted = formatLesson(nextLessonText, prefs);

  const canSpeakLocal = Boolean(localVoice);
  const canSpeakNeural =
    effectiveTier !== 'local' && neuralStatus === 'ready' && !engineBusy;
  const canSpeak = canSpeakLocal || canSpeakNeural;

  useEffect(() => {
    if (!prefs.voice || !canSpeak || !lesson || paused || silent || document.hidden) {
      return;
    }

    let spoken = false;
    const cancelAll = () => {
      window.clearTimeout(timer);
      if (spoken) {
        stopSpeech(true);
      }
    };
    const onVisibility = () => {
      if (document.hidden) cancelAll();
    };

    const timer = window.setTimeout(() => {
      if (document.hidden) return;
      spoken = true;
      speakNow(lesson);
      if (nextFormatted) {
        prefetchText(nextFormatted);
      }
    }, AUTO_SPEAK_DEBOUNCE_MS);

    window.addEventListener('pagehide', cancelAll);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pagehide', cancelAll);
      document.removeEventListener('visibilitychange', onVisibility);
      if (spoken) {
        stopSpeech(true);
      }
    };
  }, [
    lesson,
    position,
    game,
    paused,
    silent,
    canSpeak,
    localVoice,
    prefs.voice,
    prefs.name,
    speakNow,
    stopSpeech,
    prefetchText,
    nextFormatted,
  ]);

  return lesson;
}

export function CoachVoiceButton({ text }: { text?: string }) {
  const { prefs, localVoice, effectiveTier, neuralStatus, speaking, speakNow, stopSpeech } =
    useContext(Context);
  const hasVoice =
    Boolean(localVoice) || (effectiveTier !== 'local' && neuralStatus === 'ready');

  if (!prefs.voice || !text || !hasVoice) return null;

  return (
    <button
      type="button"
      className="coach-voice-btn"
      aria-label={speaking ? 'Stop coach voice' : 'Replay coach voice'}
      title={speaking ? 'Stop coach voice' : 'Replay coach voice'}
      onClick={() => {
        speechRuntime.unlockAudioOnGesture();
        if (speaking) {
          stopSpeech(true);
        } else {
          speakNow(text, { allowWhenDisabled: true });
        }
      }}
    >
      {speaking ? (
        <Square size={12} fill="currentColor" aria-hidden="true" />
      ) : (
        <Volume2 size={14} aria-hidden="true" />
      )}
    </button>
  );
}

export function CoachAvatar() {
  const { prefs } = useContext(Context);
  return prefs.avatar ? (
    <img
      className="coach-avatar"
      alt={prefs.name}
      src={prefs.name === 'Leo' ? portrait : pip}
    />
  ) : null;
}

export function CoachSettings() {
  const {
    prefs,
    change,
    voicePrefs,
    changeVoicePrefs,
    setCoachVoiceId,
    localVoice,
    effectiveTier,
    neuralStatus,
    neuralProgress,
    speakNow,
    clearVoiceCache,
  } = useContext(Context);
  const [clearing, setClearing] = useState(false);

  const selectedVoiceId = voicePrefs.voices[prefs.name];
  const selectedVoiceMeta =
    CURATED_KOKORO_VOICES.find((v) => v.id === selectedVoiceId) ??
    CURATED_KOKORO_VOICES[0];

  const statusText = useMemo(() => {
    if (effectiveTier !== 'local') {
      if (neuralStatus === 'ready') {
        const engineLabel =
          effectiveTier === 'webgpu' ? 'Studio GPU' : 'Local Neural';
        return `${engineLabel} · ${selectedVoiceMeta.label}`;
      }
      if (neuralStatus === 'loading') {
        const pct = Math.round(neuralProgress * 100);
        return localVoice
          ? `Using ${localVoice.name} while downloading (${pct}%)`
          : `No local English voice · Downloading neural voice (${pct}%)`;
      }
    }
    if (localVoice) {
      return `On-device voice · ${localVoice.name}`;
    }
    return 'No local English voice available. Text only.';
  }, [
    effectiveTier,
    neuralStatus,
    neuralProgress,
    localVoice,
    selectedVoiceMeta.label,
  ]);

  return (
    <details className="coach-settings">
      <summary>Coach settings</summary>
      <label>
        Coach
        <select
          value={prefs.name}
          onChange={(e) =>
            change({ name: e.target.value === 'Pip' ? 'Pip' : 'Leo' })
          }
        >
          <option>Leo</option>
          <option>Pip</option>
        </select>
      </label>
      <label>
        Tone
        <select
          value={prefs.tone}
          onChange={(e) =>
            change({
              tone: e.target.value === 'Direct' ? 'Direct' : 'Encouraging',
            })
          }
        >
          <option>Direct</option>
          <option>Encouraging</option>
        </select>
      </label>
      <label>
        Show avatar
        <input
          type="checkbox"
          role="switch"
          checked={prefs.avatar}
          onChange={(e) => change({ avatar: e.target.checked })}
        />
      </label>
      <label>
        Coach voice
        <input
          type="checkbox"
          role="switch"
          checked={prefs.voice}
          onChange={(e) => {
            speechRuntime.unlockAudioOnGesture();
            change({ voice: e.target.checked });
          }}
        />
      </label>
      {prefs.voice && (
        <>
          <div className="coach-voice-row">
            <label htmlFor="coach-voice-select">Voice</label>
            <div className="coach-voice-controls">
              <select
                id="coach-voice-select"
                aria-label="Voice"
                value={selectedVoiceId}
                onChange={(e) =>
                  setCoachVoiceId(prefs.name, e.target.value as KokoroVoiceId)
                }
              >
                {CURATED_KOKORO_VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="coach-preview-btn"
                onClick={() => {
                  speechRuntime.unlockAudioOnGesture();
                  speakNow(
                    'Nf3 develops a piece and prepares O-O.',
                    { allowWhenDisabled: true },
                  );
                }}
              >
                Preview
              </button>
            </div>
          </div>
          <label>
            Quality
            <select
              value={voicePrefs.quality}
              onChange={(e) => {
                speechRuntime.unlockAudioOnGesture();
                const val = e.target.value as VoiceQualityMode;
                changeVoicePrefs({
                  quality:
                    val === 'local' || val === 'neural' ? val : 'auto',
                });
              }}
            >
              <option value="auto">Auto (Recommended)</option>
              <option value="local">Instant (Device)</option>
              <option value="neural">Realistic (Neural)</option>
            </select>
          </label>
          <div className="coach-voice-status">
            <small role="status">{statusText}</small>
            <button
              type="button"
              className="coach-cache-btn"
              disabled={clearing}
              onClick={() => {
                setClearing(true);
                void clearVoiceCache().finally(() => setClearing(false));
              }}
            >
              Clear cache
            </button>
          </div>
        </>
      )}
    </details>
  );
}
