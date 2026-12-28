import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Square, Volume2, VolumeX } from 'lucide-react';
import portrait from './coach.svg';
import pip from './pip.svg';
import './coach.css';
import { makeAudioCacheKey, sharedAudioCache } from './audioCache';
import { normalizeChessSpeech, streamingChunks } from './chessSpeech';
import {
  ENGINE_LABEL,
  detectDeviceProfile,
  evaluateDeviceProfile,
  formatMegabytes,
  neuralDownloadBytes,
  resolveEffectiveTier,
  type DeviceProfile,
  type VoiceTier,
} from './deviceProfile';
import {
  NeuralUnavailableError,
  neuralVoiceClient,
  type NeuralSnapshot,
} from './neuralVoiceClient';
import {
  evaluateNeuralLatency,
  speechRuntime,
  validatePcm,
  type PlaybackState,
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
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  return evaluateDeviceProfile({
    userAgent: nav?.userAgent ?? '',
    platform: nav?.platform ?? '',
    maxTouchPoints: nav?.maxTouchPoints ?? 0,
    saveData: false,
    onLine: nav ? nav.onLine !== false : true,
    hasWebGpu: false,
  });
}

function tonePrefix(prefs: Preferences): string {
  if (prefs.tone !== 'Encouraging') return '';
  return prefs.name === 'Pip'
    ? 'Take your time. '
    : 'Let’s work through this together. ';
}

/** What the player reads. Never contains the spoken-only headline. */
function formatLesson(
  text: string | undefined,
  prefs: Preferences,
): string | undefined {
  return text ? tonePrefix(prefs) + text : undefined;
}

/**
 * What the coach says: the verdict headline (like a spoken move label) comes
 * after the tone opener and before the explanation. Display text is untouched.
 */
function composeSpoken(
  lesson: string,
  headline: string | undefined,
  prefs: Preferences,
): string {
  if (!headline) return lesson;
  const prefix = tonePrefix(prefs);
  const body =
    prefix && lesson.startsWith(prefix) ? lesson.slice(prefix.length) : lesson;
  const lead = /[.!?]$/.test(headline) ? headline : headline + '.';
  return `${prefix}${lead} ${body}`;
}

type CoachContextValue = {
  prefs: Preferences;
  change: (update: Partial<Preferences>) => void;
  voicePrefs: VoicePreferences;
  changeVoicePrefs: (update: Partial<VoicePreferences>) => void;
  setCoachVoiceId: (coach: CoachName, voiceId: KokoroVoiceId) => void;
  localVoice?: SpeechSynthesisVoice;
  effectiveTier: VoiceTier;
  neural: NeuralSnapshot;
  playback: PlaybackState;
  paused: boolean;
  game: string;
  engineBusy: boolean;
  speakNow: (text: string, options?: { allowWhenDisabled?: boolean }) => void;
  stopSpeech: (cancelSynth?: boolean) => void;
  prefetchText: (text: string | undefined) => void;
  clearVoiceCache: () => Promise<void>;
  /** Marks text the 1-tap button already spoke so auto-speech skips it once. */
  markManualSpeech: (text: string) => void;
  consumeManualSpeech: (text: string) => boolean;
};

const idleNeural: NeuralSnapshot = {
  status: 'idle',
  progress: 0,
  engine: null,
};

const Context = createContext<CoachContextValue>({
  prefs: { name: 'Leo', tone: 'Direct', avatar: true, voice: false },
  change: () => {},
  voicePrefs: readVoicePreferences(),
  changeVoicePrefs: () => {},
  setCoachVoiceId: () => {},
  effectiveTier: 'local',
  neural: idleNeural,
  playback: 'idle',
  paused: true,
  game: '',
  engineBusy: false,
  speakNow: () => {},
  stopSpeech: () => {},
  prefetchText: () => {},
  clearVoiceCache: async () => {},
  markManualSpeech: () => {},
  consumeManualSpeech: () => false,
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
  const [voicePrefs, setVoicePrefs] =
    useState<VoicePreferences>(readVoicePreferences);
  const [localVoice, setLocalVoice] = useState<SpeechSynthesisVoice>();
  const [profile, setProfile] = useState<DeviceProfile>(initialDeviceProfile);
  const [neural, setNeural] = useState<NeuralSnapshot>(idleNeural);
  const [playback, setPlayback] = useState<PlaybackState>('idle');
  const [retry, setRetry] = useState(0);

  const prefsRef = useRef(prefs);
  const voicePrefsRef = useRef(voicePrefs);
  const localVoiceRef = useRef(localVoice);
  const engineBusyRef = useRef(engineBusy);
  const manualRef = useRef<string | null>(null);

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

  useEffect(() => {
    prefsRef.current = prefs;
    voicePrefsRef.current = voicePrefs;
    localVoiceRef.current = localVoice;
    engineBusyRef.current = engineBusy;
    effectiveTierRef.current = effectiveTier;
  }, [prefs, voicePrefs, localVoice, engineBusy, effectiveTier]);

  useEffect(() => speechRuntime.subscribe(setPlayback), []);
  useEffect(() => neuralVoiceClient.subscribe(setNeural), []);
  useEffect(() => {
    let active = true;
    void detectDeviceProfile(voicePrefs.downgradedTo).then((detected) => {
      if (active) setProfile(detected);
    });
    const refresh = () => {
      void detectDeviceProfile(voicePrefsRef.current.downgradedTo).then(
        (detected) => {
          if (active) setProfile(detected);
        },
      );
    };
    const onOnline = () => {
      refresh();
      setRetry((n) => n + 1);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', refresh);
    return () => {
      active = false;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', refresh);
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

  /** Persists a device-capability finding so later sessions start on a faster tier. */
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

  // Background-prepare the neural voice only while Coach Voice is ON and the
  // resolved tier is neural (never auto-downloads on saveData / iOS Safari).
  // Weights and the WASM heap are released as soon as it is no longer needed.
  useEffect(() => {
    if (!prefs.voice || effectiveTier === 'local') {
      neuralVoiceClient.dispose();
      return;
    }
    if (neuralVoiceClient.isReadyFor(effectiveTier)) return;
    let cancelled = false;
    neuralVoiceClient.init(effectiveTier).catch((err: unknown) => {
      if (cancelled || err instanceof NeuralUnavailableError) return;
      // A failed WebGPU start is a device capability finding (bad adapter or
      // driver). Network and cache failures are not, and retry on `online`.
      if (effectiveTier === 'webgpu' && navigator.onLine !== false) {
        recordDowngrade(
          'webgpu',
          err instanceof Error ? err.message : 'WebGPU voice failed to start',
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [prefs.voice, effectiveTier, recordDowngrade, retry]);

  // Pause neural synthesis immediately while Stockfish is active.
  useEffect(() => {
    if (engineBusy) neuralVoiceClient.cancel();
  }, [engineBusy]);

  const stopSpeech = useCallback((cancelSynth = true) => {
    neuralVoiceClient.cancel();
    speechRuntime.cancel(cancelSynth);
  }, []);

  useEffect(() => {
    const stop = () => stopSpeech(true);
    return () => stop();
  }, [stopSpeech]);

  const speakNow = useCallback(
    (rawText: string, options?: { allowWhenDisabled?: boolean }) => {
      const currentPrefs = prefsRef.current;
      if (!rawText) return;
      if (!currentPrefs.voice && !options?.allowWhenDisabled) return;

      const spoken = normalizeChessSpeech(rawText);
      if (!spoken) return;

      const tier = effectiveTierRef.current;
      const voiceId = voicePrefsRef.current.voices[currentPrefs.name];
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

      const engine = neuralVoiceClient.getEngine();
      const chunks = streamingChunks(spoken);
      if (!engine || chunks.length === 0) return;

      const token = speechRuntime.beginSpeech(false);
      neuralVoiceClient.cancel();
      speechRuntime.setGenerating(token, true);

      // Chunks already rendered (replay / prefetch) start immediately.
      let scheduled = 0;
      while (scheduled < chunks.length) {
        const hit = sharedAudioCache.get(
          makeAudioCacheKey(engine, voiceId, chunks[scheduled]),
        );
        if (!hit) break;
        speechRuntime.enqueuePcm(hit.pcm, hit.sampleRate, token);
        scheduled += 1;
      }
      const remaining = chunks.slice(scheduled);
      if (remaining.length === 0) {
        speechRuntime.finishStream(token);
        return;
      }

      let received = 0;
      let failed = false;
      const fail = (reason: string, persist: boolean) => {
        if (failed || speechRuntime.currentToken() !== token) return;
        failed = true;
        neuralVoiceClient.cancel();
        if (persist) recordDowngrade(tier, reason);
        speechRuntime.setGenerating(token, false);
        // Finish what already streamed, then say the rest on the device voice.
        const rest = remaining.slice(received).join(' ');
        const local = localVoiceRef.current;
        if (local && rest) {
          speechRuntime.whenDrained(token, () =>
            speechRuntime.speakLocal(rest, local, rate, token),
          );
        } else {
          speechRuntime.finishStream(token);
        }
      };

      neuralVoiceClient.speak(remaining, voiceId, rate, token, {
        onChunk: (event) => {
          if (failed || speechRuntime.currentToken() !== token) return;
          const check = validatePcm(event.pcm);
          if (!check.ok) {
            fail(check.reason ?? 'Invalid PCM output', true);
            return;
          }
          const slow = evaluateNeuralLatency({
            elapsedMs: event.elapsedMs,
            audioSeconds: event.pcm.length / event.sampleRate,
            isFirstChunk: scheduled === 0 && event.chunkIndex === 0,
          });
          if (slow) recordDowngrade(tier, slow);
          sharedAudioCache.set(
            makeAudioCacheKey(engine, voiceId, event.chunkText),
            { pcm: event.pcm, sampleRate: event.sampleRate },
          );
          received += 1;
          speechRuntime.enqueuePcm(event.pcm, event.sampleRate, token);
        },
        onDone: () => {
          if (!failed) speechRuntime.finishStream(token);
        },
        onError: (message) => fail(message, false),
      });
    },
    [recordDowngrade],
  );

  const prefetchText = useCallback((rawText: string | undefined) => {
    if (!rawText || !prefsRef.current.voice || engineBusyRef.current) return;
    const tier = effectiveTierRef.current;
    if (tier === 'local' || !neuralVoiceClient.isReadyFor(tier)) return;
    const spoken = normalizeChessSpeech(rawText);
    if (!spoken) return;
    const chunks = streamingChunks(spoken);
    if (chunks.length === 0) return;
    const currentPrefs = prefsRef.current;
    const voiceId = voicePrefsRef.current.voices[currentPrefs.name];
    const rate = currentPrefs.name === 'Leo' ? 0.95 : 1.05;
    neuralVoiceClient.prefetch(chunks, voiceId, rate);
  }, []);

  const clearVoiceCache = useCallback(async () => {
    stopSpeech(false);
    await neuralVoiceClient.deleteCache();
    setVoicePrefs(clearVoiceDowngradeQuirk());
    setRetry((n) => n + 1);
  }, [stopSpeech]);

  const markManualSpeech = useCallback((text: string) => {
    manualRef.current = text;
  }, []);
  const consumeManualSpeech = useCallback((text: string) => {
    if (manualRef.current !== text) return false;
    manualRef.current = null;
    return true;
  }, []);

  const value = useMemo<CoachContextValue>(
    () => ({
      prefs,
      change,
      voicePrefs,
      changeVoicePrefs,
      setCoachVoiceId,
      localVoice,
      effectiveTier,
      neural,
      playback,
      paused,
      game,
      engineBusy,
      speakNow,
      stopSpeech,
      prefetchText,
      clearVoiceCache,
      markManualSpeech,
      consumeManualSpeech,
    }),
    [
      prefs,
      change,
      voicePrefs,
      changeVoicePrefs,
      setCoachVoiceId,
      localVoice,
      effectiveTier,
      neural,
      playback,
      paused,
      game,
      engineBusy,
      speakNow,
      stopSpeech,
      prefetchText,
      clearVoiceCache,
      markManualSpeech,
      consumeManualSpeech,
    ],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useLesson(
  text: string | undefined,
  position: string,
  silent = false,
  nextLessonText?: string,
  headline?: string,
) {
  const {
    prefs,
    localVoice,
    effectiveTier,
    neural,
    paused,
    game,
    engineBusy,
    speakNow,
    stopSpeech,
    prefetchText,
    consumeManualSpeech,
  } = useContext(Context);
  const lesson = formatLesson(text, prefs);
  const spoken = lesson ? composeSpoken(lesson, headline, prefs) : undefined;
  const nextSpoken = formatLesson(nextLessonText, prefs);

  const canSpeak =
    Boolean(localVoice) ||
    (effectiveTier !== 'local' && neural.status === 'ready' && !engineBusy);

  useEffect(() => {
    if (
      !prefs.voice ||
      !canSpeak ||
      !spoken ||
      paused ||
      silent ||
      document.hidden
    ) {
      return;
    }

    let started = false;
    let timer = 0;
    const cancelAll = () => {
      window.clearTimeout(timer);
      if (started) stopSpeech(true);
    };
    const onVisibility = () => {
      if (document.hidden) cancelAll();
    };

    timer = window.setTimeout(() => {
      if (document.hidden) return;
      started = true;
      // The 1-tap button already spoke this exact line a moment ago.
      if (!consumeManualSpeech(spoken)) speakNow(spoken);
    }, AUTO_SPEAK_DEBOUNCE_MS);

    window.addEventListener('pagehide', cancelAll);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', cancelAll);
      document.removeEventListener('visibilitychange', onVisibility);
      cancelAll();
    };
  }, [
    spoken,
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
    consumeManualSpeech,
  ]);

  // Low-priority fill of the next move's audio once the current line settles.
  // Kept separate so a late-arriving next lesson never interrupts speech.
  useEffect(() => {
    if (!prefs.voice || !nextSpoken || paused || silent) return;
    const timer = window.setTimeout(() => prefetchText(nextSpoken), 800);
    return () => window.clearTimeout(timer);
  }, [prefs.voice, nextSpoken, position, paused, silent, prefetchText]);

  return lesson;
}

/**
 * Chess.com-style 1-tap coach voice control. Always present on the coach
 * bubble: first tap turns the voice on and speaks the line, later taps replay
 * or stop. Fixed 24px so it can never move the board.
 */
export function CoachVoiceButton({
  text,
  headline,
}: {
  text?: string;
  headline?: string;
}) {
  const {
    prefs,
    change,
    effectiveTier,
    neural,
    playback,
    speakNow,
    stopSpeech,
    markManualSpeech,
  } = useContext(Context);
  const hasSynth = typeof window !== 'undefined' && 'speechSynthesis' in window;
  if (!text || (!hasSynth && effectiveTier === 'local')) return null;

  const busy = playback !== 'idle';
  const label = busy
    ? 'Stop coach voice'
    : prefs.voice
      ? 'Replay coach voice'
      : 'Enable coach voice';
  const downloading =
    prefs.voice && effectiveTier !== 'local' && neural.status === 'loading';

  return (
    <button
      type="button"
      className="coach-voice-btn"
      data-state={playback}
      data-off={!prefs.voice}
      data-downloading={downloading}
      aria-label={label}
      title={label}
      onClick={() => {
        speechRuntime.unlockAudioOnGesture();
        if (busy) {
          stopSpeech(true);
          return;
        }
        const spoken = composeSpoken(text, headline, prefs);
        if (!prefs.voice) {
          markManualSpeech(spoken);
          change({ voice: true });
        }
        speakNow(spoken, { allowWhenDisabled: true });
      }}
    >
      {playback === 'generating' ? (
        <Loader2 className="coach-voice-spin" size={14} aria-hidden="true" />
      ) : playback === 'speaking' ? (
        <>
          <span className="coach-voice-bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <Square
            className="coach-voice-stop"
            size={10}
            fill="currentColor"
            aria-hidden="true"
          />
        </>
      ) : prefs.voice ? (
        <Volume2 size={14} aria-hidden="true" />
      ) : (
        <VolumeX size={14} aria-hidden="true" />
      )}
    </button>
  );
}

function CoachQuickMenu({
  anchor,
  onClose,
}: {
  anchor: DOMRect;
  onClose: () => void;
}) {
  const { prefs, change } = useContext(Context);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);

  const width = 212;
  const left = Math.max(
    8,
    Math.min(anchor.left, window.innerWidth - width - 8),
  );
  const above = anchor.top > window.innerHeight / 2;
  const style = above
    ? { left, bottom: window.innerHeight - anchor.top + 8, width }
    : { left, top: anchor.bottom + 8, width };

  return createPortal(
    <div
      ref={ref}
      className="coach-quick"
      role="group"
      aria-label="Coach quick settings"
      style={style}
    >
      <div className="coach-quick-row" role="group" aria-label="Choose coach">
        {(['Leo', 'Pip'] as const).map((name) => (
          <button
            key={name}
            type="button"
            className="coach-quick-pill"
            aria-pressed={prefs.name === name}
            onClick={() => change({ name })}
          >
            {name}
          </button>
        ))}
      </div>
      <label className="coach-quick-row">
        Auto-speak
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
    </div>,
    document.body,
  );
}

export function CoachAvatar({
  interactive = false,
}: {
  interactive?: boolean;
}) {
  const { prefs, playback } = useContext(Context);
  const ref = useRef<HTMLImageElement>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const close = useCallback(() => setAnchor(null), []);
  if (!prefs.avatar) return null;

  const open = () => {
    const rect = ref.current?.getBoundingClientRect();
    if (rect) setAnchor((current) => (current ? null : rect));
  };
  const props = interactive
    ? {
        role: 'button' as const,
        tabIndex: 0,
        'aria-haspopup': 'true' as const,
        'aria-expanded': anchor !== null,
        'data-interactive': 'true',
        onClick: open,
        onKeyDown: (event: ReactKeyboardEvent) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            open();
          }
        },
      }
    : {};

  return (
    <>
      <img
        ref={ref}
        className="coach-avatar"
        alt={prefs.name}
        src={prefs.name === 'Leo' ? portrait : pip}
        data-speaking={playback === 'speaking'}
        {...props}
      />
      {anchor && <CoachQuickMenu anchor={anchor} onClose={close} />}
    </>
  );
}

export function formatVoiceStatusText(
  effectiveTier: VoiceTier,
  neural: NeuralSnapshot,
  localVoice: SpeechSynthesisVoice | undefined,
  voiceLabel: string,
): string {
  const device = localVoice
    ? `On-device voice · ${localVoice.name}`
    : 'No local English voice available. Text only.';
  if (effectiveTier === 'local') return device;
  const size = formatMegabytes(neuralDownloadBytes(effectiveTier));
  if (neural.status === 'ready' && neural.engine) {
    return `${ENGINE_LABEL[neural.engine]} · ${voiceLabel}`;
  }
  if (neural.status === 'loading') {
    const pct = Math.round(neural.progress * 100);
    return localVoice
      ? `Using ${localVoice.name} while downloading ${size} voice (${pct}%)`
      : `No local English voice · downloading ${size} voice (${pct}%)`;
  }
  return device;
}

export function useCoachPreferences() {
  const {
    prefs,
    change,
    localVoice,
    voicePrefs,
    changeVoicePrefs,
    setCoachVoiceId,
    effectiveTier,
    neural,
    speakNow,
    clearVoiceCache,
  } = useContext(Context);
  const selectedVoiceId = voicePrefs.voices[prefs.name];
  const selectedVoiceMeta =
    CURATED_KOKORO_VOICES.find((v) => v.id === selectedVoiceId) ??
    CURATED_KOKORO_VOICES[0];
  const statusText = useMemo(
    () =>
      formatVoiceStatusText(
        effectiveTier,
        neural,
        localVoice,
        selectedVoiceMeta.label,
      ),
    [effectiveTier, neural, localVoice, selectedVoiceMeta.label],
  );
  return {
    prefs,
    change,
    voice: localVoice,
    voicePrefs,
    changeVoicePrefs,
    setCoachVoiceId,
    effectiveTier,
    neural,
    statusText,
    speakNow,
    clearVoiceCache,
    unlockAudio: () => speechRuntime.unlockAudioOnGesture(),
  };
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
    neural,
    speakNow,
    clearVoiceCache,
  } = useContext(Context);
  const [clearing, setClearing] = useState(false);

  const selectedVoiceId = voicePrefs.voices[prefs.name];
  const selectedVoiceMeta =
    CURATED_KOKORO_VOICES.find((v) => v.id === selectedVoiceId) ??
    CURATED_KOKORO_VOICES[0];

  const statusText = useMemo(
    () =>
      formatVoiceStatusText(
        effectiveTier,
        neural,
        localVoice,
        selectedVoiceMeta.label,
      ),
    [effectiveTier, neural, localVoice, selectedVoiceMeta.label],
  );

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
                  speakNow('Nf3 develops a piece and prepares O-O.', {
                    allowWhenDisabled: true,
                  });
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
                  quality: val === 'local' || val === 'neural' ? val : 'auto',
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
