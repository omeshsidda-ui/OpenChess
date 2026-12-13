# OpenChess progress

Start here after AGENTS.md. Use detailed docs only for the feature in hand.

## Done

- Stockfish 19 Lite runs single-threaded and loads on demand for local analysis. Home skips engine downloads. The original WASM and TypeScript engines remain available as fallbacks. The GPLv3 build includes [source access](SOURCE.txt) and prior MIT notices.
- The feature preview passed manual testing on a physical iPhone in Safari. See the separate [desktop WebKit timings](docs/game-review/STATUS.md#stockfish-preview).
- Opening lookup, ten move labels, accuracy, critical moments, coaching, replay, retry, exploration, practice and sharing have first versions. The coach and grading feature branch adds tactical verification, a seven-game benchmark, and a more compact mobile coach bubble. Grading still needs held-out calibration.
- Board polish includes soft move tints, bent knight arrows, animated evaluation, CC0 sounds for one-ply steps in both directions and 16px mobile search and import fields. The preview passed manual Safari testing on a physical iPhone. Desktop and mobile browser tests cover review and fixed board geometry.
- The [reuse guide](docs/game-review/RESEARCH.md#what-to-use) maps features to open resources. The puzzle fixture and comparison script are development tools only.

## Next tasks

1. Check move labels and coaching against held-out games using the stronger engine.
2. Build Skills recognition and local progress on a separate branch. Verify the actual move and targets with positive and negative examples before crediting a skill. See [Skills details](docs/game-review/NEXT-SESSION.md#next-engineering-task).
