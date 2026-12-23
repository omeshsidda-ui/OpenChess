import {
  clearAudioCache,
  makeAudioCacheKey,
  sharedAudioCache,
} from './audioCache';
import { neuralConfigForTier, type VoiceTier } from './deviceProfile';
import type {
  WorkerInboundMessage,
  WorkerOutboundMessage,
} from './ttsBackend';
import type { KokoroVoiceId } from './voicePreferences';

export type NeuralStatus = 'idle' | 'loading' | 'ready' | 'error';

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

class NeuralVoiceClient {
  private worker: Worker | null = null;
  private nextRequestId = 1;
  private status: NeuralStatus = 'idle';
  private activeTier: Exclude<VoiceTier, 'local'> | null = null;
  private initPromise: Promise<void> | null = null;
  private initResolvers: {
    requestId: number;
    resolve: () => void;
    reject: (err: Error) => void;
    onProgress?: (progress: number) => void;
  } | null = null;
  private speakRequests = new Map<number, SpeakCallbacks>();
  private deleteResolvers = new Map<number, () => void>();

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
      this.status = 'error';
      if (this.initResolvers) {
        const { reject } = this.initResolvers;
        this.initResolvers = null;
        this.initPromise = null;
        reject(new Error(message));
      }
      for (const callbacks of this.speakRequests.values()) {
        callbacks.onError(message);
      }
      this.speakRequests.clear();
    });
    this.worker = worker;
    return worker;
  }

  private handleMessage(msg: WorkerOutboundMessage): void {
    switch (msg.type) {
      case 'progress':
        if (this.initResolvers?.requestId === msg.requestId) {
          this.initResolvers.onProgress?.(msg.progress);
        }
        break;
      case 'ready':
        if (this.initResolvers?.requestId === msg.requestId) {
          this.status = 'ready';
          const { resolve } = this.initResolvers;
          this.initResolvers = null;
          resolve();
        }
        break;
      case 'chunk': {
        const callbacks = this.speakRequests.get(msg.requestId);
        callbacks?.onChunk({
          chunkIndex: msg.chunkIndex,
          chunkText: msg.chunkText,
          pcm: msg.pcm,
          sampleRate: msg.sampleRate,
          elapsedMs: msg.elapsedMs,
        });
        break;
      }
      case 'speak-done': {
        const callbacks = this.speakRequests.get(msg.requestId);
        if (callbacks) {
          this.speakRequests.delete(msg.requestId);
          callbacks.onDone(msg.cancelled);
        }
        break;
      }
      case 'prefetch-chunk':
        sharedAudioCache.set(makeAudioCacheKey(msg.voice, msg.chunkText), {
          pcm: msg.pcm,
          sampleRate: msg.sampleRate,
        });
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
          this.status = 'error';
          const { reject } = this.initResolvers;
          this.initResolvers = null;
          this.initPromise = null;
          reject(new Error(msg.message));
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

  getStatus(): NeuralStatus {
    return this.status;
  }

  getActiveTier(): Exclude<VoiceTier, 'local'> | null {
    return this.activeTier;
  }

  isReadyFor(tier: Exclude<VoiceTier, 'local'>): boolean {
    return this.status === 'ready' && this.activeTier === tier;
  }

  init(
    tier: Exclude<VoiceTier, 'local'>,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    if (this.status === 'ready' && this.activeTier === tier) {
      onProgress?.(1);
      return Promise.resolve();
    }
    if (this.initPromise && this.activeTier === tier) {
      if (this.initResolvers && onProgress) {
        this.initResolvers.onProgress = onProgress;
      }
      return this.initPromise;
    }

    this.activeTier = tier;
    this.status = 'loading';
    const requestId = this.nextRequestId++;
    const config = neuralConfigForTier(tier);

    this.initPromise = new Promise<void>((resolve, reject) => {
      this.initResolvers = { requestId, resolve, reject, onProgress };
      this.post({ type: 'init', requestId, config });
    });
    return this.initPromise;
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
    this.post({
      type: 'speak',
      requestId,
      token,
      chunks,
      voice,
      speed,
    });
    return requestId;
  }

  prefetch(chunks: string[], voice: KokoroVoiceId, speed: number): void {
    if (this.status !== 'ready' || !this.worker) return;
    const uncached = chunks.filter(
      (chunk) => !sharedAudioCache.has(makeAudioCacheKey(voice, chunk)),
    );
    if (uncached.length === 0) return;
    const requestId = this.nextRequestId++;
    this.post({
      type: 'prefetch',
      requestId,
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
    this.status = 'idle';
    this.activeTier = null;
    this.initPromise = null;
    this.initResolvers = null;
    this.speakRequests.clear();

    if (this.worker) {
      const requestId = this.nextRequestId++;
      await new Promise<void>((resolve) => {
        this.deleteResolvers.set(requestId, resolve);
        this.worker?.postMessage({
          type: 'delete-cache',
          requestId,
        } satisfies WorkerInboundMessage);
      });
      return;
    }

    if (typeof caches !== 'undefined') {
      try {
        const names = await caches.keys();
        await Promise.all(
          names
            .filter((name) => /transformers|kokoro|onnx/i.test(name))
            .map((name) => caches.delete(name)),
        );
      } catch {
        /* Ignore Cache API errors. */
      }
    }
  }

  dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.status = 'idle';
    this.activeTier = null;
    this.initPromise = null;
    this.initResolvers = null;
    this.speakRequests.clear();
    this.deleteResolvers.clear();
  }
}

export const neuralVoiceClient = new NeuralVoiceClient();
