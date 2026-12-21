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

- Visual & theme polish: unified move-grade tokens across Mobile Guided, added Light-mode coach bubble and White accuracy pill borders, fixed Desktop Lichess disconnect contrast, matched `--board-outline`, selection/destination highlights, and online mini-board to Blue/Wood board themes, decoupled Pass & Play White clock from board colors, removed Mobile piece desaturation/pawn scaling, unified Mobile dark-mode tab bar tokens, raised Play Online dark-mode inactive clock contrast, and respected `data-motion='off'` & `data-highlight='off'` across scrolls, auto-play, and switch transitions.
- Unification & parity fixes (all 30 audit findings resolved): fixed Desktop History `Copy game link` async `#g=` output and upgraded its options menu to native `<dialog>`; made Openings `Explore with Engine` ephemeral with clean PGN headers, preserved flip orientation, and Return back to Openings (and standalone Explore back to origin); added Desktop Home `Pass & Play`, Desktop `Profile & Stats` sidebar nav, Desktop Puzzles browser history sync, and Mobile tab highlight alignment; made Pass & Play game-over modal dismissible (`X`/backdrop/`Escape`) with inspectable board & post-game actions, matched Desktop Pass & Play board size (`592×592`), persisted Desktop Play Online seek config, surfaced Mobile Play Online draw-sent & reconnecting indicators, and added `View in Games` / post-game parity across Play modes.
- Review, Puzzles, Openings & Mobile ergonomics: aligned Mobile Guided Best move arrow and 1-decimal eval with Desktop, added Board & Gameplay settings to Mobile Review `More`, added inline `Analyze`/`Cancel` and phase/rating empty states to Mobile Summary, exposed `Earn skill points` as a synced `.oc-switch` in Coach & Review Settings, added Mobile Streak `Browse`, Desktop Puzzles persistent `Flip`, disabled locked Puzzle Path stones with status labels, added Openings move-1 animation + preset/Pass & Play start sounds + Mobile Openings header tools, enforced `16px` mobile `<select>` font size (preventing iOS zoom), and raised undersized mobile controls to `>= 44×44px`.

## Next tasks

1. User review of the refreshed `feat/v1-1-2-polish` Vercel preview before merging to `main` and cutting `v1.1.2`.
2. Physical iPhone spot-check of solver Back/Explore return and Quick review on fresh games.
