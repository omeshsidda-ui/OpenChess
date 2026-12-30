# OpenChess progress

See [roadmap](docs/ROADMAP.md), [CHANGELOG.md](CHANGELOG.md), and [v1.0–v1.6 archive](docs/archive/PROGRESS-v1.md). Keep only the latest 3 releases here (`<= 350` chars per bullet so `SessionStart` never clips).

## Done

- **v1.7.3** (PR #51): Replaced all flat 2D pawn player avatars across Mobile & Desktop (Play Online, Pass & Play, Review, Bots, Puzzles, Openings, Profile) with the canonical 3D shaded pawn (`PlayerAvatar`) and centralized all player avatars, bot portraits, brand marks, and 3D icons under `apps/web/src/shared/icons/`.
- **v1.7.2** (PR #50): Upgraded Antigravity harness — `/mobile`, `/desktop`, `/fix`, `/ship`, `/audit` slash skills, `apps/web/AGENTS.md` cut 92% (52.7→4.4 KB), `PreToolUse` RAM/`main`/`PATH` hooks, `check-bundles.mjs`, `ui-hygiene.cjs`, `deployment-status --wait`, and `smoke-live.mjs`.
- **v1.7.1** (PR #49): Desktop Home & 8 custom 3D sidebar/flyout SVG icons (`1052×408` hero, `8×8` board cards, XP bar, aligned Recent Games & Training rail, Dark/Light contrast polish) with 0 Mobile `0 px` regressions.

## Next tasks

1. Endgames trainer (`Stockfish 19 Lite` interactive king, pawn, and rook endgame drills) from [roadmap](docs/ROADMAP.md) — start with `/mobile Endgames trainer`.
2. Ongoing Game Review coaching calibration and physical iPhone spot-checks.
