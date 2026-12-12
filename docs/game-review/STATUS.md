# Current Game Review status

## First priority

Our first priority is full parity with Chess.com’s paid Game Review, screen by screen and action by action, under the OpenChess name. Make the entire experience free to everyone, open source and MIT-licensed, with no subscription, account requirement or review quota. Track platform-specific gaps in [screen comparisons](parity/screens.md). Full parity remains unverified.

## 2026-12-12 · Fixed mobile reviewer

The [guided review comparison](parity/screens.md#s3-guided-review-comparison--12-december-2026) records the board geometry and remaining differences. S3–S5 keep a fixed square while feedback, moves and actions change. Skills exposes the existing move explanation and opening. Show and Best replay available lines. The options sheet supports flipping the board. No grading changes.

Passed typecheck, 29 tests, license check, production build, desktop and mobile Chromium suites. The mobile suite checks identical board rectangles at 375 × 667 and 390 × 844 through navigation, flipping, coaching lines, retry, sheets and Back. Also checked 320 × 568 and 667 × 375 in light mode. Next, verify Safari safe areas on a phone and compare reference mistake, replay and retry states. Skill grading remains open.

## 2026-12-11 · Mobile Game Review summary

The [summary comparison](parity/screens.md#s2-summary-comparison--11-december-2026) records the new reference and gaps. The coach highlights the highest-loss turning point when available. The filled graph, comparison columns, expandable grades, key moves and game counts reuse existing analysis. No scoring changes.

Passed typecheck, 29 tests, license check, production build and both Chromium suites under /OpenChess/. Mobile checks include exact move selection from a marker and the key list, Back, starting position and grade expansion at 375 × 667 and 390 × 844. Also inspected saved light mode. Next, compare the same game on a physical phone and validate proposed skill and rating metrics before adding them.

## 2026-12-11 · Mobile design update

Applied the approved Classic Refined and Modern Native combination across the library, import, summary, guided review, retry and move list. The sample review keeps its board aligned when entering retry at 390 × 844. Short phones reserve room for the move strip. Analysis and grading remain unchanged.

Checked 12 mobile states in Chromium against the approved OpenChess previews, plus the saved light theme and 375 × 667 layout. See the [updated captures](../design/README.md#current-mobile-interface). Next, verify safe areas and browser navigation on a physical iPhone and compare the same game and ply against paid review captures when available.

## Shipped baseline

Source inspection at [4df64e1](https://github.com/omeshsidda-ui/OpenChess/tree/4df64e12fc3e0de8ff859d62190e306dcf0146d0). The demo uses recorded results. Imported games receive a bounded browser search and selected turning points receive more time. The UI supports replay, retry, sharing and local saves. Ordinary retries check the recommended move. Lichess imports can reuse provider evaluations. [App overview](../../README.md)

The original TypeScript evaluator returns a single line. The reviewer ranks qualifying moves by estimated loss and can describe a mating line, a fork or an immediate capture of the moved piece. Shallow search can change the verdict. Ordinary retries confirm the suggested move and leave other legal moves ungraded. The three verified drawing lessons accept both draws and reject every verified loss. [Engine contract](../../packages/engine-uci/README.md) · [Review code](../../packages/review-engine/src/index.ts)

The [mobile library](../../apps/web/src/ui/MobileGames.tsx) now opens on Home with samples, direct imports, searchable history, board preferences and a resume action for the last mainline position. The [summary](../../apps/web/src/ui/MobileSummary.tsx) compares player accuracy and shows analysis progress. [Guided review](../../apps/web/src/ui/MobileGuided.tsx) uses an illustrated coach, in-board coordinates, move navigation and fixed controls. The dark theme is the first-visit default. On phones the coach appears before the board and retry is the primary action on mistakes. Desktop, mobile and promotion use locally bundled Spatial artwork. [Design guide and historical baseline](../design/README.md)

## Opening trap and drawing defense

Opening recognition keeps the title while the sweep evaluates the decision immediately before a played checkmate. Importing Fool’s Mate surfaces 2.g4 and the played Qh4#. The Ke2 control stays nonterminal. For the [verified Black-to-move lesson](parity/pilot.md), local grading credits Kh6 and Kxg6 and identifies the promotion threat after any of the three losing king moves. Two more verified Black-to-move lessons cover blocking immediate promotion and reaching the promotion square in time. In each of the three positions, retry accepts both draws. For a losing attempt, **Replay punishment** starts with the player’s actual move and steps through the winning promotion. The line is temporary and **Try again** returns to the starting position. Exact grading is scoped to the three verified positions at halfmove clock zero. [Fixtures and evidence](parity/pilot.md#expanded-drawing-defense-check)

## Replayable coaching

For significant errors, **Show consequence** replays the played move and the engine’s reply or a verified continuation. **Show better line** starts from the same position and shows the alternative, including the tested reply when available. Both layouts distinguish engine lines from verified lines. Closing the line restores the reviewed ply. A position can receive **Miss** when a verified mate in one was available and the local search estimates a loss of at least seven percentage points in winning chances after the move played. [Coaching pilot](parity/pilot.md#replayable-coaching-pilot)

## Board interaction

Desktop and mobile share an MIT-licensed react-chessboard adapter with click, keyboard and drag input. A one-move step in either direction slides pieces using the move tree, including both pieces in castling. A direct jump displays the selected position. Reduced motion disables the slide. The app continues to validate moves and handle promotion and retry. [Shared board](../../apps/web/src/ui/ReviewBoard.tsx)

The production build passed typechecking, 29 unit tests, license checks, and both Chromium browser suites. The desktop smoke test measured the knight between squares during a backward step. Additional Chromium checks exercised mouse drag, emulated touch drag at 390 × 844, keyboard retry and reduced motion. Physical iPhone Safari and the mobile layout and button redesign remain open.

## Verification

The mobile redesign passed typechecking, 29 unit tests, license checks, the production build and both Chromium suites under `/OpenChess/`. The [library checks](../../tests/browser/library.cjs) exercise theme and board settings, simulated Lichess results, oversized and valid file imports, resume after reload, search, copy, deletion and browser Back at 375 × 667 and 390 × 844. The build warns about main and openings chunk sizes. See [screen evidence](parity/screens.md) for the limits of the supplied references.

The coaching change passed root and review-package typechecking, 29 unit tests, the production build, license checks, and both Chromium browser suites. The browser tests cover both lines, Escape on desktop, browser Back at both phone widths, leaving an uncertain attempt ungraded, and a tablebase-backed quiet defense after reopening. The full public PGN pilot also surfaced 43...Rxc2 as a Miss and demonstrated 43...Rb5#. Python-chess independently confirmed the game record and the alternative mate.

The drawing-defense expansion passed root and review-package typechecking, 26 Vitest tests, the production build, license checks, and the desktop and mobile Chromium browser suites. The browser tests imported a new lesson, replayed a different losing move from the one in the game, returned from replay via Exit or browser Back, accepted both draws, and repeated the flow after reopening the saved game. Desktop reopened in dark mode. Mobile used 375 × 667 and 390 × 844 viewports.

The independent Syzygy probe checked all 20 legal candidates across the three positions and every ply of each promotion line. Exact grading had zero false rejections and zero false accepts on these fixtures. In the 280 ms local search comparison, the experimental threshold rejected one of six draws and accepted none of the fourteen losses. The comparison and its reproduction commands are in the [pilot](parity/pilot.md#expanded-drawing-defense-check).

For the earlier opening-trap and first endgame changes, typechecking, 23 Vitest tests, the production build, the license check, and both Chromium browser suites passed. At 375 × 667 and 390 × 844 the production app imported Fool’s Mate, kept its opening title and opened guided review at 2.g4. The same suites imported the endgame lesson, tried a losing move, and accepted both draws. Unit tests cover all five legal moves and the Ke2 control.

The previously recorded Chromium run under `/OpenChess/` reached its first evaluation in about 0.31 seconds and finished a 16-ply fixture in about 3.66 seconds on the development machine. The recorded mobile check used a 390 × 844 viewport. Neither result establishes real-phone performance. The [Match Report CI run](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48564742300) passed typechecking, unit tests, production build, and desktop and mobile Chromium smoke checks, including font loading and decoding all twelve Spatial pieces. Physical iPhone Safari remains unverified.

## Research handoff

The [Luna research snapshot](parity/README.md) contains six work packages, a source ledger, actual OpenChess walkthrough and independent ground truth. The [pilot](parity/pilot.md) confirmed the opening trap omission and pinned two valid drawing moves in a Black-to-move endgame. Official web, mobile, and membership guides now confirm Show, Best, mobile retry hints, and published tier differences. Signed-in same-game outputs, exact alternate retry behavior, and hands-on native screens still need direct walkthroughs; record them using [the ledger](parity/sources.md).

## Next engineering task

Capture the paid review flow from entry through completion, including transitions, retry and recovery. Compare matching OpenChess states and prioritize the first verified gap. Capture signed-in Chess.com output for the checked-in public PGN and the drawing-defense controls. Blind-test transfer to fresh positions with the same ideas. Then benchmark stronger local analysis on held-out positions and measure false rejections and false accepts before grading approximate retry alternatives. Physical iPhone Safari and direct competitor walkthroughs remain open. [Implementation order](parity/implementation-map.md)

## Repository handoff

All three design branches were previously merged through PRs #1–3. Main now also includes the iPhone study renderer and parity evidence pilot scripts. Their workflows run on manual dispatch. The renderer publishes screenshots as an Actions artifact. This integration changes tooling and leaves the next Game Review engineering task above in place.

Six historical CI runs failed during Chromium dependency installation. Commit 9266feb pinned Ubuntu 24.04 and later runs passed. A separate failed PR #2 run exposed no job details. Consult the Actions check for the specific commit when investigating a red mark.

The [coaching release](https://github.com/omeshsidda-ui/OpenChess/commit/0ef3f177050d806031757b757f43d4e5442323e2) passed [GitHub Actions](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48731247231) and deployed to Vercel’s `open-chess` project. The `openchess` and `openchessy` deployments failed again, leaving the combined commit status red. Vercel returned 404 for their build logs. The cause remains unverified.
