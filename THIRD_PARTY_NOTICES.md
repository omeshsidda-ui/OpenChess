# Third-party notices

This combined OpenChess release uses [GPL-3.0-only](LICENSE). Earlier contributions retain the [original MIT notice](LICENSE-MIT). The runtime uses the following separately licensed components. Upstream license text and copyright notices are retained in the distributed build.

| Component | License | Source |
| --- | --- | --- |
| Stockfish.js 19.0.2, Lite single-threaded. Chess.com, LLC, Nathan Rugg and Stockfish contributors. Lite NNUE by Chris Bao | GPL-3.0 | [Source and build scripts](https://github.com/nmrugg/stockfish.js/tree/6ab3d63f7fe06d609b113f1caff2eac039542843) · [Network and build instructions](SOURCE.txt) |
| Spatial chess pieces, Maurizio Monge | MIT | [Artwork revision](https://github.com/lichess-org/lila/tree/444375493f955e8863cc39b6780a456183a8d3a0/public/piece/spatial) · [Artist](https://github.com/maurimo/chess-art) · [Bundled license](apps/web/src/shared/assets/pieces/spatial/LICENSE) |
| IBM Plex Sans and IBM Plex Mono | SIL OFL-1.1 | [Font revision](https://github.com/IBM/plex/tree/ba3013d72a8419a22c758cc51c44e04ac7ea565b) · [Bundled license](apps/web/public/fonts/LICENSE.txt) |
| React, React DOM, Scheduler | MIT | [React](https://github.com/facebook/react/blob/main/LICENSE) |
| react-chessboard and dnd kit | MIT | [react-chessboard](https://github.com/Clariity/react-chessboard) · [dnd kit](https://github.com/clauderic/dnd-kit) |
| tslib | 0BSD | [tslib](https://github.com/microsoft/tslib) |
| chess.js | BSD-2-Clause | [chess.js](https://github.com/jhlywa/chess.js/blob/v1.4.0/LICENSE) |
| PGN Parser and PGN Types | Apache-2.0 | [PGN Parser](https://github.com/mliebelt/pgn-parser) · [PGN Types](https://github.com/mliebelt/pgn-types) |
| Dexie and Dexie React Hooks | Apache-2.0 | [Dexie](https://github.com/dexie/Dexie.js/blob/master/LICENSE) |
| Lucide | ISC, with MIT notices for icons derived from Feather | [Lucide](https://github.com/lucide-icons/lucide/blob/main/LICENSE) |
| Chess Puzzle Blitz SFX, el_boss | CC0-1.0 | [Freesound pack](https://freesound.org/people/el_boss/packs/30764/) · [Per-file credits](apps/web/public/sounds/ATTRIBUTION.txt) |
| Lichess opening names and lines | CC0-1.0 | [Pinned source](https://github.com/lichess-org/chess-openings/tree/48a8c0e733facfdc9a3723fe882e51ec28014074) · [CC0 text](apps/web/public/openings/CC0.txt) |
| Lichess puzzle database extract | CC0-1.0 | [Lichess puzzles (2026-12-01 export)](https://database.lichess.org/#puzzles) · [Attribution](apps/web/public/puzzles/ATTRIBUTION.txt) · [CC0 text](apps/web/public/openings/CC0.txt) |
| Kokoro.js 1.2.1 and Kokoro-82M-v1.0-ONNX weights (fetched on demand in browser) | Apache-2.0 | [kokoro-js](https://github.com/hexgrad/kokoro) · [ONNX model](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) |
| KittenTTS Nano v0.8 INT8 weights (fetched on demand in browser) | Apache-2.0 | [KittenTTS](https://github.com/KittenML/KittenTTS) · [Pinned ONNX model](https://huggingface.co/KittenML/kitten-tts-nano-0.8-int8/tree/84781d74e29ee25217551556398b42f80593a813) |
| Transformers.js (`@huggingface/transformers`), Phonemizer | Apache-2.0 | [Transformers.js](https://github.com/huggingface/transformers.js) · [phonemizer](https://github.com/xenova/phonemizer) |
| ONNX Runtime Web (`onnxruntime-web`, `onnxruntime-common`) | MIT | [ONNX Runtime](https://github.com/microsoft/onnxruntime/blob/main/LICENSE) |

The local evaluator loads unmodified Stockfish.js assets on demand and uses chess.js for move legality and history. Optional Coach Voice neural synthesis fetches pinned Kokoro-82M (WebGPU) or KittenTTS Nano v0.8 INT8 (WASM) ONNX weights directly into local browser cache without sending any game or text data to a remote TTS service. Browser imports contact the selected external chess service.

## Nunito Sans

Latin variable weights from @fontsource-variable/nunito-sans 5.3.1. [SIL Open Font License 1.1](apps/web/public/fonts/NunitoSans-LICENSE.txt).
