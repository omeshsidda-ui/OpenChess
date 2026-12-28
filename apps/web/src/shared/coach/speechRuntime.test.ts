import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { speechRuntime } from './speechRuntime';

class FakeSource {
  buffer: { duration: number } | null = null;
  onended: (() => void) | null = null;
  startedAt: number | null = null;
  stopped = false;
  connect() {}
  disconnect() {}
  start(at: number) {
    this.startedAt = at;
  }
  stop() {
    this.stopped = true;
  }
  end() {
    this.onended?.();
  }
}

let sources: FakeSource[] = [];
let now = 0;

class FakeAudioContext {
  state = 'running';
  destination = {};
  get currentTime() {
    return now;
  }
  resume() {
    return Promise.resolve();
  }
  createBuffer(_channels: number, length: number, rate: number) {
    return { duration: length / rate, copyToChannel() {} };
  }
  createBufferSource() {
    const source = new FakeSource();
    sources.push(source);
    return source;
  }
}

beforeEach(() => {
  sources = [];
  now = 10;
  vi.stubGlobal('AudioContext', FakeAudioContext);
  speechRuntime.cancel(false);
});
afterEach(() => {
  speechRuntime.cancel(false);
  vi.unstubAllGlobals();
});

const clip = (seconds: number) => new Float32Array(seconds * 24000).fill(0.1);

describe('speechRuntime gapless playback', () => {
  it('schedules streamed chunks back-to-back on the audio clock', () => {
    const token = speechRuntime.beginSpeech(false);
    speechRuntime.setGenerating(token, true);
    expect(speechRuntime.getState()).toBe('generating');

    expect(speechRuntime.enqueuePcm(clip(2), 24000, token)).toBe(true);
    expect(speechRuntime.enqueuePcm(clip(1), 24000, token)).toBe(true);
    expect(speechRuntime.getState()).toBe('speaking');

    const [first, second] = sources;
    expect(first.startedAt).toBeCloseTo(10.03);
    // Second clip starts exactly when the first ends: no gap, no overlap.
    expect(second.startedAt).toBeCloseTo(first.startedAt! + 2);
  });

  it('returns to idle only after the stream finished and audio drained', () => {
    const token = speechRuntime.beginSpeech(false);
    speechRuntime.setGenerating(token, true);
    speechRuntime.enqueuePcm(clip(1), 24000, token);
    sources[0].end();
    // Between chunks the stream is still open, so the UI keeps its spinner.
    expect(speechRuntime.getState()).toBe('generating');
    speechRuntime.finishStream(token);
    expect(speechRuntime.getState()).toBe('idle');
  });

  it('cancel stops every scheduled source and invalidates the token', () => {
    const token = speechRuntime.beginSpeech(false);
    speechRuntime.setGenerating(token, true);
    speechRuntime.enqueuePcm(clip(1), 24000, token);
    speechRuntime.enqueuePcm(clip(1), 24000, token);
    speechRuntime.cancel(false);
    expect(sources.every((source) => source.stopped)).toBe(true);
    expect(speechRuntime.getState()).toBe('idle');
    // Late chunks from a cancelled stream are rejected.
    expect(speechRuntime.enqueuePcm(clip(1), 24000, token)).toBe(false);
  });

  it('runs a fallback only once queued audio has drained', () => {
    const token = speechRuntime.beginSpeech(false);
    speechRuntime.setGenerating(token, true);
    speechRuntime.enqueuePcm(clip(1), 24000, token);
    speechRuntime.setGenerating(token, false);
    const fallback = vi.fn();
    speechRuntime.whenDrained(token, fallback);
    expect(fallback).not.toHaveBeenCalled();
    sources[0].end();
    expect(fallback).toHaveBeenCalledTimes(1);
  });
});

describe('speechRuntime device voice', () => {
  it('retains the utterance so mobile browsers cannot garbage collect it', () => {
    const spoken: unknown[] = [];
    class Utterance {
      voice: unknown;
      lang = '';
      rate = 1;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(public text: string) {}
    }
    vi.stubGlobal('window', {
      SpeechSynthesisUtterance: Utterance,
      speechSynthesis: {
        speak: (u: unknown) => spoken.push(u),
        cancel: () => {},
      },
    });
    const token = speechRuntime.beginSpeech(false);
    const voice = { lang: 'en-US', name: 'Local' } as SpeechSynthesisVoice;
    expect(speechRuntime.speakLocal('Knight to f3', voice, 1, token)).toBe(
      true,
    );
    expect(speechRuntime.hasLocalUtterance()).toBe(true);
    expect(speechRuntime.getState()).toBe('speaking');
    (spoken[0] as { onend: () => void }).onend();
    expect(speechRuntime.hasLocalUtterance()).toBe(false);
    expect(speechRuntime.getState()).toBe('idle');
  });
});
