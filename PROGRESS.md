# OpenChess progress

Start here after AGENTS.md. Use detailed docs only for the feature in hand.

## Done

- Local review runs in browser workers with custom WASM search and a TypeScript fallback. OpenChess remains MIT-licensed.
- Opening lookup, ten move labels, accuracy, critical moments, coaching, replay, retry, exploration, practice and sharing have first versions. Grading and coach quality still need calibration.
- Responsive UI polish and optional board sounds are integrated. Desktop and mobile Chromium tests cover the review flow and fixed board.
- The [reuse guide](docs/game-review/RESEARCH.md#what-to-use) maps features to open resources. The 24 Lichess puzzles and Stockfish comparison are development tools only.

## Next three tasks

1. If approved, create a Stockfish feature branch. Review contributor rights, GPLv3 terms, notices and corresponding source delivery before changing the license or dependency allowlist.
2. On that branch, lazy-load Stockfish.js Lite single-threaded in the worker. Verify score conversion, played and alternative lines, cancellation and fallback. Compare the 24 puzzles and 30 review positions, then test the Vercel preview on iPhone before merge.
3. Build Skills recognition and local progress on a separate branch. Verify the actual move and targets with positive and negative examples before crediting a skill. See [Skills details](docs/game-review/NEXT-SESSION.md#next-engineering-task).
