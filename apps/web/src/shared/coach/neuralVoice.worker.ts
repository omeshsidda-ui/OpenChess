import type { NeuralBackendConfig } from './deviceProfile';
import {
  KOKORO_MODEL_ID,
  type SynthesizedAudio,
  type TtsBackend,
  type WorkerInboundMessage,
  type WorkerOutboundMessage,
} from './ttsBackend';
import type { KokoroVoiceId } from './voicePreferences';

class KokoroTtsBackend implements TtsBackend {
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
    return {
      pcm,
      sampleRate: raw.sampling_rate || 24000,
    };
  }

  dispose(): void {
    this.instance = null;
    this.activeConfigKey = null;
  }
}

const backend: TtsBackend = new KokoroTtsBackend();
let activeEpoch = 0;
let activePrefetchEpoch = 0;
let queue: Promise<void> = Promise.resolve();

function post(message: WorkerOutboundMessage, transfer?: Transferable[]): void {
  if (transfer && transfer.length > 0) {
    self.postMessage(message, transfer);
  } else {
    self.postMessage(message);
  }
}

async function clearModelCaches(): Promise<void> {
  backend.dispose();
  if (typeof caches === 'undefined') return;
  try {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter((name) => /transformers|kokoro|onnx/i.test(name))
        .map((name) => caches.delete(name)),
    );
  } catch {
    /* Ignore Cache API errors in restricted contexts. */
  }
}

self.addEventListener('message', (event: MessageEvent<WorkerInboundMessage>) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'cancel') {
    activeEpoch += 1;
    activePrefetchEpoch += 1;
    return;
  }

  if (msg.type === 'init') {
    queue = queue.then(async () => {
      try {
        await backend.init(msg.config, (progress) => {
          post({ type: 'progress', requestId: msg.requestId, progress });
        });
        post({
          type: 'ready',
          requestId: msg.requestId,
          backendId: backend.id,
          device: msg.config.device,
          dtype: msg.config.dtype,
        });
      } catch (err) {
        post({
          type: 'error',
          requestId: msg.requestId,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    });
    return;
  }

  if (msg.type === 'speak') {
    activeEpoch += 1;
    activePrefetchEpoch += 1;
    const myEpoch = activeEpoch;

    queue = queue.then(async () => {
      if (myEpoch !== activeEpoch) {
        post({
          type: 'speak-done',
          requestId: msg.requestId,
          token: msg.token,
          cancelled: true,
        });
        return;
      }

      try {
        for (let i = 0; i < msg.chunks.length; i += 1) {
          if (myEpoch !== activeEpoch) {
            post({
              type: 'speak-done',
              requestId: msg.requestId,
              token: msg.token,
              cancelled: true,
            });
            return;
          }
          const chunkText = msg.chunks[i];
          const startedAt = performance.now();
          const { pcm, sampleRate } = await backend.synthesize(
            chunkText,
            msg.voice,
            msg.speed,
          );
          const elapsedMs = performance.now() - startedAt;

          if (myEpoch !== activeEpoch) {
            post({
              type: 'speak-done',
              requestId: msg.requestId,
              token: msg.token,
              cancelled: true,
            });
            return;
          }

          post(
            {
              type: 'chunk',
              requestId: msg.requestId,
              token: msg.token,
              chunkIndex: i,
              chunkText,
              pcm,
              sampleRate,
              elapsedMs,
            },
            [pcm.buffer],
          );
        }

        post({
          type: 'speak-done',
          requestId: msg.requestId,
          token: msg.token,
          cancelled: false,
        });
      } catch (err) {
        post({
          type: 'error',
          requestId: msg.requestId,
          token: msg.token,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    });
    return;
  }

  if (msg.type === 'prefetch') {
    activePrefetchEpoch += 1;
    const myPrefetchEpoch = activePrefetchEpoch;
    const mySpeakEpoch = activeEpoch;

    queue = queue.then(async () => {
      if (myPrefetchEpoch !== activePrefetchEpoch || mySpeakEpoch !== activeEpoch) {
        return;
      }
      try {
        for (const chunkText of msg.chunks) {
          if (
            myPrefetchEpoch !== activePrefetchEpoch ||
            mySpeakEpoch !== activeEpoch
          ) {
            return;
          }
          const { pcm, sampleRate } = await backend.synthesize(
            chunkText,
            msg.voice,
            msg.speed,
          );
          if (
            myPrefetchEpoch !== activePrefetchEpoch ||
            mySpeakEpoch !== activeEpoch
          ) {
            return;
          }
          post(
            {
              type: 'prefetch-chunk',
              requestId: msg.requestId,
              voice: msg.voice,
              chunkText,
              pcm,
              sampleRate,
            },
            [pcm.buffer],
          );
        }
      } catch {
        /* Prefetch is best-effort; ignore failures. */
      }
    });
    return;
  }

  if (msg.type === 'delete-cache') {
    activeEpoch += 1;
    activePrefetchEpoch += 1;
    queue = queue.then(async () => {
      await clearModelCaches();
      post({ type: 'cache-deleted', requestId: msg.requestId });
    });
  }
});
