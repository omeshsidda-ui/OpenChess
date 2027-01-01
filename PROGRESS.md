# OpenChess progress

See [roadmap](docs/ROADMAP.md), [CHANGELOG.md](CHANGELOG.md), and [v1.0–v1.7.5 archive](docs/archive/PROGRESS-v1.md). Keep only the latest 3 releases here (`<= 350` chars per bullet so `SessionStart` never clips).

## Done

- **v1.7.9** (PR #57): Split Mobile Profile from Stats on <= 680px: full-screen chess-pattern banner, PlayerAvatar with online dot, Lichess joined/flag/name metadata, tinted Streak/Puzzles/Skills tiles, deterministic local Milestones, reused Ratings/Friends/Game History rails with cross-screen friend sync, and clean signed-out flow.
- **v1.7.8** (PR #56): Added native bottom-sheet swipe-to-dismiss, interactive left-edge swipe-back on non-board pushed routes with 400 ms fallback, unified Dark/Light tactile 3D CTA tokens, curated Pawn–Queen odds presets in Play Bots and Pass & Play (PGN FEN + Review handoff), and Watch pulsing LIVE dot with optional live move sounds.
- **v1.7.7** (PR #55): Added Puzzle Path return motion (node-clear burst, parabolic knight hop, rolling XP/points), Level/Tier/Prestige intro-to-idle celebration modals, 5-tier evolving StreakFlameIcon, interactive tappable scenery (cottage, bench, pond, tree), 8-tier Puzzle Roadmap sheet, and live Home tier badges.

## Next tasks

1. Endgames trainer (`Stockfish 19 Lite` interactive king, pawn, and rook endgame drills) from [roadmap](docs/ROADMAP.md) — start with `/mobile Endgames trainer`.
2. Ongoing Game Review coaching calibration and physical iPhone spot-checks.
