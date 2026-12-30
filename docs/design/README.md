# OpenChess interface guide

Use this guide for the approved **Classic Refined + Modern Native** interface. Start with the screen you are changing. The [web design system](../../apps/web/DESIGN.md) describes the visual rules and [shared CSS tokens](../../apps/web/src/shared/styles/design-tokens.css) supply runtime values. The [review engine design](../game-review/DESIGN.md) covers scoring and coaching logic.

## Current mobile interface

At **680 CSS px and below**, the app uses separate library, summary and guided screens. Wider windows use the [desktop workspace](../../apps/web/src/features/review/ReviewWorkspace.tsx). Keep both layouts on the same game, review and selected move.

| Home | Summary | Guided review |
| --- | --- | --- |
| ![Connected Home with ratings and the Play action](screens/home.png) | ![Coach, chart and player comparison](screens/summary.png) | ![Guided blunder with board and retry controls](screens/guided.png) |

| State | OpenChess captures | What to preserve |
| --- | --- | --- |
| S1 · Home | [Connected Home](screens/home.png) · [Historical resume](screens/resume.png) · [Historical recent games](screens/recent.png) | Rigid 3-band anti-pull-down shell (fixed header + inner `.mobile-home-scroll` with `overscroll-behavior-y: none` + floating `Play` CTA above the steady 5-tab bar). Signed-out shows `Stats` / `Sign In` + `2×2` feature grid; signed-in shows avatar + streak + `Friends` header, horizontal peek carousels (`Puzzles` woodland hero, `Ratings`, `Friends`), and 4-row `Game History` with accuracy / Review Star + `View All Games`. Tapping `Play` pushes the dedicated full-screen `Play` page (`Choose Time` bottom sheet, `Start Game`, `Play a Friend`, `Play Bots`, `Pass & Play`). Import tiles and Sample Games live on the Review tab. |
| S1 · My Games | [Game History](screens/history.png) · [Options](screens/options.png) | Unified deduplicated feed + saved games archive with header Import & Search tools, per-side accuracy when available, result pill and overflow actions. Confirm deletion. |
| S1 · Import | [PGN / FEN](screens/import.png) · [Provider selection](screens/select.png) | Keep the chosen source, editable input, upload and paste actions, saved/sample games, errors and game selection together. Preserve the screen beneath the dialog. |
| S1 · More & Settings | [Settings](screens/settings.png) · [Coach settings](screens/coach-settings.png) · [Board](screens/board.png) | Flattened More hub titled `"More"` grouping Profile & Stats, unified Accounts & Sync (Lichess OAuth + public usernames), Dark mode, Board & Gameplay, Review & Coach, and About OpenChess. |
| S2 · Game Review | [Summary](screens/summary.png) · [Expanded](screens/summary-expanded.png) | Coach and evaluation graph first. Align White and Black across players, accuracy, all ten grades, phase grades and accuracy with sample counts, eligible experimental game ratings and game stats. Keep Start review visible while content scrolls. |
| S3 · Guided | [Book move from Black’s side](screens/guided-book.png) · [Blunder](screens/guided.png) · [Bubble controls](screens/coach-tools.png) | Back, centered title, move list and options. Score inside the evaluation bar, verdict and coach above the board, centered notation and actions below. |
| S4–S5 · Practice and exploration | [Retry](screens/guided-retry.png) · [Moves](screens/moves.png) · [Explore](screens/explore.png) · [Practice](screens/practice.png) | Replace the controls in place through both hints and Reveal. Preserve the originating move across temporary lines, retry and dismissing a sheet. Selecting another move intentionally changes the position. |
| S6 · Return | [Continue Review](screens/resume.png) | Distinguish leaving a review in progress from finishing it. Temporary branches must never replace the saved mainline position. |

The [v1 screenshot gallery](../../README.md#screenshots) shows current desktop and mobile layouts. Auxiliary views here include earlier captures of navigation and controls. Mobile captures use a 390 × 844 CSS px viewport, except the book move at 390 × 799. History and provider examples use fictional data. The sample is Scholar’s Mate. These are OpenChess renders. Use the [evidence ledger](../game-review/parity/sources.md) and [screen comparisons](../game-review/parity/screens.md) for what the reference establishes.

## Desktop workspace

Desktop Home, Game History, and Profile & Stats share the `170px` left sidebar (semantic icon tints preserved when active, Watch sky-blue, logo active-box cleared, `8px` hover flyouts) and a unified `1092px` content shell (`20px / 800` headings). Desktop Home pairs a `248px` quick-links column (quick-seek chips when signed in + 3D-icon mode actions) and 3D-icon hero cards with zebra `Recent Games`, compact 6-pool `Ratings`, and live `Friends` presence/Challenge rail. Play Online, Play Bots, Pass & Play, Live Watch, Openings, Puzzles Solver, and Game Review share unified `5px`-radius desktop panels (`350px`–`376px`, borderless dark surface), White/Black `BotClock` side pills, `DesktopLiveMovePanel` figurine SAN move browsing (`Live` pill, 4-button transport, keyboard stepping), `CapturedPiecesRow`, `EndGameKingBadges`, and `48px`/`56px` 3D bevel CTAs. Summary scrolls inside its card and keeps Start review visible (hiding raw `idle · 0%` output). The Settings modal uses `#262421` (`10px` radius), a centered board preview, and `48×24px` `#81B64C` pill switches. The theme button names the mode it will switch to.

## Two different Game Review screens

**Summary** answers “What happened?” Show the highest-loss available turning point, analysis progress or errors, and the White-perspective evaluation. A graph marker and its key-moment row must open the same ply. Start review begins with the first key move in game order when available. Preserve gaps in evaluation data and use an em dash when accuracy is unavailable.

The summary can show all ten move grades, with phase accuracy and experimental game ratings where analysis supports them. Game stats reports moves, captures and checks.

**Guided review** answers “What should I look at here?” Use a matching grade symbol in the coach and on the destination square. Keep both notation arrows available for individual moves. Next advances to the next key moment. Retry takes priority on a qualifying mistake. Skills currently opens move details, player names and opening information. Show and Best replay the played and better lines when available. Keep unavailable actions visibly disabled. The options sheet includes Flip board and Board sounds. On desktop, the sound control sits in the header.

## Fixed board contract

**At a fixed viewport the board must move 0 px and resize 0 px.** Measure the outer square’s x, y, width and height. Pieces, highlights and arrows may change inside it. Changing perspective keeps the frame in place.

- Keep the board in its own grid track. Derive size from viewport space and safe areas. Let long explanations scroll inside the coach bubble. Keep player rows and variable-height action groups out of the space above the board.
- Use the full width at 375 × 667 and 390 × 844. Recalculate for a real viewport change. Short landscape layouts can place controls beside the board. A modal may cover the frame without shifting it.
- Preserve the frame through move changes, live evaluation, long feedback, replay, retry, reveal, success, sheet open/close and browser Back. A retry begins at the parent position with no answer arrow. Keep coordinates, slides and arrows consistent with orientation.

## Verification

Use the [web guide](../../apps/web/AGENTS.md) for file ownership and [contributor checks](../../CONTRIBUTING.md#verify-changes) for commands. Compare the same game, ply, perspective, viewport and theme. Verify short phones, light mode, reduced motion, focus, touch, long player names, errors, promotion and Back. State explicitly whether each check used Chromium emulation or hardware.

Update affected captures when a screen changes. Render the actual app with deterministic fixtures, wait for fonts and transitions, and keep private player data out of evidence. For requested alternatives use the [local designs skill](../../.agents/skills/designs/SKILL.md), adapted from [David Ondrej’s MIT-licensed revision](https://github.com/davidondrej/skills/tree/e358988f76eb6b257efdcad51409e6003189383e/skills/designs). For optional design audits, install Impeccable globally (`npx impeccable install -y --scope=global` or `npx skills add pbakaus/impeccable`) and run it against `apps/web` alongside `apps/web/.impeccable/design.json`.

### Remembered usernames

[Recent games on Home](screens/recent.png) shows two fictional public feeds. Choose a provider, enable Remember on this device and find games. Mobile `More -> Accounts & Sync` (or `Accounts` on `Recent Games`) and Desktop `Settings` let players add or remove remembered usernames. Cached feeds (`db.feeds`) stay separate from permanent `db.games` history in storage while `UnifiedGameList` merges and deduplicates them chronologically in the UI (`4` rows on Mobile Home, `5` rows on Desktop Home, and the full searchable/filterable archive in Games / Game History). Selecting a game starts analysis and puts the remembered player at the bottom. A manual lookup leaves existing feeds alone.
