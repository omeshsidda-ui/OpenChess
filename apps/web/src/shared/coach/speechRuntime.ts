export const NEURAL_LATENCY_LIMIT_MS = 3000;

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

class SpeechRuntime {
  private audioContext: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private token = 0;
  private speaking = false;
  private listeners = new Set<(speaking: boolean) => void>();

  private setSpeaking(next: boolean): void {
    if (this.speaking === next) return;
    this.speaking = next;
    for (const listener of this.listeners) {
      try {
        listener(next);
      } catch {
        /* Ignore subscriber errors. */
      }
    }
  }

  subscribeSpeaking(listener: (speaking: boolean) => void): () => void {
    this.listeners.add(listener);
    listener(this.speaking);
    return () => {
      this.listeners.delete(listener);
    };
  }

  isSpeaking(): boolean {
    return this.speaking;
  }

  currentToken(): number {
    return this.token;
  }

  /**
   * Call synchronously inside a user gesture handler (click/tap/change) so
   * Safari and Chrome unlock the shared AudioContext for subsequent playback.
   */
  unlockAudioOnGesture(): void {
    const Ctor =
      globalThis.AudioContext ??
      (globalThis as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return;
    try {
      if (!this.audioContext || this.audioContext.state === 'closed') {
        this.audioContext = new Ctor();
      }
      if (this.audioContext.state === 'suspended') {
        void this.audioContext.resume().catch(() => {});
      }
    } catch {
      /* Ignore autoplay or restricted-context errors. */
    }
  }

  private getAudioContext(): AudioContext | null {
    const Ctor =
      globalThis.AudioContext ??
      (globalThis as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    try {
      if (!this.audioContext || this.audioContext.state === 'closed') {
        this.audioContext = new Ctor();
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
   * Cancels any in-flight speechSynthesis utterance, Web Audio playback, and
   * advances the unified cancellation token.
   */
  cancel(cancelSynth = true): number {
    this.token += 1;
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        /* Source may already have ended. */
      }
      this.activeSource = null;
    }
    if (cancelSynth && typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* Ignore synth errors. */
      }
    }
    this.setSpeaking(false);
    return this.token;
  }

  beginSpeech(cancelPrevious = true): number {
    if (cancelPrevious) {
      return this.cancel(true);
    }
    this.token += 1;
    return this.token;
  }

  markSpeaking(token: number, active: boolean): void {
    if (token !== this.token) return;
    this.setSpeaking(active);
  }

  speakLocal(
    text: string,
    voice: SpeechSynthesisVoice | undefined,
    rate: number,
    token: number,
  ): boolean {
    if (token !== this.token || !text || !voice) return false;
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    const Utterance =
      typeof window !== 'undefined' ? window.SpeechSynthesisUtterance : null;
    if (!synth || !Utterance) return false;
    try {
      const utterance = new Utterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = rate;
      utterance.onstart = () => {
        if (token === this.token) this.setSpeaking(true);
      };
      utterance.onend = () => {
        if (token === this.token) this.setSpeaking(false);
      };
      utterance.onerror = () => {
        if (token === this.token) this.setSpeaking(false);
      };
      this.setSpeaking(true);
      synth.speak(utterance);
      return true;
    } catch {
      this.setSpeaking(false);
      return false;
    }
  }

  async playPcm(
    pcm: Float32Array,
    sampleRate: number,
    token: number,
  ): Promise<boolean> {
    if (token !== this.token) return false;
    const ctx = this.getAudioContext();
    if (!ctx) return false;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (token !== this.token) return false;

      const buffer = ctx.createBuffer(1, pcm.length, sampleRate);
      buffer.copyToChannel(new Float32Array(pcm), 0);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      this.activeSource = source;
      this.setSpeaking(true);

      return await new Promise<boolean>((resolve) => {
        source.onended = () => {
          if (this.activeSource === source) {
            this.activeSource = null;
          }
          resolve(token === this.token);
        };
        source.start();
      });
    } catch {
      if (this.activeSource) {
        this.activeSource = null;
      }
      return false;
    }
  }
}

export const speechRuntime = new SpeechRuntime();
