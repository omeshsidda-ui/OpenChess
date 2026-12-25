// onnxruntime-web ships types only for its root entry; the CPU-only `wasm`
// bundle has the identical public API.
declare module 'onnxruntime-web/wasm' {
  export * from 'onnxruntime-web';
}
