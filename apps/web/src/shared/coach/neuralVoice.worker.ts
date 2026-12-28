import type { NeuralBackendConfig, TtsEngine } from './deviceProfile';
import {
  NEURAL_CACHE_NAME_PATTERN,
  type TtsBackend,
  type WorkerInboundMessage,
  type WorkerOutboundMessage,
} from './ttsBackend';

let backend: TtsBackend | null = null;
let activeEpoch = 0;
let activePrefetchEpoch = 0;
let queue: Promise<void> = Promise.resolve();

// Each engine lives in its own lazy chunk; only the active one is downloaded.
async function backendFor(engine: TtsEngine): Promise<TtsBackend> {
  if (backend?.engine === engine) return backend;
  backend?.dispose();
  backend =
    engine === 'kitten'
      ? new (await import('./kittenBackend')).KittenTtsBackend()
      : new (await import('./kokoroBackend')).KokoroTtsBackend();
  return backend;
}

function post(message: WorkerOutboundMessage, transfer?: Transferable[]): void {
  if (transfer && transfer.length > 0) {
    self.postMessage(message, transfer);
  } else {
    self.postMessage(message);
  }
}

async function clearModelCaches(): Promise<void> {
  backend?.dispose();
  backend = null;
  if (typeof caches === 'undefined') return;
  try {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter((name) => NEURAL_CACHE_NAME_PATTERN.test(name))
        .map((name) => caches.delete(name)),
    );
  } catch {
    /* Ignore Cache API errors in restricted contexts. */
  }
}

function describe(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

async function initBackend(
  requestId: number,
  config: NeuralBackendConfig,
): Promise<void> {
  try {
    const active = await backendFor(config.engine);
    await active.init(config, (progress) => {
      post({ type: 'progress', requestId, progress });
    });
    post({
      type: 'ready',
      requestId,
      backendId: active.id,
      engine: active.engine,
      device: config.device,
      dtype: config.dtype,
    });
  } catch (err) {
    post({ type: 'error', requestId, message: describe(err) });
  }
}

async function runSpeak(
  msg: Extract<WorkerInboundMessage, { type: 'speak' }>,
  epoch: number,
): Promise<void> {
  const done = (cancelled: boolean) =>
    post({
      type: 'speak-done',
      requestId: msg.requestId,
      token: msg.token,
      cancelled,
    });
  if (!backend || epoch !== activeEpoch) return done(true);
  try {
    for (let i = 0; i < msg.chunks.length; i += 1) {
      if (epoch !== activeEpoch) return done(true);
      const chunkText = msg.chunks[i];
      const startedAt = performance.now();
      const { pcm, sampleRate } = await backend.synthesize(
        chunkText,
        msg.voice,
        msg.speed,
      );
      const elapsedMs = performance.now() - startedAt;
      if (epoch !== activeEpoch) return done(true);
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
    done(false);
  } catch (err) {
    post({
      type: 'error',
      requestId: msg.requestId,
      token: msg.token,
      message: describe(err),
    });
  }
}

async function runPrefetch(
  msg: Extract<WorkerInboundMessage, { type: 'prefetch' }>,
  prefetchEpoch: number,
  speakEpoch: number,
): Promise<void> {
  const stale = () =>
    prefetchEpoch !== activePrefetchEpoch || speakEpoch !== activeEpoch;
  if (!backend || stale()) return;
  try {
    for (const chunkText of msg.chunks) {
      if (stale()) return;
      const { pcm, sampleRate } = await backend.synthesize(
        chunkText,
        msg.voice,
        msg.speed,
      );
      if (stale()) return;
      post(
        {
          type: 'prefetch-chunk',
          requestId: msg.requestId,
          engine: backend.engine,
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
}

self.addEventListener(
  'message',
  (event: MessageEvent<WorkerInboundMessage>) => {
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;

    switch (msg.type) {
      case 'cancel':
        activeEpoch += 1;
        activePrefetchEpoch += 1;
        return;
      case 'init':
        queue = queue.then(() => initBackend(msg.requestId, msg.config));
        return;
      case 'speak': {
        activeEpoch += 1;
        activePrefetchEpoch += 1;
        const epoch = activeEpoch;
        queue = queue.then(() => runSpeak(msg, epoch));
        return;
      }
      case 'prefetch': {
        activePrefetchEpoch += 1;
        const prefetchEpoch = activePrefetchEpoch;
        const speakEpoch = activeEpoch;
        queue = queue.then(() => runPrefetch(msg, prefetchEpoch, speakEpoch));
        return;
      }
      case 'delete-cache':
        activeEpoch += 1;
        activePrefetchEpoch += 1;
        queue = queue.then(async () => {
          await clearModelCaches();
          post({ type: 'cache-deleted', requestId: msg.requestId });
        });
        return;
    }
  },
);
