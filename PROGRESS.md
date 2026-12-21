# OpenChess progress

See the [roadmap](docs/ROADMAP.md) and [v1 history](docs/archive/PROGRESS-v1.md). Check local work with `node scripts/agent/context.mjs`. A branch entry here does not establish production status.

## Done

- **v1.1.0** shipped local match resume from Home, finished-game handoff to Review/Games, opt-in Chess.com-style multi-premove queue (Play Online & Bots), unified Settings & Board preferences across Desktop and Mobile, and Play mode consistency fixes (Resign confirmations, inspectable game-over modals, move-1 animation, honest Rated seeks).
- Keep board pieces visible and synced across moves, captures, takebacks and mobile Safari animations by inlining piece SVGs and fixing position lag.
- Developer Experience 2.1 adds Context7 lookup, private completion checks and bounded repairs in isolated workspaces.
- The mobile puzzle branch makes both Back buttons return players to the hub view where they started.
- Game Review restores the game and selected move on Back and Forward in production.
- Developer Experience v2 and the mobile puzzle exploration return fix merged.
- v1 launched with connected Home, online play, Profile & Stats, Pass & Play, bots, puzzles and local Game Review.

## v1.1.1 parity (in review)

- Desktop Game History gains Game Options (Open review, Copy game link, Copy PGN, Delete game with confirm) and a Clear filters reset button; ImportDialog formats `*` results as `—`.
- Puzzles parity: fixed Desktop Explore Position → Return and History replay Back, added Desktop Streak-over Solution button, and brought Flip board, Browse All Modes, level-up banner, and full Storm stats to Mobile Puzzles.
- Review, Openings & Navigation parity: added Desktop Summary Key Moments & Game Stats, Mobile Summary Skills, Mobile Guided `"Try X instead."` + shared `PromotionOverlay` + unlocked More options during retry/explore, symmetric keyboard guards, Openings board move sounds, and Profile & Stats in Mobile More.

## Next tasks

1. **v1.1.2 (Phase 4):** Visual system, Dark/Light contrast polish, unified icons, native dialogs, and accessibility cleanup.
2. Physical iPhone spot-check of solver Back/Explore return and Quick review on fresh games.
