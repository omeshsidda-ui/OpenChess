import type { NeuralBackendConfig } from './deviceProfile';
import type { KokoroVoiceId } from './voicePreferences';

export const KOKORO_MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';

export interface SynthesizedAudio {
  pcm: Float32Array;
  sampleRate: number;
}

/**
 * Pluggable on-device TTS backend interface.
 * Keeps the worker and UI decoupled from Kokoro so lighter CPU engines
 * (e.g., KittenTTS v0.8 Nano ~25 MB) can be swapped in without UI changes.
 */
export interface TtsBackend {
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
