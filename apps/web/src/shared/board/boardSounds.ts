import { useCallback, useEffect, useRef, useState } from 'react';

import { Chess } from 'chess.js';

const preference = 'openchess-board-sounds';
const clips = ['move', 'capture', 'slide', 'start', 'check', 'promote', 'game-end'] as const;
type Clip = (typeof clips)[number];

// chess.js supplies canonical SAN for both imported and played moves.
function moveSound(san: string, fen: string, finished: boolean): Exclude<Clip, 'start'> {
  if (finished || san.endsWith('#') || new Chess(fen).isGameOver()) return 'game-end';
  if (san.includes('=')) return 'promote';
  if (san.endsWith('+')) return 'check';
  if (san.startsWith('O-O')) return 'slide';
  return san.includes('x') ? 'capture' : 'move';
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
  const buffers = useRef(new Map<Clip, Promise<AudioBuffer | undefined>>());
  const source = useRef<AudioBufferSourceNode>(null);
  const latest = useRef(0);

  const stop = useCallback(() => {
    latest.current++;
    source.current?.stop();
    source.current = null;
  }, []);

  const activate = useCallback((event?: Event) => {
    if (
      typeof AudioContext === 'undefined' ||
      (event && (!event.isTrusted || navigator.userActivation?.isActive === false)) ||
      (event?.target instanceof Element && event.target.closest('[data-board-sounds-toggle]'))
    ) return;
    try {
      const context = (audio.current ??= new AudioContext());
      if (context.state !== 'running') {
        const pending = context.resume().catch(() => {}).finally(() => {
          if (resume.current === pending) resume.current = undefined;
        });
        resume.current = pending;
      }
      for (const clip of clips) {
        if (buffers.current.has(clip)) continue;
        const buffer = fetch(import.meta.env.BASE_URL + 'sounds/' + clip + '.mp3')
          .then((response) => {
            if (!response.ok) throw new Error('Board sound unavailable');
            return response.arrayBuffer();
          })
          .then((data) => context.decodeAudioData(data))
          .catch(() => {
            if (buffers.current.get(clip) === buffer) buffers.current.delete(clip);
            return undefined;
          });
        buffers.current.set(clip, buffer);
      }
    } catch {
      // Board actions still work if audio is unavailable.
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const gestures = ['pointerup', 'click', 'keydown'] as const;
    for (const event of gestures) window.addEventListener(event, activate, true);
    window.addEventListener('pagehide', stop);
    document.addEventListener('visibilitychange', stop);
    return () => {
      for (const event of gestures) window.removeEventListener(event, activate, true);
      window.removeEventListener('pagehide', stop);
      document.removeEventListener('visibilitychange', stop);
    };
  }, [enabled, activate, stop]);

  useEffect(() => () => {
    stop();
    void audio.current?.close().catch(() => {});
    audio.current = null;
    resume.current = undefined;
    buffers.current.clear();
  }, [stop]);

  const play = useCallback((clip: Clip) => {
    if (!allowed.current || document.hidden) return;
    const context = audio.current;
    const buffer = buffers.current.get(clip);
    if (!context || !buffer) return;

    stop();
    const request = latest.current;
    const requestedAt = performance.now();
    void Promise.all([buffer, resume.current]).then(([decoded]) => {
      if (
        !decoded ||
        context.state !== 'running' ||
        latest.current !== request ||
        performance.now() - requestedAt > 400
      ) return;

      const node = context.createBufferSource();
      const gain = context.createGain();
      node.buffer = decoded;
      gain.gain.value = 0.45;
      node.connect(gain).connect(context.destination);
      node.onended = () => {
        node.disconnect();
        gain.disconnect();
        if (source.current === node) source.current = null;
      };
      node.start();
      source.current = node;
    }).catch(() => {});
  }, [stop]);

  const playMoveSound = useCallback((san: string | null, fen: string, finished = false) => {
    if (san && allowed.current) play(moveSound(san, fen, finished));
  }, [play]);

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
