# Current Game Review status

## First priority

Deliver every player-facing capability of paid Chess.com Game Review in free, open-source OpenChess. No subscription, account requirement or review quota. **Full parity remains unverified.** See the [approved UI](../design/README.md), [screen evidence](parity/screens.md), [implementation map](parity/implementation-map.md) and [roadmap](ROADMAP.md).

## Current checkpoint

**Phase 4 now includes [retry comparisons](#retry-comparisons--13-december-2026) and [local exploration and practice](#exploration-and-practice--13-december-2026). [Next](NEXT-SESSION.md#next-engineering-task) start Phase 5 with Skills.** Phases 1–4 have working first versions. The [roadmap](ROADMAP.md#five-implementation-phases) separates remaining implementation from calibration. See [coach preferences](#coach-preferences--12-december-2026) for local evidence and limits.

The [reuse guide](RESEARCH.md) maps open resources to each feature. The [integration check](#combined-release--13-december-2026) covers the sound and UI worktrees and the first Lichess puzzle comparison.

An earlier app release on 12 December 2026 was [29c1fda](https://github.com/omeshsidda-ui/OpenChess/commit/29c1fda4695b46321e0565091de88055394b5843), including [playback 9807632](https://github.com/omeshsidda-ui/OpenChess/commit/9807632). Local typecheck, 163 tests, license checks, build and both Chromium suites passed. [GitHub CI](https://github.com/omeshsidda-ui/OpenChess/actions/runs/49014262104) and [Vercel](https://vercel.com/omeshsidda-uis-projects/open-chess/AKHJKdj8aNxpTmScUEWEbBLxhYew) succeeded for that SHA. Board rectangles stayed fixed in the additional four-size preview check.

See [board sounds](#board-sounds--13-december-2026) for playback and device verification.

**Reading the history below.** Counts, plans and open questions describe each release at the time. Use this checkpoint and the latest section for each feature. Matched paid trials, physical Safari and independent quality measurements remain open.

## Stockfish preview

On 13 December 2026, a 390 × 844 Playwright WebKit run on Linux without cross-origin isolation took 6.3 s Quick, 8.9 s Deep and 15.5 s Maximum from Open game until the progress indicator cleared. Each fresh page imported the first 80 plies of [the pilot game](parity/fixtures/hikaru-jacky72.pgn) from a local production build under `/OpenChess/`. These are single runs, including initialization and rendering. Physical iPhone performance and real network delays remain unmeasured.

At 280 ms the adapter chose the listed first solution on 24 of 24 [puzzles](RESEARCH.md#reproduce-the-puzzle-comparison). The separate reference picked 23, choosing another mate on 001KR. Across the 30 review positions the adapter returned 30 distinct runner-ups. Against a 50,000-node MultiPV run, 20 first and 16 second choices agreed. Both workers use the same engine. These are timing-sensitive integration checks, not independent evidence of strength or coaching quality.

## Research handoff · 12 December 2026

The [reference library](reference/README.md) indexes 80 checks across 17 families, including ten grades, settings, Skills, Takeaways and course deviations. [Comparison at d40487a](reference/comparison.md) separates source inspection from matched behavior. The earlier release checks below describe the app. This documentation pass checked primary sources, links, feature IDs, PGN plies, FENs and legal variations. No app changes or new paid session.

**Verified baseline.** [Runtime CI at d40487a](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48924258769) passed with 59 tests and both Chromium suites, including PGN recovery. [Research CI at cc06da9](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48929135406) and deployment passed. Counts below belong to their respective releases.

## Shipped baseline

| Release | What players can do |
| --- | --- |
| [Library · c52b48a](https://github.com/omeshsidda-ui/OpenChess/commit/c52b48a05de1f76673c858a5c7ce1e6a83eb6d16) | Start a sample, import by username or PGN/FEN, resume the last mainline move, search saved games and adjust appearance and board preferences. Dark is the default. |
| [Summary · 533a14a](https://github.com/omeshsidda-ui/OpenChess/commit/533a14a41b8894699f6fc9a84de981dd7592cf4e) | Read turning-point feedback, select a move from the graph or ranked list, compare accuracy and eight grades at that release, inspect game counts and start a chronological review. |
| [Guided review · 024b8ac](https://github.com/omeshsidda-ui/OpenChess/commit/024b8ac9105b99a6028391a5a30ccbee6a1f5bfd) | Step through notation, inspect a move in Skills, flip the board, play available lines with Show or Best and retry mistakes. The board stays fixed across transitions. |

The [shared board](../../apps/web/src/ui/ReviewBoard.tsx) uses react-chessboard with local Spatial pieces. Desktop and phone share legal moves, selected position, analysis and retry. One-ply navigation animates pieces, including both pieces in castling. Direct jumps replace the position. Respect reduced motion.

## Analysis and coaching

- The demo uses recorded results. Imported games use a bounded browser sweep, followed by deeper searches of selected positions. Lichess imports can reuse provider evaluations. Critical searches compare a played branch alongside the best line. Shallow results can change. [Engine contract](../../packages/engine-uci/README.md)
- Opening recognition keeps the title while the decision immediately before a played checkmate is assessed. Fool’s Mate surfaces 2.g4 and Qh4#. The Ke2 control stays nonterminal. [Fixtures](parity/pilot.md#positive-and-negative-controls)
- Show replays the played move and consequence. Best starts at the same parent position and plays an alternative. The app distinguishes verified lines from engine lines. A verified missed mate in one can receive Miss when the loss and reply checks pass. [Coaching pilot](parity/pilot.md#replayable-coaching-pilot)
- Ordinary retry accepts the recommendation or an immediate checkmate. Other tries remain ungraded. Three exact king-and-pawn positions at halfmove clock zero accept both drawing defenses apiece. Losing attempts can replay the punishment from the move actually played. Independent checks covered all 20 legal candidates. [Drawing defense evidence](parity/pilot.md#expanded-drawing-defense-check)

## Verification

[CI for 024b8ac](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48918913937) and the Vercel deployment passed. The local release checks included Node 24 typecheck, 29 tests, license checks, build and desktop and mobile Chromium suites under `/OpenChess/`. The build reports large main and opening chunks.

The [mobile suite](../../tests/browser/mobile.cjs) compares the entire board rectangle at 375 × 667 and 390 × 844 across navigation, perspective, coaching, retry, sheets and Back. Additional checks covered 320 × 568 and 667 × 375 light mode, 1.e4 from Black’s side and a reconstructed 5.Bd2. The deployed app retained a 390px square through retry, replay, Back and flip. [Library checks](../../tests/browser/library.cjs) cover settings, imports, resume, history and deletion.

On 12 December the documentation refresh rendered 12 mobile states from the production bundle with fictional history and provider fixtures. See the [screen gallery](../design/README.md#current-mobile-interface). Earlier measurements and release history remain in the [previous handoff](https://github.com/omeshsidda-ui/OpenChess/blob/024b8ac9105b99a6028391a5a30ccbee6a1f5bfd/docs/game-review/STATUS.md) and [session log](../../SESSION_LOG.md).

## Device and comparator checks still open

Verify safe areas, gestures and Back on physical iPhone Safari. Compare the same game, ply and orientation against authorized reference captures of a mistake, Show, Best, retry, reveal and exit. Start with the [public game](parity/fixtures/hikaru-jacky72.pgn) and [drawing controls](parity/pilot.md). Log each missing observation in the [ledger](parity/sources.md).

Open gaps include skill recognition, coach audio and validated grading of alternative retries. The Skills sheet currently exposes move details. Brilliant, Great, Game Rating and phase assessments have [initial implementations](#phase-2-reports-and-stability--12-december-2026) that still need independent validation. No signed-in end-to-end comparison or teaching-quality result is established.

## Recent games · 12 December 2026

Public usernames are opt-in per browser. The indexed feed cache is separate from saved games and reviews. Desktop and mobile Chromium fixtures covered importing two providers, filtering, reload, Black perspective, removal and saved history on the production subpath. [Home capture](../design/screens/recent.png). Verify live publication delay and availability on a normal network. The workspace previously received 403 and 404 responses. Review the [provider guidance](https://support.chess.com/en/articles/9650547-what-is-the-pubapi-and-how-do-i-use-it) on branding and feature names before claiming compliance. The approved review titles are unchanged.

## Candidate search · 12 December 2026

The local worker now returns a full-window played line on refinement. Existing provider scores survive local line supplementation. Run [the comparison](../../scripts/compare-engines.cjs) after building with STOCKFISH_DIR pointing to the bin folder of a separate stockfish@19.0.2 installation. The reference runs only in the benchmark. On Chromium, 12 positions after plies 10 through 120 in steps of ten of [the pilot game](parity/fixtures/hikaru-jacky72.pgn) matched Stockfish 19 Lite single-thread at 50,000 nodes on 6 first choices before and 6 after (280 ms local budget, FEN only). A discarded iteration scored 4/12. This small sample does not establish stronger play. Test held-out positions before claiming rating or special grade calibration.

## Coaching and retry · 12 December 2026

Paired search now informs grading for matching centipawn branches. The reviewer explains specific checks, captures, promotions and attacks from replayed legal moves. Both layouts offer two optional hints. Any immediate legal checkmate passes retry alongside the previous exact defenses. Other alternatives still need independent grading evidence. Node 24 typecheck, 57 tests, production build and both Chromium suites passed, including fixed board geometry through hints and cached results after a simulated 429. Compare the new explanations blind on held-out games.

## Phase accuracy · 12 December 2026

Desktop and mobile now expose [phase counts and accuracy](DESIGN.md#accuracy-by-phase). Typecheck, 58 tests, license checks, production build and both Chromium suites passed. Vite warns about large chunks. A live Chromium import probe here failed at the network layer for Chess.com and returned HTTP 404 for Lichess. Fixture checks establish the app flow only. Next verify both public feeds on a normal network and compare tactical outcomes on unseen games and physical phones.

## Root ranking · 12 December 2026

[Ranking tests](../../packages/engine-uci/src/root.test.ts) cover best, second, worse, ties, bounds and absent alternatives. Node 24 typecheck and 11 engine tests passed. See the completed integration below.

## Distinct candidates · 12 December 2026

The [worker](../../packages/engine-uci/src/worker.ts) now returns [same-depth candidate lines](../../packages/engine-uci/README.md#distinct-alternatives) for legal played moves. The [tests](../../packages/engine-uci/src/worker.test.ts) replay all three lines, compare separate child searches and cover draws, mates, timeout, history and defenses B1–B5. Node 24 typecheck, 23 engine tests and production build passed.

[Refinement](../../apps/web/src/useAnalysis.ts) keeps the 105 ms sweep and 280 ms critical budget. A local set can accompany provider or deeper sweep scores without changing their depth or installing an unrelated paired score. Older reviews need no migration. The [desktop smoke test](../../tests/browser/smoke.cjs) verifies that the saved Fool’s Mate review retains both the punishment and a different second move when Black played best. No grading rules or screens changed. Changed searches can change recommendations and resulting assessments.

### Independent check

Run `STOCKFISH_DIR=/path/to/stockfish/bin node scripts/compare-engines.cjs` after building. To compare, also pass `LOCAL_WORKER` pointing to the saved production worker built at 32025fd. Use a separate stockfish@19.0.2 installation. The [script](../../scripts/compare-engines.cjs) uses Stockfish 19 Lite single-thread, a fresh game per search, 50,000 nodes each for MultiPV 2, single best and the best reply after the actual move. It takes the last same-depth unbounded pair and checks legal local replays. Local searches use FEN only, depth cap 18. This differs from the earlier single-line pilot.

Two runs per build in opposite order on a two-CPU Linux VPS with 3.8 GiB RAM, Chromium 159.0.8154.6 headless, Node 24.24.0. Counts agreed across runs. First and second columns below use exact move matches at the corresponding MultiPV rank. Reply is an independent single-line search. Baseline had no runner-up.

| Sample | First before → after | Second after | Reply before → after |
| --- | --- | --- | --- |
| Pinned game after plies 10 through 120 by tens | 4 → 4 of 12 | 2/12 | 5 → 5 of 12 |
| B1, B2, shared B3/B4 parent and B5 | 3 → 4 of 4 | 2/4 | 2 → 4 of 4 |
| Six additional opening positions H1–H6 | 0 → 0 of 6 | 1/6 | 4 → 4 of 6 |

All 22 roots returned distinct second moves. Both workers matched the single-line first move on 5/12 pilot roots. The new search avoided taking the queen in both Légal controls, finding d6e5 and c6e5 respectively. It still missed the reference runner-up in both. H1–H6 were outside the pilot and unit fixtures. They now count as development examples. Ties and reversals can change exact rank matches. Neither broad strength nor special-grade quality is established.

Mean request time went from 270.9 ms to 281.4–282.0 ms, including first requests of 298–299 ms and 298–310 ms respectively. Refinement now continues after finding mate to evaluate alternatives. Mean completed depth fell from 3.09–3.14 to 2.95–3.00. Maximum sampled total Linux renderer RSS after local requests went from 114 to 116 MiB. This includes browser overhead and can miss transient peaks. A preliminary version averaged depth 2.73 before ordering the previous leaders and reducing unnecessary horizon work.

Node 24 typecheck, all 78 tests, licenses, build and both Chromium suites passed under `/OpenChess/`, including cancellation, persistence and fixed geometry. Desktop smoke logged 340 ms to first evaluation and 3.74 s to completion on its 16-ply fixture. Large bundle warnings remain. Physical phones, deeper held-out games and paid judgments remain open.

## Browser engine upgrade · 12 December 2026

An original [WebAssembly search](../../packages/engine-uci/README.md#webassembly-search) now runs inside the local worker, with a TypeScript fallback. The [benchmark](../../scripts/compare-engines.cjs) adds eight legal short games supplied by Hydrogen and checked with chess.js. T4 ends in mate and has no reply. The 22 earlier roots and these eight examples are now development data.

On the same two-CPU Linux VPS and Chromium 159.0.8154.6 with the previous 280 ms budget, 50,000-node Stockfish 19 Lite protocol and production bundles, the comparison against 6acc2a5 gave the following results. Two runs reversed engine order. Between runs the new kernel also reset its interruption flag on branch entry. The final build is the second measurement.

| Measure | TypeScript baseline | WebAssembly first / final |
| --- | --- | --- |
| Mean completed plies | 2.93 | 4.63 / 4.57 |
| Mean request ms | 281.2 / 281.0 | 281.1 / 280.9 |
| Highest sampled renderer RSS MiB | 116 | 106 |
| Exact first choice, MultiPV | 12/30 | 14/30 |
| Exact second choice, MultiPV | 8/30 | 9/30 then 8/30 |
| Reply after actual move | 15/29 | 19/29 |
| Single-line first choice | 12/30 | 14/30 |

On the eight additional examples first-choice matches rose from four to five against MultiPV. Replies stayed at 2/7. All four sacrifice defenses survived, but B2 switched to Stockfish's second move. Depth increased without sustained improvement in exact runner-up matches. Timing and RSS are samples, not guarantees on phones. No rating or parity conclusion follows.

Typecheck, 29 engine tests and build passed. Next verify strength selection and grading inputs in the app. Keep special grades off.

## Review strength · 12 December 2026

Choose Quick, Deep or Maximum in [Settings](../design/screens/settings.png), mobile More options or beside Analyze game on desktop. Changes apply to the next run. Reopen a saved result without waiting or use Analyze game to recompute. Per-position sweep and refinement budgets in milliseconds are 105/280, 250/750 and 600/1800. These are OpenChess defaults. Device performance affects completed depth. Progress reserves the last 20% for refinement.

[Desktop smoke](../../tests/browser/smoke.cjs) verified a Deep review saved the 750 ms budget with the WebAssembly backend. [Mobile smoke](../../tests/browser/mobile.cjs) exercised Maximum, Back and Quick with fixed board geometry. Both suites and strength storage tests passed. Next verify how additional analysis contributes to grading evidence.

## Decision evidence · 12 December 2026

New reviews can [record the decision context](DESIGN.md#evidence-for-later-classifications) and refine up to two additional successful moves. The parser retains numeric WhiteElo and BlackElo headers. No rating is assumed for an unrated game. [Tests](../../packages/review-engine/test/decision.test.ts) cover a temporary queen deficit, the Légal queen capture versus the searched pawn defense, a Black tie, stale data and illegal lines. This evidence does not assign grades.

Node 24.24.0 and pnpm 11.25.0 frozen install, typecheck, 93 tests, license checks, build and both Chromium suites under /OpenChess/ passed. Desktop smoke logged 343 ms to first evaluation and 2.18 s to completion on its 16-ply fixture. The selector fit at 320, 375, 681, 768, 1024 and 1440 px. Large bundle warnings remain. Test physical phone performance and unseen complete games. Next compare accepting, declining and intermediate moves and record when a deeper search changes the verdict.

## Phase 2 initial classifications · 12 December 2026

The worker retains the previous completed ranking and audits legal defenses at depth four for possible offers. The first grading pass adds Brilliant, Great, conversion Miss and stable tied Best. Local tests passed (95), including two positive queen offers and two controls. These are development cases. See the subsequent reports and stability checks below.


## Ten-grade interface · 12 December 2026

[Shared move labels](../../apps/web/src/ui/moveLabels.tsx) drive the counts, board badges, highlights, move filters and chart markers. All ten grades are available on desktop and mobile. The desktop breakdown starts collapsed to leave room for the coach. The production subpath checks exercise the desktop grade filter and all ten mobile rows. Typecheck, 100 tests, license checks, build and both Chromium flows passed.

The 30-position development benchmark averaged 281.6 ms and 4.53 plies, with 107 MiB maximum sampled renderer RSS. Against Stockfish 19 Lite at 50k nodes the first and second MultiPV matches were 14/30 and 9/30, and replies 18/29. All four sacrifice-control replies matched. The earlier run recorded 14/30, 8/30 and 19/29. These small changes do not establish an improvement. Subsequent eligibility and report results follow.

## Phase 2 reports and stability · 12 December 2026

OpenChess now uses [the published loss bands on its own scale](DESIGN.md#phase-2-scoring-and-reporting), detects stable tied alternatives, and recognizes missed wins and missed escapes after opponent errors. Sole legal replies no longer inflate either accuracy sample. A competing provider or deeper sweep score cannot be silently mixed with the local ranking. A conflicting losing child score at comparable depth or a losing mate vetoes a positive highlight. Positive eligibility is intentionally narrow. No rating-sensitive grade calibration has been established.

[The phase table](../../apps/web/src/ui/PhaseAccuracy.tsx) adds assessments after three scored choices. Estimated game ratings are relative and experimental. They require a completed game, at least eight scored choices per side, measurable errors and eligible Elo tags. The estimates are regularized around the PGN ratings and can round back to those values. They have no measured predictive accuracy. [Tests](../../packages/review-engine/test/reports.test.ts) cover missing and malformed inputs, symmetry and forced moves.

**Development evidence.** Run `node scripts/compare-reviews.mjs` with Node 24 after building. It runs the bundled worker in process against three complete tactical games, comparing Quick and Deep. In the initial run, 77/83 non-book moves had the same label, and both searches highlighted 9.Qd8+ and 10.Bg5+ in game one. A separate Stockfish 19 Lite single-thread MultiPV search at 150,000 nodes confirmed mates in three and two respectively. In game two, 22.Qf6+ had a second forced win with 22.Qf7. Game three had a mate in four with 21.Qxd7+ while the second choice lost by mate in three. These are tactical checks, not verified publisher labels.

Those examples motivated [the seven-ply mate probe](../../packages/engine-uci/README.md#special-judgment-evidence) and [worker regressions](../../packages/engine-uci/src/worker.test.ts). After the change, grade disagreements by game were 2/13, 1/37 and 3/33. The third game's 21.Qxd7+ was Best on Quick and Brilliant on Deep. No sampled move went unscored. A second run on the 30 roots averaged 281.3 ms and 4.50 plies with 107 MiB peak sampled renderer RSS. First, second and reply agreement against Stockfish at 50,000 nodes were 14/30, 8/30 and 18/29. Wall-clock results vary. Search agreement and grade repeatability do not establish grading accuracy. All these games are now development examples.

**Remaining work.** Phase 3 should explain the strongest tested defense and the actual reply separately. Test fresh games beyond tactical miniatures. The small refinement set can miss quiet saves, multiple consecutive highlights can describe the same tactic, and a four-ply audit can miss delayed compensation or a safer quiet win. Broader false-positive and recall measurement, rating calibration, physical phone tests and matched paid reviews remain open.

**Local verification.** Node 24 and pnpm 11.25.0 passed typecheck, 124 Vitest cases, license validation, production build and desktop and mobile Chromium suites on the subpath. The existing bundle-size warning remains. The desktop suite opens a completed rated report. A separate mobile check confirmed the rating and phase rows at 320, 375 and 390 CSS pixels without horizontal overflow. Rebuilding with clang-18 and lld-18 reproduced the module byte for byte.

## Phase 3 coaching · 12 December 2026

Brilliant names the offered piece, acceptance and follow-up. Great compares the next ranked move. Show can now replay a positive highlight. [Controls](../../packages/review-engine/test/special.test.ts) cover declining an offer, stale game evidence, invalid audit data and a quiet save. Typecheck and 58 review tests passed. Those initial controls use synthetic scores.

[Pattern tests](../../packages/review-engine/test/tactics.test.ts) cover absolute pins, forks, skewers, discovered attacks and checks, double checks, checkmate and stalemate. Completed Best lines can now explain these ideas and offer Show for a continuation. Missed recommendations use the same detector. A second [sacrifice control](../../packages/review-engine/test/special.test.ts) distinguishes the Réti–Tartakower game finish from the engine variation.

After building, run `node scripts/compare-reviews.mjs --coaching`. Across the three earlier games, the Opera Game and [Hikaru–Jacky72](parity/fixtures/hikaru-jacky72.pgn), Quick and Deep agreed on 217 of 236 post-book grades. All decisions scored. All 203 replay lines started with the expected move and all 1,065 plies replayed through the app’s move-tree operations. These include 23 positive examples across both settings, counting repeats. The third game's Qxd7+ remained Best on Quick and Brilliant on Deep. This development run preceded final text edits. Search budgets depend on elapsed time. The checks measure legality and grade stability. Explanation accuracy, recall and teaching value need independent samples.

Next cover removing a defender, overload and deflection with counterexamples, then quiet positional choices. Keep browser narration, visual teaching layers and interactive line controls on the roadmap. Physical Safari and paid comparison remain open.

Local checks passed with Node 24, pinned pnpm, typecheck, 132 tests, license validation, production build and both Chromium suites under `/OpenChess/`. The existing bundle warning remains. An extra 1440 × 844 and 390 × 844 import from the position before 9.Qd8+ confirmed the Brilliant explanation, Show through Rd8# and return. The phone board stayed at (0, 261.59375), 390 × 390 including browser Back.

## Phase 3 combinations · 12 December 2026

[Defender checks](../../packages/review-engine/src/defenders.ts) replay the same capture before and after a combination. A sole legal recapture must disappear. The coach can describe removal, deflection, overload, interference and a piece with no safe move. [Combinations](../../packages/review-engine/src/combinations.ts) add king decoys ending in mate, delayed recaptures after check, smothered mate and back-rank mate. Typecheck and 75 review tests passed. Coverage is deliberately narrow, including a three-ply window for defender tactics. Quiet positional lessons follow.

[Quiet coaching](../../packages/review-engine/src/position.ts) describes selected development, castling, pawn structure, rook activity and king moves. [Prevention examples](../../packages/review-engine/test/defenders.test.ts) compare legal replies after a retreat, a block and a new defense. [Position controls](../../packages/review-engine/test/position.test.ts) include both colors, en passant, blocked opposition and the same report with and without completed coaching.

**Paired comparison.** Feed both reviewers the same engine output to isolate changes to coaching. The [comparison script](../../scripts/compare-reviews.mjs) accepts an optional local Vite path to the previous reviewer. Run after the production build from the repository root.

```sh
(
  set -e
  base=$(mktemp -d packages/review-engine/.baseline.XXXXXX)
  trap 'rm -r "$base"' EXIT
  git archive 8f574ec:packages/review-engine/src | tar -x -C "$base"
  REVIEW_BASELINE="/$base/index.ts" node scripts/compare-reviews.mjs --coaching
)
```

In one run across five development games at Quick and Deep, the exact generic Best response occurred 138 times instead of 167 (29 fewer, 17.4%). Feedback changed for 40 of 472 decisions across settings, covering 23 distinct game positions. All 228 lines started on the expected move and all 1,198 plies replayed legally. With identical input, grades, losses, recommendations, accuracy, phase reports, ratings and turning points matched the previous reviewer. Quick and Deep agreed on 208 of 236 labels in this run. Search timing varies with machine load. These measurements cover specificity and stability only. The new defender motifs still need independent examples beyond synthetic controls. Many quiet moves still receive generic feedback.

Next adapt coaching depth to the player while preserving the same facts, lines and grades. Longer combinations, non-mating decoys, strategy beyond immediate board changes, teaching-quality assessment, physical Safari and matched paid review remain open.

Node 24 and pnpm 11.25.0 passed typecheck, 149 tests, license validation, production build and both Chromium suites under `/OpenChess/`. The existing bundle warning remains. An extra passed-pawn check from `7k/8/PK6/8/8/8/8/8 w - - 0 1` verified 1.a7, Show and return at 1440 × 844 and 390 × 844. The phone board remained at (0, 261.59375), 390 × 390 through replay and Back.

## Phase 3 personalized coaching · 12 December 2026

[Coaching depth and recap](../../packages/review-engine/src/narration.ts) add optional rating-based follow-ups, book explanations, last book move, first departure and a summary of turning points, swings and result. [Opening history](../../apps/web/src/data/openingHistory.ts) uses matching local provider games only. Typecheck, 155 tests, licenses, production build and desktop smoke passed. The rating bands are editorial defaults. Learning outcomes, physical Safari, course integration and matched paid comparisons remain open. Next build interactive Show, Hide and Best playback.

The desktop opening position and expanded grade report and the phone summary display the recap. Both mobile widths passed, including the fixed board and an extra remembered-provider history check selecting Qh4# directly. The existing bundle warning remains.

## Phase 3 line playback · 12 December 2026

[Show, Best and Hide](../../apps/web/src/ui/LineControls.tsx) now share temporary branch navigation, interactive notation, keyboard stepping, pause and replay. Best pauses with a concrete idea and a [matched estimate or verified draw](../../packages/review-engine/src/preview.ts) when available. Both layouts restore the original decision. The 1.2-second interval, parent step and return behavior are OpenChess choices. Exact paid timing and branch behavior remain unverified.

Typecheck, 160 tests, licenses, production build and both Chromium suites passed. An extra interruption check at 320 × 568, 390 × 844, 667 × 375 and 1440 × 900 confirmed a fixed board, early Back or Escape and no late timer movement. Moving the Best estimate into the phone evaluation track kept it visible at 320px. Next separate teaching marks from engine recommendations.

## Phase 3 visual coaching · 12 December 2026

[Teaching marks](../../packages/review-engine/src/marks.ts) identify selected attack targets, checks, captures and legal replies. Tap a square named in the explanation to locate it. Desktop and phone users can switch coach marks and the Best arrow independently. Identical arrows share one path. Retry hides both layers.

The browser tests exercise all four settings combinations, square focus, navigation and retry. Unit fixtures include en passant, a mismatched parent and illegal continuations. This measures behavior on known positions. Coverage and precision on fresh games, matched paid comparisons and physical Safari remain open. Next work on original coach options, optional local voice, mute and bubble gestures.

Typecheck, 163 tests, license checks, build and both browser suites passed. A separate preview and interruption check recorded identical board coordinates and dimensions at 320 × 568, 390 × 844, 667 × 375 and 1440 × 900. The existing bundle size warning remains.

## Coach preferences · 12 December 2026

F08.1, F08.7 and F16.7 have first implementations. [Coach settings](../../apps/web/src/ui/Coach.tsx) persist Leo or Pip, Direct or Encouraging, avatar visibility and voice independently of saved games. Tone changes the introduction. Speech defaults off, uses a browser-reported local English voice and stops for navigation, overlays, replay and retry. Unsupported devices retain text. The [guided bubble](../../apps/web/src/ui/MobileGuided.tsx) accepts a downward pull from scroll top or a button to reach settings and analysis. Swipe up or select Restore coach to return.

The [coaching fixture](../../tests/browser/coaching-lines.cjs) exercises remote-only fallback, delayed local availability, cancellation, silent hints, avatar independence, Back and fixed geometry. Real audio, notation pronunciation, physical Safari gestures and matched paid behavior remain unverified. Next compare actual retry attempts, preserving existing exact defenses.

Node 24 and pnpm 11.25.0 passed typecheck, 163 tests, license checks, production build and both Chromium suites at `/OpenChess/`. The existing large-chunk warning remains. The 375 × 667 and 390 × 844 suites checked fixed board rectangles. Additional renders checked 320 × 568, 390 × 844 and 667 × 375. A separate Chromium touch run at 375 × 667 verified both swipe directions and saved choices with the speech API removed.

## Retry comparisons · 13 December 2026

[Retry grading](../../packages/review-engine/src/retry-comparison.ts) uses fresh local search for other legal moves. The [worker](../../packages/engine-uci/src/worker.ts) scores the original recommendation and the attempt at the same depth. Stable near-equal alternatives earn credit. A worse attempt can be replayed with its own legal reply. Missing or conflicting evidence stays ungraded. Exact draws and mate in one remain immediate. Success returns to the reviewed move on both layouts. No saved score changes.

Local typecheck, 169 tests, license checks, production build and both Chromium suites under `/OpenChess/` passed. The [browser fixture](../../tests/browser/coaching-lines.cjs) used real search for Nf6 Qxf7#, simulated close scores for Qe7 and a delayed response after exit. Fixed board checks ran at 375 × 667 and 390 × 844. The Qe7 fixture tests the UI only. The [thresholds](DESIGN.md) need independent calibration and device timing. The existing build size warning remains. Next preserve positions through exploration and return.

## Exploration and practice · 13 December 2026

Open **Explore position** in the desktop coach panel or the guided More sheet. [Exploration](../../apps/web/src/exploration.ts) starts at the selected position with a local engine line. Play best follows the first move. Try another move, rewind or start Practice to take the side to move against the local engine. During practice, suggestions, grades and speech stay hidden. Seeking ends practice. Return, Escape and mobile Back restore the review. [Links](../../apps/web/src/data/share.ts) can carry an optional legal variation and orientation. Existing version 1 links still open. Shared practice lines open in Explore without starting the opponent automatically.

The [browser fixture](../../tests/browser/exploration.cjs) checks the mating line, a different move, engine reply, unchanged resume record, sharing into a fresh profile and return. Additional short, tall and landscape checks covered exiting with a reply pending. See [phone captures](../design/README.md). The engine is approximate. Master-game statistics, annotations, remaining analysis preferences, physical Safari and matched paid comparisons remain open. Next implement Skills recognition and progress.

Typecheck, 171 tests with one worker, license checks, production build, desktop Chromium and both mobile sizes passed under `/OpenChess/`. Two interrupted local checks were rerun. Extra checks at 320 × 568, 390 × 844 and 667 × 375 confirmed unchanged board geometry during exploration, practice and return. The existing large-chunk warning remains.

## Board sounds · 13 December 2026

OpenChess bundles four CC0 wood-board clips by el_boss. Placement plays for ordinary moves, capture also covers en passant, slide marks castling, and board start marks explicitly opening a game. Forward review and replay steps, accepted retries, punishment moves, exploration and engine practice share the same playback. Opening a shared link, resuming a review, stepping backward and jumping multiple plies are silent. The local Board sounds setting is off by default and independent of coach narration. Find it in the desktop header, the mobile More sheet, or Settings → Board. [Source and license](../../apps/web/public/sounds/ATTRIBUTION.txt)

Node 24 typecheck, 171 Vitest tests, license checks, the production build and both Chromium suites passed under `/OpenChess/`. The [audio fixture](../../tests/browser/board-sounds.cjs) checks native MP3 decoding and playback, the first move after reload, preference persistence, touch controls, timed playback, en passant, castling in exploration and fixed mobile geometry through Back. Physical iPhone Safari and a matched reference comparison remain open. The next Game Review task is still [Skills and progress](NEXT-SESSION.md#next-engineering-task).

## Responsive review polish · 13 December 2026

The [desktop workspace](../design/screens/desktop.png) keeps playback in view at 1280 × 720 and 1366 × 768. Scrolling through expanded analysis keeps the board visible. The chart fits at 768px and the theme control names the destination. At 320 × 568 all import sources and Open game fit, and a failed history search offers Clear filters. See [desktop checks](../../tests/browser/smoke.cjs) and [library checks](../../tests/browser/library.cjs).

Typecheck, 169 tests, production build, licenses and both Chromium suites passed, including fixed guided board geometry and Back at 375 × 667 and 390 × 844. Checked both desktop themes and a touch import at 667 × 375. Physical phone keyboards and Safari remain unverified. No judgment or grading changes. The integrated branch includes exploration and return. See the [current handoff](NEXT-SESSION.md#next-engineering-task).

## Combined release · 13 December 2026

Integrated responsive layouts and opt-in board sounds. The tablet sound button now has a 44 × 44 CSS pixel minimum. Updated the desktop capture. The [reuse guide](RESEARCH.md#what-to-use) maps current integrations and external candidates. The 24 CC0 puzzles reproduced byte for byte from the recorded sample and all lines replayed legally. At 280 ms per position, the local worker matched 19–21 published first moves across three runs and Stockfish.js Lite matched 23 each time. These are timing-sensitive development samples. The existing 30-position comparison also completed. No engine or license change shipped.

Node 24 typecheck, 196 tests, licenses and production build passed with the existing chunk-size warning. Desktop and mobile Chromium passed under `/OpenChess/`, including fixed board geometry and Back. See [progress](../../PROGRESS.md) for next tasks. Physical iPhone Safari and matched reference checks remain open.
