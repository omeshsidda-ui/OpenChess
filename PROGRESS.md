# OpenChess progress

See [roadmap](docs/ROADMAP.md), [CHANGELOG.md](CHANGELOG.md), and [v1.0–v1.5 archive](docs/archive/PROGRESS-v1.md). Keep only the latest 3 releases here (`<= 350` chars per bullet so `SessionStart` never clips).

## Done

- **v1.7.1** (PR #49): Desktop Home & 8 custom 3D sidebar/flyout SVG icons (`1052×408` hero, `8×8` board cards, XP bar, aligned Recent Games & Training rail, Dark/Light contrast polish) with 0 Mobile `0 px` regressions.
- **v1.7.0** (PR #48): 6-phase Desktop UI/UX Parity Program (`1280×720` Dark/Light & `1024×720` across Home, Sidebar/Flyouts, Watch Hub, Live Play HUD, Game Review, Openings, Puzzles, Stats, History, and Settings modal).
- **v1.6.0**: Added live-updating **Watch** tab (Events, Live TV, Streamers, Schedule, optional `onlineGameLock`-gated Stockfish eval) and updated Mobile 5-tab bar to `Home · Puzzles · Train · Watch · More`.

## Next tasks

1. Endgames trainer (`Stockfish 19 Lite` interactive king, pawn, and rook endgame drills) from [roadmap](docs/ROADMAP.md) — start with `/mobile Endgames trainer`.
2. Ongoing Game Review coaching calibration and physical iPhone spot-checks.
