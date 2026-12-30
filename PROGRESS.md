# OpenChess progress

See [roadmap](docs/ROADMAP.md), [CHANGELOG.md](CHANGELOG.md), and [v1.0–v1.7.1 archive](docs/archive/PROGRESS-v1.md). Keep only the latest 3 releases here (`<= 350` chars per bullet so `SessionStart` never clips).

## Done

- **v1.7.4** (PR #52): Upgraded all shared 3D nav, flyout, time-control, feature, puzzle, watch, and social icons, unified the isometric wooden tier badge, wired 3D icons across Mobile & Desktop hubs/history, and redesigned all 9 bot portraits, Pip, Coach Leo, and the Review hero scene (100% original GPL-3.0-only).
- **v1.7.3** (PR #51): Replaced all flat 2D pawn player avatars across Mobile & Desktop (Play Online, Pass & Play, Review, Bots, Puzzles, Openings, Profile) with the canonical 3D shaded pawn (`PlayerAvatar`) and centralized all player avatars, bot portraits, brand marks, and 3D icons under `apps/web/src/shared/icons/`.
- **v1.7.2** (PR #50): Upgraded Antigravity harness — `/mobile`, `/desktop`, `/fix`, `/ship`, `/audit` slash skills, `apps/web/AGENTS.md` cut 92% (52.7→4.4 KB), `PreToolUse` RAM/`main`/`PATH` hooks, `check-bundles.mjs`, `ui-hygiene.cjs`, `deployment-status --wait`, and `smoke-live.mjs`.

## Next tasks

1. Endgames trainer (`Stockfish 19 Lite` interactive king, pawn, and rook endgame drills) from [roadmap](docs/ROADMAP.md) — start with `/mobile Endgames trainer`.
2. Ongoing Game Review coaching calibration and physical iPhone spot-checks.
