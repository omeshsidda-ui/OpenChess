// Explicit browser surface for `onnxruntime-web` so strict pnpm package
// boundaries do not depend on transitive `onnxruntime-common` types.
declare module 'onnxruntime-web' {
  export interface Tensor {
    readonly data: Float32Array | BigInt64Array | Int32Array | Uint8Array;
    readonly dims: readonly number[];
    readonly type: string;
  }

  export const Tensor: {
    new (type: 'float32', data: Float32Array, dims: readonly number[]): Tensor;
    new (type: 'int64', data: BigInt64Array, dims: readonly number[]): Tensor;
  };

  export interface InferenceSession {
    readonly inputNames: readonly string[];
    readonly outputNames: readonly string[];
    run(feeds: Record<string, Tensor>): Promise<Record<string, Tensor>>;
    release(): Promise<void>;
  }

  export const InferenceSession: {
    create(
      buffer: Uint8Array | ArrayBuffer,
      options?: {
        executionProviders?: readonly string[];
        graphOptimizationLevel?: 'disabled' | 'basic' | 'extended' | 'all';
      },
    ): Promise<InferenceSession>;
  };

  export const env: {
    wasm: {
      numThreads?: number;
      proxy?: boolean;
      wasmPaths?: string | Record<string, string>;
    };
  };
}
