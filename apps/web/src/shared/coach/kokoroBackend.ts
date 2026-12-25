import type { NeuralBackendConfig } from './deviceProfile';
import {
  KOKORO_MODEL_ID,
  type SynthesizedAudio,
  type TtsBackend,
} from './ttsBackend';
import type { KokoroVoiceId } from './voicePreferences';

/** Kokoro-82M through kokoro-js. WebGPU must stay `fp32` (quantized = static). */
export class KokoroTtsBackend implements TtsBackend {
  readonly engine = 'kokoro' as const;
  readonly id = 'kokoro-82m';
  private instance: import('kokoro-js').KokoroTTS | null = null;
  private activeConfigKey: string | null = null;

  async init(
    config: NeuralBackendConfig,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    const configKey = `${config.device}:${config.dtype}:${config.numThreads ?? 'auto'}`;
    if (this.instance && this.activeConfigKey === configKey) {
      onProgress?.(1);
      return;
    }

    this.dispose();

    const { KokoroTTS } = await import('kokoro-js');
    const fileProgress = new Map<string, number>();

    this.instance = await KokoroTTS.from_pretrained(KOKORO_MODEL_ID, {
      device: config.device,
      dtype: config.dtype,
      progress_callback: (info: {
        file?: string;
        status?: string;
        progress?: number;
      }) => {
        if (!onProgress || !info || typeof info !== 'object') return;
        const file = typeof info.file === 'string' ? info.file : 'model';
        if (info.status === 'done') {
          fileProgress.set(file, 1);
        } else if (typeof info.progress === 'number') {
          fileProgress.set(file, Math.max(0, Math.min(1, info.progress / 100)));
        }
        if (fileProgress.size > 0) {
          let sum = 0;
          for (const val of fileProgress.values()) sum += val;
          onProgress(Math.max(0, Math.min(0.99, sum / fileProgress.size)));
        }
      },
    });
    this.activeConfigKey = configKey;
    onProgress?.(1);
  }

  async synthesize(
    text: string,
    voice: KokoroVoiceId,
    speed: number,
  ): Promise<SynthesizedAudio> {
    if (!this.instance) {
      throw new Error('Neural voice model is not initialized');
    }
    const raw = await this.instance.generate(text, { voice, speed });
    const pcm =
      raw.audio instanceof Float32Array
        ? new Float32Array(raw.audio)
        : Float32Array.from(raw.audio);
    return { pcm, sampleRate: raw.sampling_rate || 24000 };
  }

  dispose(): void {
    this.instance = null;
    this.activeConfigKey = null;
  }
}
