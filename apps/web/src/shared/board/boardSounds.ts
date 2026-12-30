import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { Chess } from 'chess.js';
import {
  isSynthCue,
  playSynthCue,
  type SoundPlayOptions,
  type SynthCue,
} from './soundSynth';

export type { SoundPlayOptions, SynthCue };

const preference = 'openchess-board-sounds';
const clips = [
  'move',
  'capture',
  'slide',
  'start',
  'check',
  'promote',
  'game-end',
] as const;
const unlockGestures = ['pointerup', 'click', 'keydown'] as const;
const MAX_CONCURRENT_VOICES = 4;
const SAME_CUE_DEDUPE_MS = 35;

export type Mp3Clip = (typeof clips)[number];
export type SoundCue = Mp3Clip | 'move-opponent' | 'game-draw' | SynthCue;

export interface MoveSoundOptions {
  side?: 'self' | 'opponent';
  outcome?: 'win' | 'lose' | 'draw';
}

export interface BoardSoundsApi {
  play: (cue: SoundCue, options?: SoundPlayOptions) => void;
  playMove: (
    san: string | null,
    fen: string,
    finished?: boolean,
    options?: MoveSoundOptions,
  ) => void;
  stop: () => void;
}

// chess.js supplies canonical SAN for both imported and played moves.
export function resolveMoveSoundCue(
  san: string,
  fen: string,
  finished: boolean,
  options?: MoveSoundOptions,
): SoundCue {
  if (finished || san.endsWith('#') || new Chess(fen).isGameOver()) {
    if (options?.outcome === 'win') return 'game-win';
    if (options?.outcome === 'lose') return 'game-lose';
    return 'game-end';
  }
  if (san.includes('=')) return 'promote';
  if (san.endsWith('+')) return 'check';
  if (san.startsWith('O-O')) return 'slide';
  if (san.includes('x')) return 'capture';
  return options?.side === 'opponent' ? 'move-opponent' : 'move';
}

function readPreference() {
  try {
    return localStorage.getItem(preference) === 'on';
  } catch {
    return false;
  }
}

export function useBoardSounds() {
  const [enabled, setEnabled] = useState(readPreference);
  const allowed = useRef(enabled);
  const audio = useRef<AudioContext>(null);
  const resume = useRef<Promise<void>>(undefined);
  const buffers = useRef(new Map<Mp3Clip, Promise<AudioBuffer | undefined>>());
  const activeVoices = useRef(new Set<AudioScheduledSourceNode>());
  const lastCueAt = useRef(new Map<string, number>());
  const stopEpoch = useRef(0);
  const unlockAttached = useRef(false);
  const stateListener = useRef<(() => void) | null>(null);
  const activateRef = useRef<(event?: Event) => void>(() => {});

  const registerVoice = useCallback((node: AudioScheduledSourceNode) => {
    const pool = activeVoices.current;
    while (pool.size >= MAX_CONCURRENT_VOICES) {
      const oldest = pool.values().next().value;
      if (!oldest) break;
      pool.delete(oldest);
      try {
        oldest.stop();
      } catch {
        /* Ignore already-stopped voices. */
      }
    }
    pool.add(node);
    const prevEnded = node.onended;
    node.onended = (event) => {
      pool.delete(node);
      if (typeof prevEnded === 'function') {
        prevEnded.call(node, event);
      }
    };
  }, []);

  const stop = useCallback(() => {
    stopEpoch.current++;
    lastCueAt.current.clear();
    const voices = [...activeVoices.current];
    activeVoices.current.clear();
    for (const voice of voices) {
      try {
        voice.stop();
      } catch {
        /* Ignore already-stopped voices. */
      }
    }
  }, []);

  const detachUnlock = useCallback(() => {
    if (!unlockAttached.current) return;
    unlockAttached.current = false;
    for (const event of unlockGestures) {
      window.removeEventListener(event, activateRef.current, true);
    }
  }, []);

  const attachUnlock = useCallback(() => {
    if (unlockAttached.current || !allowed.current) return;
    unlockAttached.current = true;
    for (const event of unlockGestures) {
      window.addEventListener(event, activateRef.current, true);
    }
  }, []);

  const syncUnlockListeners = useCallback(() => {
    const context = audio.current;
    if (
      allowed.current &&
      context?.state === 'running' &&
      buffers.current.size === clips.length
    ) {
      detachUnlock();
    } else if (allowed.current) {
      attachUnlock();
    }
  }, [attachUnlock, detachUnlock]);

  const activate = useCallback(
    (event?: Event) => {
      if (
        typeof AudioContext === 'undefined' ||
        (event &&
          (!event.isTrusted || navigator.userActivation?.isActive === false)) ||
        (event?.target instanceof Element &&
          event.target.closest('[data-board-sounds-toggle]'))
      )
        return;
      try {
        let context = audio.current;
        if (!context) {
          context = new AudioContext();
          audio.current = context;
          const onStateChange = () => {
            if (!allowed.current) return;
            if (context && context.state !== 'running') {
              attachUnlock();
            } else {
              syncUnlockListeners();
            }
          };
          stateListener.current = onStateChange;
          context.addEventListener('statechange', onStateChange);
        }
        if (context.state !== 'running') {
          const pending = context
            .resume()
            .catch(() => {})
            .finally(() => {
              if (resume.current === pending) resume.current = undefined;
              syncUnlockListeners();
            });
          resume.current = pending;
        }
        for (const clip of clips) {
          if (buffers.current.has(clip)) continue;
          const buffer = fetch(
            import.meta.env.BASE_URL + 'sounds/' + clip + '.mp3',
          )
            .then((response) => {
              if (!response.ok) throw new Error('Board sound unavailable');
              return response.arrayBuffer();
            })
            .then((data) => context.decodeAudioData(data))
            .catch(() => {
              if (buffers.current.get(clip) === buffer) {
                buffers.current.delete(clip);
                if (allowed.current) attachUnlock();
              }
              return undefined;
            });
          buffers.current.set(clip, buffer);
        }
        syncUnlockListeners();
      } catch {
        // Board actions still work if audio is unavailable.
      }
    },
    [attachUnlock, syncUnlockListeners],
  );

  useLayoutEffect(() => {
    activateRef.current = activate;
  }, [activate]);

  useEffect(() => {
    if (!enabled) {
      detachUnlock();
      return;
    }
    syncUnlockListeners();
    window.addEventListener('pagehide', stop);
    document.addEventListener('visibilitychange', stop);
    return () => {
      detachUnlock();
      window.removeEventListener('pagehide', stop);
      document.removeEventListener('visibilitychange', stop);
    };
  }, [enabled, detachUnlock, syncUnlockListeners, stop]);

  useEffect(
    () => () => {
      detachUnlock();
      stop();
      if (audio.current && stateListener.current) {
        audio.current.removeEventListener('statechange', stateListener.current);
        stateListener.current = null;
      }
      void audio.current?.close().catch(() => {});
      audio.current = null;
      resume.current = undefined;
      buffers.current.clear();
    },
    [detachUnlock, stop],
  );

  const play = useCallback(
    (cue: SoundCue, options?: SoundPlayOptions) => {
      if (!allowed.current || document.hidden) return;
      const context = audio.current;
      if (!context) return;

      const requestedAt = performance.now();
      const dedupeKey = `${cue}:${options?.pitchStep ?? ''}:${options?.variant ?? ''}`;
      const prevAt = lastCueAt.current.get(dedupeKey);
      if (prevAt !== undefined && requestedAt - prevAt < SAME_CUE_DEDUPE_MS) {
        return;
      }
      lastCueAt.current.set(dedupeKey, requestedAt);

      const epoch = stopEpoch.current;

      if (isSynthCue(cue)) {
        const launchSynth = () => {
          if (
            !allowed.current ||
            document.hidden ||
            context.state !== 'running' ||
            stopEpoch.current !== epoch ||
            performance.now() - requestedAt > 400
          ) {
            return;
          }
          const voices = playSynthCue(context, cue, options);
          for (const voice of voices) registerVoice(voice);
        };
        if (context.state === 'running' && !resume.current) {
          launchSynth();
        } else {
          void Promise.resolve(resume.current)
            .then(launchSynth)
            .catch(() => {});
        }
        return;
      }

      const clip: Mp3Clip =
        cue === 'move-opponent'
          ? 'move'
          : cue === 'game-draw'
            ? 'game-end'
            : cue;
      const buffer = buffers.current.get(clip);
      if (!buffer) return;

      const playbackRate = cue === 'move-opponent' ? 0.88 : 1;
      const volume = cue === 'move-opponent' ? 0.36 : 0.45;

      void Promise.all([buffer, resume.current])
        .then(([decoded]) => {
          if (
            !decoded ||
            !allowed.current ||
            document.hidden ||
            context.state !== 'running' ||
            stopEpoch.current !== epoch ||
            performance.now() - requestedAt > 400
          ) {
            return;
          }

          const node = context.createBufferSource();
          const gain = context.createGain();
          node.buffer = decoded;
          if (playbackRate !== 1 && node.playbackRate) {
            node.playbackRate.value = playbackRate;
          }
          gain.gain.value = volume;
          node.connect(gain).connect(context.destination);
          node.onended = () => {
            try {
              node.disconnect();
              gain.disconnect();
            } catch {
              /* Ignore disconnect errors on closed contexts. */
            }
          };
          registerVoice(node);
          node.start();
        })
        .catch(() => {});
    },
    [registerVoice],
  );

  const playMoveSound = useCallback(
    (
      san: string | null,
      fen: string,
      finished = false,
      options?: MoveSoundOptions,
    ) => {
      if (san && allowed.current) {
        play(resolveMoveSoundCue(san, fen, finished, options));
      }
    },
    [play],
  );

  function toggle() {
    const next = !enabled;
    allowed.current = next;
    setEnabled(next);
    if (next) activate();
    else stop();
    try {
      localStorage.setItem(preference, next ? 'on' : 'off');
    } catch {
      // The setting still applies to this session.
    }
  }

  return { enabled, toggle, play, playMove: playMoveSound, stop };
}
