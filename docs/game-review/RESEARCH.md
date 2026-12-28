# Open resources for Game Review

**Reuse first.** Before writing a new evaluator, opening book, motif detector, model, corpus or asset, find the corresponding row below. Start with what OpenChess already ships. Prefer a maintained, compatible implementation or dataset when it meets the need. If a candidate falls short, record the specific gap, measurement or license constraint here and implement only the missing part. Continue from the [handoff](NEXT-SESSION.md) without repeating the public research pass.

## What to use

| Feature | Source and adoption decision | Integration point and limits |
| --- | --- | --- |
| Rules and board | **Shipped** · [chess.js](https://github.com/jhlywa/chess.js), [react-chessboard](https://github.com/Clariity/react-chessboard), [Spatial pieces](../../apps/web/src/shared/assets/pieces/spatial/LICENSE) and [CC0 sounds](../../apps/web/public/sounds/ATTRIBUTION.txt) | Reuse [core](../../packages/core/src/index.ts), [ReviewBoard](../../apps/web/src/ui/ReviewBoard.tsx) and [board sounds](../../apps/web/src/boardSounds.ts). Keep board audio independent of coach speech. |
| Opening names and theory | **Shipped** · [Lichess chess-openings](https://github.com/lichess-org/chess-openings/tree/48a8c0e733facfdc9a3723fe882e51ec28014074), CC0 | The [compiler](../../apps/web/src/shared/openings/compile-opening-positions.mjs) indexes legal continuations by position. The pin gives 7,983 positions, 3,865 labeled positions and 3,177 distinct names. Use the existing lookup for transpositions and Book. New revisions need [attribution](../../apps/web/public/openings/ATTRIBUTION.txt) and opening-trap regressions. |
| Opening frequency, results and traps | **Offline candidate** · [Lichess game exports](https://database.lichess.org/#standard). [Opening Explorer](https://github.com/lichess-org/lila-openingexplorer) is an AGPL-3.0 service reference. | Aggregate legal position and continuation counts by source, time control and rating band offline. Drop player identifiers. Publish compact optional summaries with denominators. Distinguish popularity, master play and engine quality. Verify a trap's punishment before teaching it. |
| Tactics, practice and Skills | **Test data integrated** · [Lichess CC0 puzzles](https://database.lichess.org/#puzzles), [24 examples](parity/fixtures/lichess-puzzles.json) | Reuse themes and legal solutions to test the [tactical detector](../../packages/review-engine/src/tactics.ts) and [replay](../../packages/review-engine/src/coaching.ts). A tag can describe a later move. Verify the actual move, targets and outcome before awarding credit. Add negative controls and reserve unseen positions for evaluation. |
| Analysis, alternatives and retry | **Integrated** · [Stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js/tree/6ab3d63f7fe06d609b113f1caff2eac039542843), Lite single-threaded, GPLv3 | The original evaluator missed tactical solutions. Stockfish speaks UCI and needs a [worker adapter](../../packages/engine-uci/src/stockfish.ts) to preserve history, White scores and played lines at equal depth. Keep the original search as fallback and for defense audits. Ship [source and notices](../../SOURCE.txt). |
| Grading, accuracy and position checks | **Offline candidate** · [Lichess CC0 evaluations](https://database.lichess.org/#evals) and [accuracy methodology](https://lichess.org/page/accuracy) | Use depth, nodes, score perspective and MultiPV metadata to select reference lines. Preserve mate signs and terminal mate zero. Never combine an imported score and a local runner-up into one ranking. Compare the documented accuracy curve to our own on whole games. |
| Exact endgames | **Fixture reference** · [Syzygy](https://syzygy-tables.info/) and [Lichess tablebase server](https://github.com/lichess-org/lila-tablebase), AGPL-3.0 server | Extend the [three verified positions](parity/pilot.md#expanded-drawing-defense-check) with checked outcomes for every legal defense. Track side, castling, en passant, halfmove clock and fifty-move rule. Review table files and probing code separately before distribution. |
| Human mistakes and coach prompts | **Offline candidate** · [Maia-2](https://github.com/CSSLab/maia2) publishes MIT code and rapid and blitz weights. [Original Maia](https://www.maiachess.com/) is separate. | Test plausible replies by rating. Check consequences with the engine. Measure model size, browser latency and rating-pool fit before shipping. Feed verified facts into [narration](../../packages/review-engine/src/narration.ts). A predicted human move is not a best-move score. |
| Review flow and grading comparisons | **Behavior reference** · [Chess Review](https://github.com/T-Julsgaard/Chess-Review), GPL-3.0 | Compare the same PGN, ply, perspective, settings and feedback. Reuse compatible resources independently. Check distribution requirements separately for code and assets. |
| Online play & account sync | **Shipped** · [Lichess OAuth 2.0 PKCE](https://lichess.org/api#tag/OAuth) & [Board API](https://lichess.org/api#tag/Board) ([`api-demo`](https://github.com/lichess-org/api-demo) protocol reference only, AGPL-3.0) | Implemented clean-room GPL-3.0-compatible Web Crypto `S256` PKCE (`redirect_uri` computed dynamically) and non-queued ND-JSON streaming client in [lichess/](../../apps/web/src/lichess/index.ts); no AGPL `api-demo` source code is used in GPL-3.0-only OpenChess. Streams bypass `provider-fetch`'s serial queue while sharing `429` cooldowns, and `onlineGameLock` disables Stockfish analysis/hints during live games. |
| Local coach voice | **Shipped** · [kokoro-js 1.2.1](https://github.com/hexgrad/kokoro) & [Kokoro-82M-v1.0-ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) (Apache-2.0), [KittenTTS Nano v0.8 INT8](https://huggingface.co/KittenML/kitten-tts-nano-0.8-int8/tree/84781d74e29ee25217551556398b42f80593a813) (~25 MB, Apache-2.0) + local `window.speechSynthesis` | Lazy-loaded worker in [neuralVoice.worker.ts](../../apps/web/src/shared/coach/neuralVoice.worker.ts) behind a pluggable `TtsBackend` interface with gapless Web Audio scheduling, idle worker teardown, and iOS/Chrome speech guards. Auto-adapts across Desktop WebGPU (`Kokoro-82M fp32` — quantized WebGPU outputs static), CPU/Mobile WASM (`KittenTTS Nano int8`, `numThreads: 1`), and ranked local OS voices (`localService === true`). Zero ONNX weights bundled in `apps/web/public/`. |

## How the pieces fit

1. **At development time**, pin exact source revisions or export dates and hashes. Verify code, weights, data and artwork separately. Keep benchmarks outside the production dependency graph. Store only the smallest useful, reproducible extracts. Keep [notices](../../THIRD_PARTY_NOTICES.md) and the [license generator](../../scripts/licenses.mjs) in sync for shipped material.
2. **In the browser**, core validates the move history. Workers search locally and cancel stale work. The review engine combines verified lines, tactical evidence and opening context to produce judgments, explanations, retry outcomes and skill events. The app owns presentation and local progress. Never send a player's game to a new service or require a paid API. Preserve existing provider imports and optional Lichess evaluation.
3. **Before adoption**, compare strength, errors, mobile memory, download size, cold start, latency and cancellation on the same fixtures. Reject incompatible or unmeasured replacements. Record what shipped, what stays offline and why in [status](STATUS.md). Keep independent tests of teaching quality and [matched behavior](reference/trials.md).

## Reproduce the puzzle comparison

The [fixture](parity/fixtures/lichess-puzzles.json) uses the 1 December 2026 [Lichess puzzle export](https://database.lichess.org/#puzzles), CC0. The first 131,072 compressed bytes had SHA-256 `2a0f720aeeb0617ee27a9f4376c3ccd506f7ff7fa0b4e5a54f740ac521bac6e0`. The [extractor](../../scripts/import-lichess-puzzles.cjs) reads the header and 500 records and takes the first two distinct positions per solver side per theme in the listed order. The input URL rotates. Keep the checked-in fixture for repeat comparisons. Record a new date and hash when refreshing.

With a complete matching export, regenerate into a temporary file and compare before replacing anything.

```sh
zstd -dc lichess_db_puzzle.csv.zst | head -n 501 | node scripts/import-lichess-puzzles.cjs > /tmp/openchess-puzzles.json
diff -u docs/game-review/parity/fixtures/lichess-puzzles.json /tmp/openchess-puzzles.json
```

With Node 24, installed Chromium and the locked dependencies, compare the bundled adapter with a separate instance of the pinned engine. Set `STOCKFISH_DIR` to override the reference bin directory.

```sh
pnpm build
node scripts/compare-engines.cjs --puzzles
node scripts/compare-engines.cjs
```

The first UCI move sets up the decision. Both engines receive only the resulting FEN and a 280 ms search budget. Compare each first choice to the second UCI move. The [fixture tests](../../packages/review-engine/test/lichess-puzzles.test.ts) replay complete solutions. This small development sample measures exact first-move matches, not full puzzle solves, human coaching quality or equivalence to paid review. Omit `--puzzles` for the older 30-position protocol with a 50,000-node Stockfish reference.

## Product comparison

Chess.com’s public [move classification guide](https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-etc) is a starting point for studying expected-points loss and contextual labels. The [ledger](parity/sources.md) distinguishes the initial blocked retrieval from later help articles and supplied screen references. Its private coach logic and production thresholds are unverified. Compare the products on the same held-out games using lesson correctness, understandable explanations, and whether players can solve a related position afterward.
