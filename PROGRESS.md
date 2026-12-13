# OpenChess progress

Start here after AGENTS.md. Use detailed docs only for the feature in hand.

## Done

- The Stockfish preview lazy-loads single-threaded Lite for local analysis, with WASM and TypeScript fallbacks. The GPLv3 build includes [source access](SOURCE.txt) and prior MIT notices.
- Opening lookup, ten move labels, accuracy, critical moments, coaching, replay, retry, exploration, practice and sharing have first versions. Grading and coach quality still need calibration.
- Responsive UI polish and optional board sounds are integrated. Desktop and mobile Chromium tests cover the review flow and fixed board.
- The [reuse guide](docs/game-review/RESEARCH.md#what-to-use) maps features to open resources. The puzzle fixture and comparison script are development tools only.

## Next three tasks

1. Test the feature preview on physical iPhone Safari, including a 40-move PGN at each strength, cancel, retry and exploration. See the [WebKit timings](docs/game-review/STATUS.md#stockfish-preview).
2. Review label calibration with the stronger engine before a separate merge decision.
3. Build Skills recognition and local progress on a separate branch. Verify the actual move and targets with positive and negative examples before crediting a skill. See [Skills details](docs/game-review/NEXT-SESSION.md#next-engineering-task).
