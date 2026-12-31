# OpenChess progress

See [roadmap](docs/ROADMAP.md), [CHANGELOG.md](CHANGELOG.md), and [v1.0–v1.7.3 archive](docs/archive/PROGRESS-v1.md). Keep only the latest 3 releases here (`<= 350` chars per bullet so `SessionStart` never clips).

## Done

- **v1.7.6** (PR #54): Unified Mobile Game Over modal across Play Bots, Pass & Play, and Play Online with 3D avatars, winner crown highlight, instant local stats (moves, lazy opening/time, material), Coach Leo teaser, 1-tap Game Review with clean Back return, Trophy/Options reopen, and suppressed stale Lichess reconnect banners.
- **v1.7.5** (PR #53): Added a 20-cue polyphonic micro-audio engine (7 CC0 MP3s + 14 zero-asset procedural Web Audio cues for premoves, illegal drops, low-time, win/loss, draw offers, puzzles, and skills) plus a 7-pattern semantic haptic system with a persisted Board & Gameplay toggle across live play, puzzles, and review.
- **v1.7.4** (PR #52): Upgraded all shared 3D nav, flyout, time-control, feature, puzzle, watch, and social icons, unified the isometric wooden tier badge, wired 3D icons across Mobile & Desktop hubs/history, and redesigned all 9 bot portraits, Pip, Coach Leo, and the Review hero scene (100% original GPL-3.0-only).

## Next tasks

1. Endgames trainer (`Stockfish 19 Lite` interactive king, pawn, and rook endgame drills) from [roadmap](docs/ROADMAP.md) — start with `/mobile Endgames trainer`.
2. Ongoing Game Review coaching calibration and physical iPhone spot-checks.
