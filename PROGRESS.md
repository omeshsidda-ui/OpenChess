# OpenChess progress

See the [roadmap](docs/ROADMAP.md) and [v1 history](docs/archive/PROGRESS-v1.md). Check local work with `node scripts/agent/context.mjs`. A branch entry here does not establish production status.

## Done

- **v1.1.1** shipped Desktop/Mobile parity across Game History (Desktop options menu with Copy Link/PGN & Delete + Clear filters), Puzzles (Desktop Explore→Return & History Back fixes, Desktop Streak Solution, Mobile Flip/Browse/Level-up/full Storm stats), Review (Desktop Key Moments & Game Stats, Mobile Summary Skills, Mobile Guided `"Try X instead."`, shared `PromotionOverlay`, unlocked More options during retry/explore, symmetric keyboard guards), Openings board sounds, and Profile & Stats in Mobile More.
- **v1.1.0** shipped local match resume from Home, finished-game handoff to Review/Games, opt-in Chess.com-style multi-premove queue (Play Online & Bots), unified Settings & Board preferences across Desktop and Mobile, and Play mode consistency fixes (Resign confirmations, inspectable game-over modals, move-1 animation, honest Rated seeks).
- Keep board pieces visible and synced across moves, captures, takebacks and mobile Safari animations by inlining piece SVGs and fixing position lag.
- Developer Experience 2.1 adds Context7 lookup, private completion checks and bounded repairs in isolated workspaces.
- The mobile puzzle branch makes both Back buttons return players to the hub view where they started.
- Game Review restores the game and selected move on Back and Forward in production.
- Developer Experience v2 and the mobile puzzle exploration return fix merged.
- v1 launched with connected Home, online play, Profile & Stats, Pass & Play, bots, puzzles and local Game Review.

## v1.1.2 polish (in review)

- Visual & theme polish: unified move-grade tokens across Mobile Guided, added Light-mode coach bubble borders, fixed Desktop Lichess disconnect contrast, matched `--board-outline` and online mini-board to Blue/Wood board themes, kept Lichess dark-mode active tab color consistent, and respected `data-motion='off'` & `data-highlight='off'` across scrolls and animations.
- Icons, dialogs & accessibility: standardized Flip Board (`ArrowUpDown`), Pause (`Pause`), and Puzzle Themes (`SlidersHorizontal`), upgraded `PromotionOverlay` to native `<dialog>` with Escape/backdrop cancel, added Escape close to Desktop flyouts and Mobile Play Online options popover, fixed `PuzzleBrowse` list semantics, and synced design doc paths.

## Next tasks

1. Independent UI/UX parity audit pass across Desktop and Mobile before cutting `v1.1.2` / sharing publicly.
2. Physical iPhone spot-check of solver Back/Explore return and Quick review on fresh games.
