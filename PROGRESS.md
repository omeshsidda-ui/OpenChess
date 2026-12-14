# OpenChess progress

Start here after AGENTS.md. Use detailed docs only for the feature in hand.

## Done

- **Puzzle Path, Trainer Modes & Simplified Solving UX** on `feat/puzzle-path-and-modes`: Added Chess.com-style `Puzzle Path` landing screen (8 tiers `Wood`–`Legend` × 20 levels, Leo/Pip coach bubble, checkered green stepping-stone trail with OpenChess Knight, XP bar, Puzzle Points scaling with difficulty and hints, and `Solve Puzzles` CTA), Lichess-style `Browse` Trainer Menu (`Puzzle Themes` across Mate/Forks/Pins/Skewers/Discovered Attack/Endgames, `Puzzle Streak` with 1 skip & escalating difficulty until 1st mistake, `Puzzle Storm` 3-minute timed blitz with combo time bonuses & -10s penalties, `Puzzle History / Stats`, plus `Daily Puzzle` and `Healthy Mix (Rated)` live mini-board previews), and decluttered active solving (auto-animated setup move, single bold instruction, hidden `Setup:`/`Explore` clutter until solved, 4-action bar, and preserved Mobile fixed board geometry).
- **Unlimited Puzzles** on `feat/puzzles`: Lazy-loaded 476-puzzle Lichess CC0 offline pack (ratings 621–2197 across Mate in 1/2, Fork, Pin, Skewer, Discovered Attack, Endgame), rating-matched solver with alternative checkmate acceptance, theme filters (`All`, `Mate`, `Forks`, `Pins`, `Endgames`), Daily Puzzle, piece-square Hint, wrong-move Retry, Solution replay, 1-tap Explore Position handoff, CC0 board sounds, local Rating/Streak/Solved persistence, Desktop 3-column workspace (`Puzzles`, `Daily Puzzle`, `By Theme`), and Mobile fixed-board layout.
- **Play Bots 2-Step UI & Illustrated Avatars** on `feat/play-bots-ui`: Split Play Bots into Step 1 (Hero Spotlight with white speech bubble, 10 unlocked 600–2200 Elo bots grouped across `Beginner`/`Intermediate`/`Advanced`/`Master` with original Leo/Pip-style SVG portraits, pinned `Choose` and `Continue Game` footer) and Step 2 (Quick Match Options bottom sheet on Mobile / right-panel view on Desktop) while preserving clocks, CC0 sounds, Review handoff, and Mobile's fixed board geometry.
- **Chess.com-aligned Navigation & App Shell** on `feat/chesscom-nav-shell`: Desktop sidebar uses the OpenChess logo to return Home with `Play`, `Puzzles`, and `Learn` hover/click submenus, a `Play Chess` hub beside the board (`Play Bots` live + `Play Online` / `Pass & Play` Coming Soon slots), live `Openings` CC0 explorer, and bottom `Theme` & `Settings`; Mobile uses the 5-tab native bottom bar (`Home`, `Puzzles`, `Review`, `Games`, `More` iOS grouped list) with a pinned `Play` button on Home and unchanged fixed board geometry.
- **Play vs. Bots** shipped on `feat/play-vs-bots` with 6 Stockfish 19 Lite bot presets (800–2200 Elo) using the CC0 opening index, `400–700ms` move delay, non-drifting clocks (`untimed`, `3+2`, `5+0`, `10+0`), Friendly/Challenge modes, strict cancellation, CC0 board sounds, IndexedDB PGN saving, and Game Over → Review handoff across Desktop and Mobile.
- Desktop Home, Summary, and Guided Review now share Mobile's navigation/icon config, coach speech bubble, evaluation chart, player/accuracy comparison, move-grade badges, and tactile button tokens while preserving Desktop's 3-column fixed-board stage and Mobile's fixed geometry.
- Desktop Home and Game Review share a sidebar. The board stays fixed beside scrollable Summary and Guided cards. The layout passed manual preview review and Chromium checks.
- OpenChess branding shipped after manual testing on a physical iPhone. It includes the knight and wordmark on Home and desktop, plus browser and home-screen icons.
- **V1 Game Review is complete.** Skills and Takeaways passed manual testing on a physical iPhone.
- Stockfish 19 Lite runs single-threaded and loads on demand for local analysis. Home skips engine downloads. The original WASM and TypeScript engines remain available as fallbacks. The GPLv3 build includes [source access](SOURCE.txt) and prior MIT notices.
- The feature preview passed manual testing on a physical iPhone in Safari. See the separate [desktop WebKit timings](docs/game-review/STATUS.md#stockfish-preview).
- Opening lookup, ten move labels, accuracy, critical moments, coaching, replay, retry, exploration, practice and sharing have first versions. The coach and grading update added tactical verification, a seven-game benchmark, and a more compact mobile coach bubble. Grading still needs held-out calibration.
- Board polish includes soft move tints, bent knight arrows, animated evaluation, CC0 sounds for one-ply steps in both directions and 16px mobile search and import fields. The preview passed manual Safari testing on a physical iPhone. Desktop and mobile browser tests cover review and fixed board geometry.
- V1 Skills recognizes six skills from verified mainline moves, saves one point per qualifying decision and skill on this device, and links end-of-review Takeaways to the board.
- The [reuse guide](docs/game-review/RESEARCH.md#what-to-use) maps features to open resources. The puzzle fixture and comparison script are development tools only.

## Next tasks

1. Lichess Online Play (`feat/lichess-online`)
2. Held-out grading & Skills calibration
