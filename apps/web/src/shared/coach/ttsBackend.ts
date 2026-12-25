import type { NeuralBackendConfig, TtsEngine } from './deviceProfile';
import type { KokoroVoiceId } from './voicePreferences';

export const KOKORO_MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';

export interface SynthesizedAudio {
  pcm: Float32Array;
  sampleRate: number;
}

/**
 * Pluggable on-device TTS backend. The worker, client and UI only know this
 * interface, so engines (Kokoro-82M, KittenTTS Nano, a future Piper) can be
 * swapped without touching playback or Coach UI code.
 */
export interface TtsBackend {
  readonly engine: TtsEngine;
  readonly id: string;
  init(
    config: NeuralBackendConfig,
    onProgress?: (progress: number) => void,
  ): Promise<void>;
  synthesize(
    text: string,
    voice: KokoroVoiceId,
    speed: number,
  ): Promise<SynthesizedAudio>;
  dispose(): void;
}

export type WorkerInboundMessage =
  | {
      type: 'init';
      requestId: number;
      config: NeuralBackendConfig;
    }
  | {
      type: 'speak';
      requestId: number;
      token: number;
      chunks: string[];
      voice: KokoroVoiceId;
      speed: number;
    }
  | {
      type: 'prefetch';
      requestId: number;
      chunks: string[];
      voice: KokoroVoiceId;
      speed: number;
    }
  | {
      type: 'cancel';
      token?: number;
    }
  | {
      type: 'delete-cache';
      requestId: number;
    };

export type WorkerOutboundMessage =
  | {
      type: 'progress';
      requestId: number;
      progress: number;
    }
  | {
      type: 'ready';
      requestId: number;
      backendId: string;
      engine: TtsEngine;
      device: 'webgpu' | 'wasm';
      dtype: 'fp32' | 'q8';
    }
  | {
      type: 'chunk';
      requestId: number;
      token: number;
      chunkIndex: number;
      chunkText: string;
      pcm: Float32Array;
      sampleRate: number;
      elapsedMs: number;
    }
  | {
      type: 'speak-done';
      requestId: number;
      token: number;
      cancelled: boolean;
    }
  | {
      type: 'prefetch-chunk';
      requestId: number;
      engine: TtsEngine;
      voice: KokoroVoiceId;
      chunkText: string;
      pcm: Float32Array;
      sampleRate: number;
    }
  | {
      type: 'cache-deleted';
      requestId: number;
    }
  | {
      type: 'error';
      requestId: number;
      token?: number;
      message: string;
    };

/** Cache API names owned by the neural voice engines. */
export const NEURAL_CACHE_NAME_PATTERN = /transformers|kokoro|onnx|kitten/i;
