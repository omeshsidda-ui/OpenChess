# OpenChess progress

See the [roadmap](docs/ROADMAP.md) and [v1.0–v1.1 history](docs/archive/PROGRESS-v1.md). Check local work with `node scripts/agent/context.mjs`. A branch entry here does not establish production status.

## Done

- **v1.2.0** unified Mobile and Desktop UI/UX around single-owner screens and shared primitives (`TopHeader`, `SectionHeading`, `GroupedCard`, `UnifiedGameList`): decluttered Mobile `Home` into a dashboard + 1-tap inline Quick Play launcher (moving Import tiles and Sample Games exclusively to `Review` and removing stacked sticky bottom CTAs for a rock-steady 5-tab bar), flattened `More` (titled `"More"`, merging Lichess OAuth + public usernames into `Accounts & Sync` alongside `Board & Gameplay`, `Review & Coach`, and `About OpenChess`), merged synced feeds and saved device games into one deduplicated game list across Mobile and Desktop, decluttered `DesktopHome` (exposing Sample Games in `ImportDialog`), replaced the static Desktop `Play` menu with a live `[Online | Bots | Pass & Play]` mode switcher beside a stationary board, and hardened zero-specificity `:where(.library)` base resets so lazy-loaded spotlight styles stay intact.

## Next tasks

1. Endgames trainer (`Stockfish 19 Lite` interactive king, pawn, and rook endgame drills) from the [roadmap](docs/ROADMAP.md).
2. Ongoing Game Review coaching calibration (exchange sacrifices, missed wins, and time-sensitive positions) and physical iPhone spot-checks.
