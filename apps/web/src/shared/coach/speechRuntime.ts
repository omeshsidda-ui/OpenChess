import { isIosSafariSignals } from './deviceProfile';

export const NEURAL_LATENCY_LIMIT_MS = 3000;
/** Synthesis slower than this multiple of the audio length underruns playback. */
export const NEURAL_REALTIME_FACTOR_LIMIT = 1.3;

export type PlaybackState = 'idle' | 'generating' | 'speaking';

export interface PcmValidationResult {
  ok: boolean;
  reason?: string;
}

/**
 * Validates synthesized PCM audio to catch silent outputs, NaN/Inf corruption,
 * or WebGPU quantized static/clipping noise.
 */
export function validatePcm(pcm: Float32Array): PcmValidationResult {
  if (!pcm || pcm.length === 0) {
    return { ok: false, reason: 'Empty audio buffer' };
  }

  let sumSq = 0;
  let peak = 0;
  let clipped = 0;

  for (let i = 0; i < pcm.length; i += 1) {
    const sample = pcm[i];
    if (!Number.isFinite(sample)) {
      return { ok: false, reason: 'Non-finite PCM sample' };
    }
    const abs = Math.abs(sample);
    if (abs > peak) peak = abs;
    if (abs >= 0.995) clipped += 1;
    sumSq += sample * sample;
  }

  const rms = Math.sqrt(sumSq / pcm.length);
  if (peak < 1e-3 || rms < 1e-4) {
    return { ok: false, reason: 'Silent PCM output' };
  }

  if (clipped / pcm.length > 0.25) {
    return { ok: false, reason: 'Clipped or static PCM output' };
  }

  return { ok: true };
}

/**
 * Returns why a device is too slow for neural speech, or null when fine.
 * Uses the first chunk's wall time (time to first audio) and the real-time
 * factor, so a slow-but-steady CPU that can still keep ahead of playback is
 * not punished for long sentences.
 */
export function evaluateNeuralLatency(options: {
  elapsedMs: number;
  audioSeconds: number;
  isFirstChunk: boolean;
}): string | null {
  const { elapsedMs, audioSeconds, isFirstChunk } = options;
  if (isFirstChunk && elapsedMs > NEURAL_LATENCY_LIMIT_MS) {
    return `Slow neural synthesis (${Math.round(elapsedMs)} ms)`;
  }
  if (
    audioSeconds >= 1 &&
    elapsedMs / 1000 / audioSeconds > NEURAL_REALTIME_FACTOR_LIMIT
  ) {
    return 'Neural synthesis slower than real time';
  }
  return null;
}

type AudioContextCtor = typeof AudioContext;

function audioContextCtor(): AudioContextCtor | undefined {
  return (
    globalThis.AudioContext ??
    (globalThis as unknown as { webkitAudioContext?: AudioContextCtor })
      .webkitAudioContext
  );
}

function nativeSpeechSynthesis(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && window.speechSynthesis
    ? window.speechSynthesis
    : null;
}

/** Look-ahead so the first scheduled sample is never in the past. */
const SCHEDULE_LEAD_SECONDS = 0.03;

class SpeechRuntime {
  private audioContext: AudioContext | null = null;
  private sources = new Set<AudioBufferSourceNode>();
  private nextStartTime = 0;
  private token = 0;
  private generating = false;
  private localActive = false;
  /**
   * Strong reference to the active utterance. iOS Safari and Android Chrome
   * garbage-collect unreferenced utterances mid-sentence and drop the audio.
   */
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private primed = false;
  private state: PlaybackState = 'idle';
  private listeners = new Set<(state: PlaybackState) => void>();
  private drainCallbacks: Array<{ token: number; run: () => void }> = [];

  private publish(): void {
    const next: PlaybackState =
      this.localActive || this.sources.size > 0
        ? 'speaking'
        : this.generating
          ? 'generating'
          : 'idle';
    if (next === this.state) return;
    this.state = next;
    for (const listener of this.listeners) {
      try {
        listener(next);
      } catch {
        /* Ignore subscriber errors. */
      }
    }
  }

  subscribe(listener: (state: PlaybackState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): PlaybackState {
    return this.state;
  }

  isSpeaking(): boolean {
    return this.state === 'speaking';
  }

  /** True while a device-voice utterance is retained (and not garbage collected). */
  hasLocalUtterance(): boolean {
    return this.activeUtterance !== null;
  }

  currentToken(): number {
    return this.token;
  }

  private ensureContext(): AudioContext | null {
    const Ctor = audioContextCtor();
    if (!Ctor) return null;
    try {
      if (!this.audioContext || this.audioContext.state === 'closed') {
        this.audioContext = new Ctor();
        this.nextStartTime = 0;
      }
      if (this.audioContext.state === 'suspended') {
        void this.audioContext.resume().catch(() => {});
      }
      return this.audioContext;
    } catch {
      return null;
    }
  }

  /**
   * Call synchronously inside a user gesture (click/tap/change). Unlocks the
   * shared AudioContext for Safari/Chrome autoplay and, on iOS, nudges the
   * speech engine with one silent utterance: resuming Web Audio does not
   * unlock `speechSynthesis`, and the first unprimed utterance is silent.
   */
  unlockAudioOnGesture(): void {
    this.ensureContext();
    if (this.primed) return;
    const synth = nativeSpeechSynthesis();
    const Utterance =
      typeof window !== 'undefined' ? window.SpeechSynthesisUtterance : null;
    if (!synth || !Utterance || typeof navigator === 'undefined') return;
    // Never prime through a replaced/mocked speak(); only the real engine.
    if (
      !Function.prototype.toString.call(synth.speak).includes('[native code]')
    )
      return;
    if (
      !isIosSafariSignals(
        navigator.userAgent,
        navigator.platform,
        navigator.maxTouchPoints ?? 0,
      )
    )
      return;
    this.primed = true;
    try {
      const silent = new Utterance(' ');
      silent.volume = 0;
      synth.speak(silent);
    } catch {
      /* Priming is best-effort. */
    }
  }

  /**
   * Cancels speechSynthesis, every scheduled Web Audio source and any pending
   * neural stream by advancing the unified cancellation token.
   */
  cancel(cancelSynth = true): number {
    this.token += 1;
    for (const source of this.sources) {
      try {
        source.onended = null;
        source.stop();
        source.disconnect();
      } catch {
        /* Source may already have ended. */
      }
    }
    this.sources.clear();
    this.nextStartTime = 0;
    this.generating = false;
    this.localActive = false;
    this.activeUtterance = null;
    this.drainCallbacks = [];
    const synth = cancelSynth ? nativeSpeechSynthesis() : null;
    if (synth) {
      try {
        synth.cancel();
        // Chrome occasionally keeps a stale queue entry after cancel().
        if (synth.speaking || synth.pending) synth.cancel();
      } catch {
        /* Ignore synth errors. */
      }
    }
    this.publish();
    return this.token;
  }

  beginSpeech(cancelPrevious = true): number {
    if (cancelPrevious) return this.cancel(true);
    this.token += 1;
    return this.token;
  }

  /** A neural stream for `token` is open (chunks may still be arriving). */
  setGenerating(token: number, active: boolean): void {
    if (token !== this.token) return;
    this.generating = active;
    this.publish();
  }

  speakLocal(
    text: string,
    voice: SpeechSynthesisVoice | undefined,
    rate: number,
    token: number,
  ): boolean {
    if (token !== this.token || !text || !voice) return false;
    const synth = nativeSpeechSynthesis();
    const Utterance = window.SpeechSynthesisUtterance;
    if (!synth || !Utterance) return false;
    try {
      const utterance = new Utterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = rate;
      const finish = () => {
        if (token !== this.token) return;
        this.localActive = false;
        this.activeUtterance = null;
        this.publish();
        this.runDrained();
      };
      utterance.onend = finish;
      utterance.onerror = finish;
      this.activeUtterance = utterance;
      this.localActive = true;
      this.generating = false;
      this.publish();
      synth.speak(utterance);
      return true;
    } catch {
      this.localActive = false;
      this.activeUtterance = null;
      this.publish();
      return false;
    }
  }

  /**
   * Schedules a PCM clip back-to-back with the previous one on the audio
   * clock (sample-accurate, no gaps or clicks between streamed chunks).
   */
  enqueuePcm(pcm: Float32Array, sampleRate: number, token: number): boolean {
    if (token !== this.token) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    try {
      const buffer = ctx.createBuffer(1, pcm.length, sampleRate);
      buffer.copyToChannel(new Float32Array(pcm), 0);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      const startAt = Math.max(
        ctx.currentTime + SCHEDULE_LEAD_SECONDS,
        this.nextStartTime,
      );
      this.nextStartTime = startAt + buffer.duration;
      source.onended = () => {
        this.sources.delete(source);
        source.disconnect();
        if (this.sources.size === 0) this.nextStartTime = 0;
        this.publish();
        this.runDrained();
      };
      this.sources.add(source);
      source.start(startAt);
      this.publish();
      return true;
    } catch {
      return false;
    }
  }

  /** No more clips will arrive for `token`; state returns to idle once drained. */
  finishStream(token: number): void {
    if (token !== this.token) return;
    this.generating = false;
    this.publish();
    this.runDrained();
  }

  /** Runs `callback` once everything queued for `token` has finished playing. */
  whenDrained(token: number, callback: () => void): void {
    if (token !== this.token) return;
    this.drainCallbacks.push({ token, run: callback });
    this.runDrained();
  }

  private runDrained(): void {
    if (this.sources.size > 0 || this.localActive || this.generating) return;
    const ready = this.drainCallbacks.filter((cb) => cb.token === this.token);
    this.drainCallbacks = [];
    for (const cb of ready) cb.run();
  }
}

export const speechRuntime = new SpeechRuntime();
