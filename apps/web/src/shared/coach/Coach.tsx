import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import portrait from './coach.svg';
import pip from './pip.svg';
import './coach.css';

const key = 'openchess-coach';
type Preferences = {
  name: 'Leo' | 'Pip';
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

const Context = createContext<{
  prefs: Preferences;
  change: (update: Partial<Preferences>) => void;
  voice?: SpeechSynthesisVoice;
  paused: boolean;
  game: string;
}>({
  prefs: { name: 'Leo', tone: 'Direct', avatar: true, voice: false },
  change: () => {},
  paused: true,
  game: '',
});

export function CoachProvider({
  children,
  paused,
  game,
}: {
  children: ReactNode;
  paused: boolean;
  game: string;
}) {
  const [prefs, set] = useState(read);
  const [voice, setVoice] = useState<SpeechSynthesisVoice>();
  const change = useCallback((update: Partial<Preferences>) => {
    set((previous) => {
      const next = { ...previous, ...update };
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* Session only. */
      }
      return next;
    });
  }, []);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) return;
    function refresh() {
      try {
        const local = synth
          .getVoices()
          .filter((v) => v.localService && /^en(-|$)/i.test(v.lang));
        const next = prefs.name === 'Pip' ? (local[1] ?? local[0]) : local[0];
        setVoice((previous) =>
          previous &&
          next &&
          previous.voiceURI === next.voiceURI &&
          previous.lang === next.lang &&
          previous.name === next.name
            ? previous
            : next,
        );
      } catch {
        setVoice(undefined);
      }
    }
    refresh();
    synth.addEventListener('voiceschanged', refresh);
    return () => synth.removeEventListener('voiceschanged', refresh);
  }, [prefs.name]);
  const value = useMemo(
    () => ({ prefs, change, voice, paused, game }),
    [prefs, change, voice, paused, game],
  );
  return (
    <Context.Provider value={value}>
      {children}
    </Context.Provider>
  );
}

export function useLesson(
  text: string | undefined,
  position: string,
  silent = false,
) {
  const { prefs, voice, paused, game } = useContext(Context);
  const lesson =
    text && prefs.tone === 'Encouraging'
      ? (prefs.name === 'Pip'
          ? 'Take your time. '
          : 'Let’s work through this together. ') + text
      : text;
  useEffect(() => {
    if (
      !prefs.voice ||
      !voice ||
      !lesson ||
      paused ||
      silent ||
      document.hidden
    )
      return;
    const synth = window.speechSynthesis;
    const stop = () => synth.cancel();
    const onVisibility = () => {
      if (document.hidden) stop();
    };
    try {
      const line = new SpeechSynthesisUtterance(lesson);
      line.voice = voice;
      line.lang = voice.lang;
      line.rate = prefs.name === 'Leo' ? 0.95 : 1.05;
      synth.speak(line);
    } catch {
      return;
    }
    window.addEventListener('pagehide', stop);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', stop);
      document.removeEventListener('visibilitychange', onVisibility);
      stop();
    };
  }, [lesson, position, game, paused, silent, voice, prefs.voice, prefs.name]);
  return lesson;
}

export function useCoachPreferences() {
  const { prefs, change, voice } = useContext(Context);
  return { prefs, change, voice };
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
  const { prefs, change, voice } = useContext(Context);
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
        Coach voice (Experimental)
        <input
          type="checkbox"
          role="switch"
          checked={prefs.voice}
          onChange={(e) => change({ voice: e.target.checked })}
        />
      </label>
      {prefs.voice && (
        <small role="status">
          {voice
            ? 'On-device voice · ' + voice.name
            : 'No local English voice available. Text only.'}
        </small>
      )}
    </details>
  );
}
