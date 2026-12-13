declare module '*.wasm?inline&url' {
  const dataUrl: string;
  export default dataUrl;
}
declare module '*?url' {
  const url: string;
  export default url;
}
