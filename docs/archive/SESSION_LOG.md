# OpenChess session log (Archived)

> [!NOTE]
> Historical session log covering `2026-12-11` through `2026-12-13`. Superseded by [PROGRESS.md](../../PROGRESS.md). Some entries below reflect earlier pre-GPL-3.0-only milestones.

## 2026-12-11 · Replayable Game Review coaching

- Added played and better continuations to desktop and mobile Game Review, including verified mate and drawing lines. Ordinary retry now leaves differences from the recommended move ungraded.
- Added and independently checked a public game fixture at 43...Rxc2. OpenChess identified the missed 43...Rb5# and replayed 44.Bh3+ from the played move. Recorded current Chess.com web, mobile, and paid capabilities in the [evidence ledger](docs/game-review/parity/sources.md).
- Local checks passed for typechecking, 29 unit tests, production build, licenses, Syzygy, the desktop browser flow, and mobile Chromium at 375 × 667 and 390 × 844. The experimental 280 ms cutoff still falsely rejected one of six exact draws and accepted none of the fourteen losses.
- The [coaching release CI](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48731247231) passed. Vercel deployed `open-chess`, while the two recurring deployment failures left the combined status red. The failed build logs were inaccessible.
- The browser session for Chess.com could not start, so the paid same-game verdict and blind player comparison remain open. Physical iPhone Safari was unavailable.
- Next, capture the same-game Chess.com review and measure transfer on held-out positions. [Game Review status](docs/game-review/STATUS.md)

## 2026-12-11 · Session logging policy

- Updated [AGENTS.md](AGENTS.md#session-log) to require entries for meaningful changes, verified findings, decisions, and blockers that affect future work. Routine sessions can skip the log.
- Reconciled the Game Review guide, research index, and [status](docs/game-review/STATUS.md) with the shipped coaching work, verified checks, and remaining comparison. The documentation diff passed `git diff --check`.

## 2026-12-11 · Game Review improvement assessment

- Read the project handoff, research and design docs at `bbd9833` and traced the live analysis and retry code. Refinement starts from the first four turning points found by the shallow sweep. Ordinary retry confirms the recommended move and leaves other legal moves ungraded.
- Recommended a benchmark for same-position candidate analysis as the next engineering step, with multi-answer retry as the first player-facing use. Start with the checked-in public PGN and exact controls, then test held-out games and physical iPhone Safari. Keep signed-in same-game capture as a separate comparison task.
- The public Chess.com web help request returned HTTP 403 in this workspace. The comparison uses the repository's source ledger. No new engine benchmark or signed-in comparison was run.

## 2026-12-11 · Board motion and review controls assessment

- Traced both board renderers and the shared move tree with two GPT-6 Luna subagents. Each renderer mounts piece images in square buttons, which explains the instant position changes. The tree already records parent positions and exact UCI moves for ordinary navigation and temporary coaching and punishment lines.
- Compared react-chessboard, cm-chessboard, and Chessground. Recommended a shared native animation layer driven by actual move transitions and a review-button polish pass in Match Report. Keep react-chessboard as the leading replacement candidate if the board scope grows to drag-and-drop or richer annotations.
- Research only. No dependency or runtime changes were made. Browser and physical-device checks remain for implementation.

## 2026-12-11 · Board library recommendation for drag-and-drop

- With touch drag-and-drop and richer board interactions in scope, recommended react-chessboard 5.12.4 as the first candidate to integrate. Verified its MIT package metadata, React 19 peer compatibility with the app, controlled position API, touch and mouse sensors, square click and drop callbacks, animation options, and custom pieces and arrows.
- Compared the current scoped Chessground package, cm-chessboard, and chessboard-element. Keep OpenChess's move tree and legal-move/retry logic authoritative at the adapter. Mobile touch, keyboard parity, and interrupted replay still need an integration check. No app code or dependencies were changed.

## 2026-12-11 · Chessground licensing assessment

- Checked upstream Chessground's GPL-3.0-or-later terms, GNU GPL sections 5–6 and the GNU GPL FAQ against OpenChess's MIT notice and static Vite distribution. A direct import is a viable GPL distribution path for the combined app, with existing MIT notices and grants retained for OpenChess code. An MIT-only combined release would require a separate license grant or a different board.
- The current build invokes `scripts/licenses.mjs`, which rejects GPL production dependencies and emits only the current project license and third-party notices. A Chessground integration would need an explicit packaging policy change and matching source delivery. No runtime or licensing changes were made.

## 2026-12-11 · Mobile review redesign plan

- Compared the user-provided OpenChess and Chess.com screenshots. The screenshots show different plies, so use matching start, ordinary move, and mistake states for future comparisons. Plan a compact verdict, a stable board and move strip, and a clear primary action with secondary review actions.
- Adopt the selected MIT react-chessboard first through a shared controlled adapter. Then redesign the mobile review using the OpenChess Match Report visual language. Check short-phone fit, press feedback, keyboard access, real touch drag, reduced motion, and replay navigation.
- The screenshots establish layout and hierarchy. Motion and playback quality remain unverified. No app or dependency changes were made.

## 2026-12-11 · Shared animated review board

- Integrated react-chessboard 5.12.4 for desktop and mobile with Spatial pieces, click and keyboard input, and legal mouse and touch dragging. The built-in timer could cut a slide short in Chromium, so the adapter now animates from exact move-tree steps and uses the package to render the board and handle dragging.
- Verified typechecking, 29 unit tests, production build, license checks, desktop and mobile Chromium suites, and a visible intermediate knight position. Also exercised mouse and emulated touch retry, keyboard retry, and reduced motion.
- Physical iPhone Safari and the board-first mobile layout and button polish are the next UI checks and changes.

## 2026-12-11 · Game Review goal audit

- Compared the proposed screen and interaction fidelity goal with both agent guides, Match Report, the research plan, screen specifications and roadmap. The guides still require Match Report. Platform references and the scope of free access remain open.
- Documentation inspection only. No product goal, app or design rules changed. No tests run.

## 2026-12-11 · Paid Game Review parity first

- Updated both agent guides, design guidance, the optional designs skill and Game Review planning documents. Full paid Game Review parity is the first priority for free, MIT-licensed OpenChess. Match Report remains a historical reference.
- Checked local Markdown links and whitespace. Documentation only. Runtime tests were skipped. Signed-in comparisons and physical-device verification remain open.

## 2026-12-11 · Mobile reference review

- Compared eight supplied 588 × 1280 references with MobileGames, mobile navigation and saved evaluations. Home, history and settings have direct examples. The board shots show play and matchmaking. Paid review screens and motion still need references.
- AGY timed out reading the full set, then converted measured spacing for 390px and suggested short-phone checks. A proposed Continue Review action needs persisted move progress. No app changes or runtime tests.

## 2026-12-11 · Mobile library and Game Review redesign

- Implemented the dark-first mobile Home, game history and options, provider shortcuts, file and clipboard import, board preferences, local resume and updated review flow. Integrated AGY drafts for import and summary. Added original knight and coach artwork, bundled Nunito Sans with its OFL notice, and kept the current local analysis engine.
- Verified with Node 24 and pnpm 11.25.0. Typecheck, 29 tests, license checks, build and both Chromium suites passed under /OpenChess/. Mobile coverage includes settings, browser Back, simulated Lichess import, file validation, saved move restoration, game search and deletion at 375 × 667 and 390 × 844. Opened all three additional samples. Captures are in docs/design/screens.
- Paid review states, timing, physical iPhone Safari and exact visual fidelity remain unverified. Compare the same paid review game and move when references are available. Vite still warns about main and openings bundle sizes.

## 2026-12-11 · Main deployment check

- Pushed 9068f95 and confirmed origin/main. The open-chess production alias served the expected asset hashes. Chromium reached Retry mistake from the sample at 390 × 844.
- GitHub Actions run 48883053039 passed typechecking, unit tests and build. Chromium installation was still pending at the handoff check.
- The combined status is red. Vercel reports STATIC_BUILD_NO_OUT_DIR for both openchess and openchessy. They expect public instead of apps/web/dist. If retained, set the output directory on those two projects to apps/web/dist for a repository-root build. No deployment settings changed.

## 2026-12-11 · Mobile Home design studies

- Rendered Classic Refined, Modern Native, Premium Playful and Minimal Sport on the real first-visit dark Home from 9068f95. AGY supplied initial Classic and Sport CSS. At 390 × 844 and 375 × 667 all four fit the sample list above the footer. The current short-phone view needs scrolling to expose the last 42px. Tested the offline comparison viewer on desktop and mobile Chromium.
- Selection, saved-game and light-theme integration remain open. No variant shipped. GitHub Actions run 48883053039 subsequently passed including both browser suites.

## 2026-12-11 · Classic Refined and Modern Native blend

- Combined the centered wordmark, warm palette and dimensional actions with grouped lists and softer surfaces in temporary preview CSS. AGY contributed guided review styling. Rendered 12 dark mobile states from the existing production bundle at 390 × 844 with fictional history and provider examples. Checked all 12 in the gallery at phone and desktop widths.
- The sample board stays aligned between review and retry. Preview only. Persistent integration, light mode and short-phone verification of this combination remain open.

## 2026-12-11 · Approved mobile design integration

- Integrated the selected Classic Refined and Modern Native styles, updated the design guide and captures, and added a browser assertion that the sample list clears the footer. Preview-only data stays out of the app.
- All 12 dark mobile captures matched the approved previews pixel for pixel on the final Chromium run at 390 × 844. Checked light mode and 375 × 667. Freed 12px for the move strip on short phones and confirmed no vertical overflow in the sample guided body or retry.
- Node 24 and pnpm 11.25.0 passed typecheck, 29 tests, license checks, build and both Chromium suites including browser Back under /OpenChess/. Vite still warns about chunk sizes. Physical iPhone Safari and paid review comparisons remain open.

## 2026-12-11 · Mobile Game Review summary

- Reworked S2 only using the supplied summary references and bundled coach and pawn artwork. Updated the design captures and coverage notes. AGY assisted with the key moment and browser Back regression test.
- Node 24 and pnpm 11.25.0 passed typecheck, 29 tests, license checks, production build and both Chromium suites on the subpath. Checked both themes and the expanded table. Vite still reports large chunks.
- The games in the references differ. Same-game scoring comparison, physical Safari, Brilliant, Great, Skills, Game Rating and advanced grades remain open. The two secondary Vercel projects previously expected public instead of apps/web/dist. Verify the main open-chess deployment separately.

## 2026-12-12 · Guided mobile reviewer preview

- Reworked S3–S5 around a fixed board, evaluation bar, coach, move strip and bottom actions. Kept react-chessboard and local art. Added Flip board and a Skills detail sheet. AGY supplied the initial board geometry assertions. Added replay, Skills, perspective and long feedback checks.
- Passed Node 24 typecheck, 29 tests, license checks, build and desktop and mobile Chromium suites under /OpenChess/. Verified 1.e4 from Black’s side and a reconstructed 5.Bd2. The 375px board stayed fixed during a separate frame-by-frame navigation and long-text check. Vite still reports large bundles.
- Owner approved publishing this reviewer directly to main. Physical Safari, full Skills grading and direct reference comparisons for mistakes and retry remain open.

## 2026-12-12 · Reviewer release and design documentation

- Published the approved reviewer as 024b8ac. GitHub verification and the combined deployment status passed. On the live site the board stayed fixed through retry, replay, flipping and browser Back.
- Updated both agent guides, contributor and product guidance, the local visual alternatives skill, web design tokens and Impeccable examples, the screen gallery and the Game Review handoff and research inventory. Retired the old phone wireframes from current guidance. Preserved earlier findings as dated evidence.
- Rendered 12 mobile states from the production bundle, using fictional history and provider data. Checked the 14 gallery images, repository Markdown links and anchors, CSS color values, design metadata and whitespace. Documentation only. Physical Safari and matched reference walkthroughs remain open.

## 2026-12-12 · Recent games discovery

- Walked the existing build in Chromium at 390 and 1280px. A fixture Lichess import opened the mobile summary. Reload retained the selected game in history and cleared the username. Desktop opened the demo. No runtime changes.
- Recommended optional device-local usernames on Home, five completed games per source separate from saved history, and analysis on selection. Reviewed [Chess.com API conditions and caching](https://support.chess.com/en/articles/9650547-what-is-the-pubapi-and-how-do-i-use-it) and [Lichess request limits](https://lichess.org/page/api-tips). Resolve Chess.com naming, UI and non-affiliation requirements before expanding integration.
- Verify live imports and freshness from a normal browser network. Workspace requests returned Chess.com 403 challenges and Lichess 404 responses. No live sync or coaching parity established.

## 2026-12-12 · Provider imports

- Added per-origin queues for imports and cloud evaluation, streamed cancellation, persisted 429 cooldowns and limited finished-game imports across archive boundaries. Antigravity assisted with adapters and fixtures. The queue is tab-local.
- Node 24 typecheck, 38 tests and build passed before the final metadata sorting optimization. All 14 data tests passed after it. Live provider availability remains unverified.

## 2026-12-12 · Personalized dashboard

- Added opt-in usernames, independent IndexedDB feeds, foreground refresh, filtering and player-relative results and orientation. Added provider disclosures. Both production Chromium suites passed under /OpenChess/ with fictional accounts. Captured the 390px Home screen. Added a further rate-limit recovery assertion to rerun with final checks.
- Verify real device storage and live APIs. Provider naming and design review remains open.

## 2026-12-12 · Candidate search

- Added paired root scores and a browser comparison with separately installed Stockfish WASM. A slower experiment dropped exact first choices from 6 to 4 out of 12. Restored the fast quiet-position cutoff and measured 6/12 again. Fixed terminal negative zero found by the new worker test. No Stockfish assets distributed.

## 2026-12-12 · Evidence-based coaching and retry

- Integrated Antigravity-assisted tactical explanations and fixtures with paired centipawn grading, two optional hints, and alternative checkmates. Passed typecheck, 57 tests, build and both production browser suites including browser Back, hints and 429 recovery. Broader grading and teaching results remain unverified.

## 2026-12-12 · Phase accuracy and local verification

- Added a shared phase breakdown with minimum sample sizes. Reconciled the user guide and review handoff. Typecheck, 58 tests, license checks, production build and Chromium desktop and both mobile sizes passed under /OpenChess/. The desktop smoke game reached its first evaluation at 282 ms and completed at 3383 ms in one run. Vite warns about bundle sizes.
- A live browser probe returned a network failure for Chess.com and 404 for Lichess here. Verify both from a normal network, then test physical Safari and matched review outcomes. No supported estimate of player strength or general alternative grading yet.

## 2026-12-12 · Provider recovery

- Replaced the raw browser fetch error with provider-specific connection and PGN guidance. Added a queue recovery regression. Typecheck and all 59 tests passed. This improves the failure path while live availability remains open.

## 2026-12-12 · Paid review reference and next-session workbook

- Used six scoped AGY Hydrogen passes for research and adversarial review, with at most two concurrent jobs on the two-CPU VPS. Checked original pages independently and rejected untraceable links and an illegal proposed chess line.
- Added the [research handoff](docs/game-review/reference/README.md), 80 checks in 17 families, ten label definitions, platform and settings differences, source conflicts, coaching and Skills, a matched-game workbook and a comparison against d40487a. Updated the existing inventory and corrected stale guidance.
- Checked local links and anchors, IDs, table shapes, whitespace and the pinned 130-ply PGN including five parent FENs. Replayed tactical controls using chess.js on Node 24. Documentation only. No application changes, new paid walkthrough or native-device session. Next collect matched results and verify distinct candidate moves before calibrating special grades.

## 2026-12-12 · Fresh-session context

- Linked the [handoff and prompt](docs/game-review/NEXT-SESSION.md) from the project and review guides. Updated web and engine guidance for recent games, phase counts, retry hints and played-move comparisons.
- Checked the refinement and grading paths, local Markdown targets and anchors, 80 indexed checks across 17 families and whitespace. Documentation only. No local runtime tests or app changes.
- Next measure distinct alternatives and defenses at a common completed depth. Matched paid results, physical Safari and live provider checks remain open.

## 2026-12-12 · Define distinct root scores

Added a root ranker that retains the played branch and rejects fail-low bounds. Checked main, the research handoff, VPS and AI allowances. Node 24 typecheck and 11 engine tests passed. Next connect the worker and test legal defenses. Hydrogen supplied fixture suggestions requiring independent checks.

## 2026-12-12 · Search distinct alternatives and defenses

Connected the root ranker to iterative deepening. A failed Légal control exposed a quiet mate after a check evasion. Added bounded detection and terminal checks before static cutoffs. Hydrogen independently reviewed windowing and flagged static scoring in check at the capture cap. The worker now resolves those checks or discards the iteration. Node 24 typecheck, 23 engine tests and production build passed. Remaining work includes integration and benchmark reporting.

## 2026-12-12 · Integrate and benchmark candidate evidence

Retained local rankings beside provider and deeper sweep scores. Added merge tests and browser coverage of persisted played-best and played-mistake records. Node 24.24.0, pnpm 11.25.0, typecheck, 78 tests, license checks, production build and both Chromium suites under /OpenChess/ passed. Large chunk warnings remain. Two paired 22-root runs against external Stockfish 19 Lite returned 22 distinct runner-ups with five exact second-choice matches. Reply agreement improved from 11 to 13, with lower mean completed depth. See docs/game-review/STATUS.md for limits. Next freeze grading evidence and evaluate stability on unseen games. Keep special labels off pending evidence.

## 2026-12-12 · Browser search upgrade

Built a small MIT WebAssembly child search with TypeScript fallback, shared root ranking and history. Hydrogen provided eight legal benchmark inputs and reviewed search boundaries. Verified the en passant normalization concern against chess.js and tested timeout reuse. Typecheck, 29 engine tests and build passed. The final 30-root comparison at 280 ms increased mean completed depth from 2.93 to 4.57 plies and reply matches from 15/29 to 19/29. Second-choice matches stayed at 8/30. See STATUS.md. Next verify review strength and downstream evidence.

## 2026-12-12 · Select local review strength

Hydrogen implemented selector and persistence scaffolding and added tests. Integrated Quick, Deep and Maximum budgets, mobile reruns and progress. Verified Deep in IndexedDB and switched Maximum and Quick in the mobile sheet. Both production Chromium suites passed. Checked widths 320 through 1440 and refreshed the Settings capture. Physical phones remain untested.

## 2026-12-12 · Prepare grading inputs

Preserved PGN rating headers and linked optional evidence to the actual parent, preceding move, game reply, ranked lines and phase. Up to two extra successful decisions can receive deeper searches. No special labels or grading thresholds changed. Hydrogen assisted with rating and preference tests. Frozen install, typecheck, 93 tests, license checks, build and desktop and mobile production Chromium passed. Fixed geometry held through strength selection and Back. Next validate compensation and defensive alternatives on unseen games. Physical phones and matched paid comparisons remain open.

## 2026-12-12 · Phase 2 defensive audit
Added full-window defense checks and conservative classification gates. All 95 local tests passed. Independent comparison and broader calibration remain open.

## 2026-12-12 · Show all ten judgments
Integrated Hydrogen’s badge and filter work. Kept desktop details collapsed after checking the rendered page. Updated the eight-row mobile test to assert the full label sequence. Typecheck, 100 Vitest tests, notices, production build and both browser suites passed. The 30-position rerun showed mixed results, recorded in STATUS. New whole-game checks and report estimates are next.

## 2026-12-12 · Phase 2 reports and defensive checks

Implemented ordinary bands, two-depth tie handling, missed drawing opportunities, forced reply exclusions, phase grades and an explicitly experimental relative game rating. The [design](docs/game-review/DESIGN.md#phase-2-scoring-and-reporting) records assumptions and exclusions. Updated the current screens, reference comparison, implementation map, roadmap and handoff.

Hydrogen supplied synthetic judgment controls and reviewed scoring risks. Added input validation and explicit tests for reply coverage, interrupted audits and swapped tied choices. Compared three tactical games at Quick and Deep. Both runs agreed on 77/83 labels, with different individual disagreements. Separate Stockfish checks exposed a second mating move and a forced queen offer. Added a bounded alternative mate search, depth exception for proven opposite mates and regressions. See [status](docs/game-review/STATUS.md#phase-2-reports-and-stability--12-december-2026) for limits and the separate 30-position comparison.

Typecheck, 124 tests, notices, build, both Chromium suites, mobile report width checks and a byte-identical WebAssembly rebuild passed. Bundle warning persists. Next tackle grounded coaching and new whole-game validation. Rating calibration, matched review evidence and physical Safari checks remain open.

### 2026-12-12 · Phase 3 critical lessons

Connected the audited offer and runner-up to the coach and Show. Kept game replies separate from searched examples. AGY Hydrogen inventoried browser expectations read-only. Typecheck and 58 review tests passed. Tactical patterns, integration checks and broader measurement follow.

### 2026-12-12 · Phase 3 tactical demonstrations

Added [tactical coaching and replay checks](docs/game-review/STATUS.md#phase-3-coaching--12-december-2026) including negative controls for pinned attackers and misleading discovered attacks. The expanded five-game benchmark replayed 203 lines legally. Quick and Deep differed on 19 of 236 grades. Updated the exact missed-fork text assertion to include the attacking piece. Node 24 typecheck, 132 tests, licenses, build and both browser suites passed. Verified the queen offer replay separately on desktop and phone, including Back and fixed board. Next investigate defender tactics, quiet decisions and explanation accuracy on independent games.

### 2026-12-12 · Defender combinations

Added counterfactual legal recapture tests, escape checks, delayed recaptures, king decoys and two mating patterns. AGY inventoried wording assertions read-only. Typecheck and 75 review tests passed. Next add quiet coaching and verify the combined build.

### 2026-12-12 · Quiet coaching and prevention

Added positional explanations and defense comparisons. [Paired measurements](docs/game-review/STATUS.md#phase-3-combinations--12-december-2026) against 8f574ec showed 29 fewer generic Best messages and unchanged grading on the same searches. All 1,198 replay plies passed. Typecheck, 149 tests, licenses, build and both browser suites passed. Verified passed-pawn coaching and replay on desktop and phone with a fixed board. Next personalize explanation depth and test teaching quality independently.

### 2026-12-12 · Coaching depth and recap

Added post-grading narration, verified opening ideas and summary logic. AGY only inventoried browser assertions. Typecheck, 155 tests, licenses, build and desktop checks passed. Mobile history verification follows with the web integration.

### 2026-12-12 · Opening history integration

Connected both layouts and a cancellable local history worker. Mobile checks passed at both sizes after selecting the exact book move in the new history test. Next implement interactive line playback.

### 2026-12-12 · Branch playback

Implemented Show autoplay, preview-first Best, Hide, selectable notation, stepping and reduced-motion handling. AGY reviewed exit paths read-only. Typecheck, 160 tests, licenses, build and both Chromium suites passed. A separate render and interruption check verified four viewport sizes after moving the phone estimate above the coach. Next implement independent visual coaching layers.

### 2026-12-12 · Visual coaching

Added independent coach marks and Best arrows, clickable square references, legality checks and retry suppression. Typecheck, 163 tests, licenses, build and both browser suites passed. The additional interruption check passed at four sizes after restarting the local preview server. Physical Safari and paid comparisons remain open. Next implement coach preferences, local voice and gestures.

### 2026-12-12 · Fresh-session handoff

Reconciled the [handoff](docs/game-review/NEXT-SESSION.md), [current checkpoint](docs/game-review/STATUS.md#current-checkpoint), five-phase roadmap, design, implementation map and guide indexes against main. The latest app commit 29c1fda includes playback 9807632. Its 163 tests, desktop and mobile checks, GitHub CI and Vercel passed. This follow-up changes documentation only. Checked local links and anchors and reviewed the diff. AGY Hydrogen independently checked the next task read-only.

Resume **Phase 3, Batch 4** with coach choices, separate avatar and mute controls, optional local speech and mobile bubble gestures. Extend retry and exploration in Phase 4, then Skills and completion in Phase 5. Calibration, independent teaching tests, physical Safari and matched paid evidence remain open.

### 2026-12-12 · Phase 3, Batch 4

Added Leo and Pip, independent tone, avatar and local voice preferences, silent retry and pull-down controls. AGY Hydrogen inventoried CSS and reviewed interruption paths read-only. Fixed standalone rendering and avoided restarting narration for equivalent voice lists. Updated the screen captures and [handoff](docs/game-review/NEXT-SESSION.md).

Typecheck, 163 tests, licenses, production build and both Chromium suites passed under /OpenChess/. Checked fixed geometry across four phone sizes, touch in both directions, missing speech API and simulated local and remote voices. Real device audio, Safari and matched comparisons remain open. Next evaluate actual retry attempts in Phase 4.

### 2026-12-13 · Compare retry attempts

Added same-depth local comparison, conservative alternative credit, legal consequence replay and cancellation on exit. Both layouts return to the original reviewed move. AGY Hydrogen inventoried retry fixtures read-only. Typecheck, 169 tests, licenses, production build and desktop and mobile Chromium under /OpenChess/ passed. Simulated near-equal scores test the interaction only. Threshold validation, physical phone testing and exploration handoffs remain open.

### 2026-12-13 · Explore a position and practice

Added private exploration with engine lines, Play best, practice against the local engine and shareable variation paths. Kept the original PGN, review, resume point and board geometry. Updated captures and the [handoff](docs/game-review/NEXT-SESSION.md). Typecheck, 171 tests, license checks, build, desktop and both mobile Chromium sizes passed under /OpenChess/ after rerunning interrupted jobs. Tested fresh-profile links and early return at three additional viewport configurations. Next start Skills recognition and local progress. Annotations, master games, calibration and hardware comparisons remain open.

### 2026-12-13 · Open resource inventory

Counted 7,983 indexed positions, 3,865 labeled positions and 3,177 distinct names in the pinned local opening file. Checked upstream Lichess CC0 exports, Stockfish.js Lite and the GPL Chess Review extension against the existing resource inventory. Suggested a browser benchmark and small offline data subsets before any dependency change. Engine distribution licensing and phone performance remain open. No runtime changes.

### 2026-12-13 · Board sound research and implementation

Created the `chess-board-sounds` worktree and updated it through `d46bc9b` for retry, exploration and practice. Verified the [Freesound source pack](https://freesound.org/people/el_boss/packs/30764/) and bundled the four CC0 MP3 previews with per-file notices. AGY Hydrogen surveyed app entry points and verified that chess.js SAN can classify en passant, capture promotions and either castle without replaying the move. Added shared playback, a persistent opt-in switch and an updated mobile Board settings capture. Real iPhone audio and matched reference timing remain open.

AGY’s diff review prompted checks for the first move after reload and opening a game from a line, plus cancellation on retry exit and pause when autoplay enters retry. Node 24 typecheck, 171 tests, license checks, production build and both Chromium browser suites passed at `/OpenChess/`.

### 2026-12-13 · Responsive review and library polish

Created ui-and-ux-polish from local main at 20313d7. Fitted laptop playback and tablet charts, kept the desktop board visible on scroll, clarified theme switching and added history filter recovery. Adjusted small-screen Home and imports and refreshed captures. Typecheck, 169 tests, licenses, build and both Chromium suites passed against the production app after the dev server stopped. Verified landscape touch import and fixed guided geometry in emulation. Safari and physical keyboards remain open. Continue Phase 4 exploration and return.

### 2026-12-13 · Repair Impeccable setup

AGY reviewed the Impeccable setup in ui-and-ux-polish and confirmed the Codex hook uses worktree-relative launcher paths. Installed the project hook, compacted the web design guide after approval, repaired its moved links and refreshed the design examples. The token frontmatter and all original guidance were preserved. Doctor returned no findings at the root or for apps/web. Both hook commands ran on test events. Codex still requires first-time hook approval through /hooks.

## 2026-12-13 · Combined release and shorter startup

- Verified both merged worktrees, refreshed the desktop capture and checked the tablet sound target. Reproduced the 24 Lichess fixtures and ran both engine comparisons. See the [results](docs/game-review/STATUS.md#combined-release--13-december-2026).
- Node 24 typecheck, 196 unit tests, license checks, production build and both Chromium suites passed. Physical iPhone Safari remains open.
- Replaced lengthy startup instructions with [progress](PROGRESS.md) and on-demand references. Future features use a branch and Vercel preview before merge. GPLv3 and Stockfish.js remain proposals only.
