import { afterEach, expect, it, vi } from 'vitest';
import { createEngine } from './index';

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror = null;
  terminate = vi.fn();
  postMessage = vi.fn();
  constructor() {
    FakeWorker.instances.push(this);
  }
  complete() {
    this.onmessage?.({
      data: { result: { cp: 1, mate: null, pv: [], depth: 1 } },
    });
  }
}
afterEach(() => {
  vi.unstubAllGlobals();
  FakeWorker.instances = [];
});
it('reuses a worker after successful searches and disposes it', async () => {
  vi.stubGlobal('Worker', FakeWorker);
  const engine = createEngine();
  const first = engine.evaluate('fen');
  const worker = FakeWorker.instances[0];
  worker.complete();
  await first;
  const second = engine.evaluate('fen');
  expect(FakeWorker.instances).toHaveLength(1);
  worker.complete();
  await second;
  engine.dispose();
  expect(worker.terminate).toHaveBeenCalledOnce();
});
it('terminates an aborted worker and starts a fresh one', async () => {
  vi.stubGlobal('Worker', FakeWorker);
  const engine = createEngine();
  const controller = new AbortController();
  const pending = engine.evaluate('fen', { signal: controller.signal });
  controller.abort();
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  expect(FakeWorker.instances[0].terminate).toHaveBeenCalledOnce();
  const next = engine.evaluate('fen');
  expect(FakeWorker.instances).toHaveLength(2);
  FakeWorker.instances[1].complete();
  await next;
  engine.dispose();
});

it('disposes an active refinement and rejects later work', async () => {
  vi.stubGlobal('Worker', FakeWorker);
  const engine = createEngine();
  const pending = engine.evaluate('fen', { compareMove: 'a2a4' });
  const worker = FakeWorker.instances[0];
  expect(worker.postMessage).toHaveBeenCalledWith(
    expect.objectContaining({ compareMove: 'a2a4' }),
  );
  engine.dispose();
  worker.complete();
  await expect(pending).rejects.toThrow('disposed');
  await expect(engine.evaluate('fen')).rejects.toThrow('disposed');
  expect(worker.terminate).toHaveBeenCalledOnce();
});

it('rejects and terminates the worker on onmessageerror', async () => {
  vi.stubGlobal('Worker', FakeWorker);
  const engine = createEngine();
  const pending = engine.evaluate('fen');
  const worker = FakeWorker.instances[0] as FakeWorker & {
    onmessageerror: (() => void) | null;
  };
  expect(typeof worker.onmessageerror).toBe('function');
  worker.onmessageerror?.();
  await expect(pending).rejects.toThrow(/could not be read/i);
  expect(worker.terminate).toHaveBeenCalledOnce();
  engine.dispose();
});
