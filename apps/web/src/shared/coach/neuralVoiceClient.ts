import {
  clearAudioCache,
  makeAudioCacheKey,
  sharedAudioCache,
} from './audioCache';
import {
  neuralConfigForTier,
  neuralDownloadBytes,
  type TtsEngine,
  type VoiceTier,
} from './deviceProfile';
import {
  NEURAL_CACHE_NAME_PATTERN,
  type WorkerInboundMessage,
  type WorkerOutboundMessage,
} from './ttsBackend';
import type { KokoroVoiceId } from './voicePreferences';

export type NeuralStatus = 'idle' | 'loading' | 'ready' | 'error';
export type NeuralTier = Exclude<VoiceTier, 'local'>;

/** Free the model's WASM heap after this much inactivity (weights stay cached). */
export const IDLE_TEARDOWN_MS = 3 * 60 * 1000;

/**
 * Thrown when the neural voice cannot start for a reason that says nothing
 * about the device's capability (low storage, offline). It must never be
 * persisted as a downgrade.
 */
export class NeuralUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NeuralUnavailableError';
  }
}

export interface NeuralChunkEvent {
  chunkIndex: number;
  chunkText: string;
  pcm: Float32Array;
  sampleRate: number;
  elapsedMs: number;
}

export interface SpeakCallbacks {
  onChunk: (event: NeuralChunkEvent) => void;
  onDone: (cancelled: boolean) => void;
  onError: (message: string) => void;
}

export interface NeuralSnapshot {
  status: NeuralStatus;
  progress: number;
  engine: TtsEngine | null;
}

/** Skips the check when weights are already cached; otherwise needs headroom. */
async function assertStorageHeadroom(tier: NeuralTier): Promise<void> {
  if (typeof navigator === 'undefined') return;
  if (navigator.onLine === false) {
    // Only an already-cached model can start offline; init fails fast if not.
    return;
  }
  try {
    if (typeof caches !== 'undefined') {
      const names = await caches.keys();
      if (names.some((name) => NEURAL_CACHE_NAME_PATTERN.test(name))) return;
    }
    const estimate = await navigator.storage?.estimate?.();
    if (!estimate?.quota) return;
    const free = estimate.quota - (estimate.usage ?? 0);
    const needed = neuralDownloadBytes(tier) * 1.5;
    if (free < needed) {
      throw new NeuralUnavailableError('Not enough free storage for the voice');
    }
  } catch (err) {
    if (err instanceof NeuralUnavailableError) throw err;
    /* Estimation is best-effort. */
  }
}

class NeuralVoiceClient {
  private worker: Worker | null = null;
  private nextRequestId = 1;
  private snapshot: NeuralSnapshot = {
    status: 'idle',
    progress: 0,
    engine: null,
  };
  private activeTier: NeuralTier | null = null;
  private initPromise: Promise<void> | null = null;
  private initResolvers: {
    requestId: number;
    resolve: () => void;
    reject: (err: Error) => void;
  } | null = null;
  private speakRequests = new Map<number, SpeakCallbacks>();
  private deleteResolvers = new Map<number, () => void>();
  private listeners = new Set<(snapshot: NeuralSnapshot) => void>();
  private idleTimer: ReturnType<typeof setTimeout> | null = null;

  subscribe(listener: (snapshot: NeuralSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private update(patch: Partial<NeuralSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of this.listeners) listener(this.snapshot);
  }

  private touch(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      if (this.speakRequests.size > 0) return this.touch();
      this.teardown();
    }, IDLE_TEARDOWN_MS);
  }

  /** Terminates the worker (and its WASM heap). Cached weights are kept. */
  private teardown(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = null;
    this.worker?.terminate();
    this.worker = null;
    this.initPromise = null;
    this.initResolvers = null;
    this.speakRequests.clear();
    this.deleteResolvers.clear();
    this.activeTier = null;
    this.update({ status: 'idle', progress: 0, engine: null });
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    const worker = new Worker(
      new URL('./neuralVoice.worker.ts', import.meta.url),
      { type: 'module' },
    );
    worker.addEventListener(
      'message',
      (event: MessageEvent<WorkerOutboundMessage>) => {
        this.handleMessage(event.data);
      },
    );
    worker.addEventListener('error', (event) => {
      const message = event.message || 'Neural voice worker error';
      this.failInit(new Error(message));
      for (const callbacks of this.speakRequests.values()) {
        callbacks.onError(message);
      }
      this.speakRequests.clear();
    });
    this.worker = worker;
    return worker;
  }

  private failInit(error: Error): void {
    this.update({ status: 'error' });
    const pending = this.initResolvers;
    this.initResolvers = null;
    this.initPromise = null;
    pending?.reject(error);
  }

  private handleMessage(msg: WorkerOutboundMessage): void {
    switch (msg.type) {
      case 'progress':
        if (this.initResolvers?.requestId === msg.requestId) {
          this.update({ progress: msg.progress });
        }
        break;
      case 'ready':
        if (this.initResolvers?.requestId === msg.requestId) {
          const { resolve } = this.initResolvers;
          this.initResolvers = null;
          this.update({ status: 'ready', progress: 1, engine: msg.engine });
          resolve();
        }
        break;
      case 'chunk':
        this.speakRequests.get(msg.requestId)?.onChunk({
          chunkIndex: msg.chunkIndex,
          chunkText: msg.chunkText,
          pcm: msg.pcm,
          sampleRate: msg.sampleRate,
          elapsedMs: msg.elapsedMs,
        });
        break;
      case 'speak-done': {
        const callbacks = this.speakRequests.get(msg.requestId);
        if (callbacks) {
          this.speakRequests.delete(msg.requestId);
          callbacks.onDone(msg.cancelled);
        }
        break;
      }
      case 'prefetch-chunk':
        sharedAudioCache.set(
          makeAudioCacheKey(msg.engine, msg.voice, msg.chunkText),
          { pcm: msg.pcm, sampleRate: msg.sampleRate },
        );
        break;
      case 'cache-deleted': {
        const resolve = this.deleteResolvers.get(msg.requestId);
        if (resolve) {
          this.deleteResolvers.delete(msg.requestId);
          resolve();
        }
        break;
      }
      case 'error': {
        if (this.initResolvers?.requestId === msg.requestId) {
          this.failInit(new Error(msg.message));
          return;
        }
        const callbacks = this.speakRequests.get(msg.requestId);
        if (callbacks) {
          this.speakRequests.delete(msg.requestId);
          callbacks.onError(msg.message);
        }
        break;
      }
    }
  }

  private post(message: WorkerInboundMessage): void {
    this.ensureWorker().postMessage(message);
  }

  getSnapshot(): NeuralSnapshot {
    return this.snapshot;
  }

  getStatus(): NeuralStatus {
    return this.snapshot.status;
  }

  /** Engine that produced (or will produce) audio for the active tier. */
  getEngine(): TtsEngine | null {
    return this.snapshot.engine;
  }

  isReadyFor(tier: NeuralTier): boolean {
    return this.snapshot.status === 'ready' && this.activeTier === tier;
  }

  async init(tier: NeuralTier): Promise<void> {
    if (this.isReadyFor(tier)) {
      this.touch();
      return;
    }
    if (this.initPromise && this.activeTier === tier) return this.initPromise;

    // Switching tiers (or retrying after an error) starts from a clean worker.
    if (this.worker && this.activeTier !== tier) this.teardown();

    this.activeTier = tier;
    this.update({ status: 'loading', progress: 0, engine: null });

    const promise = (async () => {
      try {
        await assertStorageHeadroom(tier);
      } catch (err) {
        this.update({ status: 'error' });
        this.initPromise = null;
        this.activeTier = null;
        throw err;
      }
      const requestId = this.nextRequestId++;
      await new Promise<void>((resolve, reject) => {
        this.initResolvers = { requestId, resolve, reject };
        this.post({
          type: 'init',
          requestId,
          config: neuralConfigForTier(tier),
        });
      });
      this.touch();
    })();
    this.initPromise = promise;
    return promise;
  }

  speak(
    chunks: string[],
    voice: KokoroVoiceId,
    speed: number,
    token: number,
    callbacks: SpeakCallbacks,
  ): number {
    const requestId = this.nextRequestId++;
    this.speakRequests.set(requestId, callbacks);
    this.touch();
    this.post({ type: 'speak', requestId, token, chunks, voice, speed });
    return requestId;
  }

  prefetch(chunks: string[], voice: KokoroVoiceId, speed: number): void {
    const engine = this.snapshot.engine;
    if (this.snapshot.status !== 'ready' || !this.worker || !engine) return;
    const uncached = chunks.filter(
      (chunk) =>
        !sharedAudioCache.has(makeAudioCacheKey(engine, voice, chunk)),
    );
    if (uncached.length === 0) return;
    this.touch();
    this.post({
      type: 'prefetch',
      requestId: this.nextRequestId++,
      chunks: uncached,
      voice,
      speed,
    });
  }

  cancel(): void {
    if (!this.worker) return;
    this.speakRequests.clear();
    this.worker.postMessage({ type: 'cancel' } satisfies WorkerInboundMessage);
  }

  async deleteCache(): Promise<void> {
    clearAudioCache();
    const worker = this.worker;
    if (worker) {
      const requestId = this.nextRequestId++;
      await new Promise<void>((resolve) => {
        this.deleteResolvers.set(requestId, resolve);
        worker.postMessage({
          type: 'delete-cache',
          requestId,
        } satisfies WorkerInboundMessage);
      });
    } else if (typeof caches !== 'undefined') {
      try {
        const names = await caches.keys();
        await Promise.all(
          names
            .filter((name) => NEURAL_CACHE_NAME_PATTERN.test(name))
            .map((name) => caches.delete(name)),
        );
      } catch {
        /* Ignore Cache API errors. */
      }
    }
    this.teardown();
  }

  dispose(): void {
    if (!this.worker && this.snapshot.status === 'idle') return;
    this.teardown();
  }
}

export const neuralVoiceClient = new NeuralVoiceClient();
