# OpenChess progress

See the [roadmap](docs/ROADMAP.md) and [v1 history](docs/archive/PROGRESS-v1.md). Check local work with `node scripts/agent/context.mjs`. A branch entry here does not establish production status.

## Done

- **v1.2.0** unified Mobile and Desktop UI/UX around single-owner screens and shared primitives (`TopHeader`, `SectionHeading`, `GroupedCard`, `UnifiedGameList`): decluttered Mobile `Home` into a dashboard + 1-tap inline Quick Play launcher (moving Import tiles and Sample Games exclusively to `Review` and removing stacked sticky bottom CTAs for a rock-steady 5-tab bar), flattened `More` (titled `"More"`, merging Lichess OAuth + public usernames into `Accounts & Sync` alongside `Board & Gameplay`, `Review & Coach`, and `About OpenChess`), merged synced feeds and saved device games into one deduplicated game list design across Mobile and Desktop, decluttered `DesktopHome` (removing duplicate Game History, Sample Games, and bottom Import blocks while exposing Sample Games in `ImportDialog`), and replaced the static Desktop `Play` menu with a live `[Online | Bots | Pass & Play]` mode switcher beside a stationary board.
- **v1.1.2** shipped Phase 4 visual/token polish and resolved all 30 unification audit findings across Desktop and Mobile: fixed Desktop History share links (`#g=...`) and native `<dialog>` options menu, ephemeral Openings Explore→Return with preserved flip orientation, dismissible Pass & Play outcome modal + centered `592×592` Desktop board, Mobile Play Online mid-game draw-sent/reconnecting indicators and Desktop seek persistence, post-game `View in Games`/Rematch parity, Mobile Guided Best move arrow + 1-decimal eval + Board & Gameplay settings in `More`, Mobile Summary inline `Analyze`/`Cancel` + phase/rating empty states, synced `Earn skill points` switch, Desktop Puzzles browser history + persistent Flip, Mobile Streak `Browse`, locked Puzzle Path stone labels, Openings move-1 animation/audio/header tools, crisp Mobile pieces, `16px` mobile `<select>` anti-zoom, `44×44px` mobile touch targets, and unified Dark/Light theme tokens.
- **v1.1.1** shipped Desktop/Mobile parity across Game History (Desktop options menu with Copy Link/PGN & Delete + Clear filters), Puzzles (Desktop Explore→Return & History Back fixes, Desktop Streak Solution, Mobile Flip/Browse/Level-up/full Storm stats), Review (Desktop Key Moments & Game Stats, Mobile Summary Skills, Mobile Guided `"Try X instead."`, shared `PromotionOverlay`, unlocked More options during retry/explore, symmetric keyboard guards), Openings board sounds, and Profile & Stats in Mobile More.
- **v1.1.0** shipped local match resume from Home, finished-game handoff to Review/Games, opt-in Chess.com-style multi-premove queue (Play Online & Bots), unified Settings & Board preferences across Desktop and Mobile, and Play mode consistency fixes (Resign confirmations, inspectable game-over modals, move-1 animation, honest Rated seeks).
- Keep board pieces visible and synced across moves, captures, takebacks and mobile Safari animations by inlining piece SVGs and fixing position lag.
- Developer Experience 2.1 adds Context7 lookup, private completion checks and bounded repairs in isolated workspaces.
- The mobile puzzle branch makes both Back buttons return players to the hub view where they started.
- Game Review restores the game and selected move on Back and Forward in production.
- Developer Experience v2 and the mobile puzzle exploration return fix merged.
- v1 launched with connected Home, online play, Profile & Stats, Pass & Play, bots, puzzles and local Game Review.

## Next tasks

1. Physical iPhone spot-check of solver Back/Explore return, Mobile `<select>` anti-zoom, and Quick review on fresh games.
2. Endgames trainer or next player-facing milestone from the roadmap.
