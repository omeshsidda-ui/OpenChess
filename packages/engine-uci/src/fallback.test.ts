import { expect, it, vi } from 'vitest';

it('retains played and distinct lines when the browser blocks WebAssembly', async () => {
  const worker = {
    postMessage: vi.fn(),
    onmessage: null as null | ((event: unknown) => void),
  };
  vi.stubGlobal('self', worker);
  const compile = vi
    .spyOn(WebAssembly, 'Module')
    .mockImplementation(function () {
      throw new Error('blocked');
    });
  try {
    await import('./worker');
    worker.onmessage!({
      data: {
        fen: '6k1/8/8/8/8/8/N2r2PP/7K b - - 0 1',
        compareMove: 'd2d1',
        depth: 2,
      },
    });
    const { result } = worker.postMessage.mock.calls[0][0];
    expect(result.candidates.backend).toBe('typescript');
    expect(result.comparison.mate).toBe(-1);
    expect(result.candidates.runnerUp.pv[0]).not.toBe('d2d1');
  } finally {
    compile.mockRestore();
    vi.unstubAllGlobals();
  }
});
