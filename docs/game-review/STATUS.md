# Current Game Review status

## First priority

Deliver every player-facing capability of paid Chess.com Game Review in free, MIT-licensed OpenChess. No subscription, account requirement or review quota. **Full parity remains unverified.** See the [approved UI](../design/README.md), [screen evidence](parity/screens.md), [implementation map](parity/implementation-map.md) and [roadmap](ROADMAP.md).

## Research handoff · 12 December 2026

The [reference library](reference/README.md) indexes 80 checks across 17 families, including ten grades, settings, Skills, Takeaways and course deviations. [Comparison at d40487a](reference/comparison.md) separates source inspection from matched behavior. The earlier release checks below describe the app. This documentation pass checked primary sources, links, feature IDs, PGN plies, FENs and legal variations. No app changes or new paid session.

**Current engineering handoff.** [Local WebAssembly](#browser-engine-upgrade--12-december-2026), [strength settings](#review-strength--12-december-2026) and [decision evidence](#decision-evidence--12-december-2026) are in place. The [initial classifications](#phase-2-initial-classifications--12-december-2026) include Great and Brilliant with limited coverage. Continue matched trials when authorized paid access becomes available.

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

Open gaps include skill recognition, Brilliant and Great, Game Rating, calibrated phase grades, coach audio and validated general alternative grading. The Skills sheet currently exposes move details. Compare stronger analysis on held-out positions before assigning estimated grades. No signed-in end-to-end comparison or teaching-quality result is established.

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

The worker retains the previous completed ranking and audits legal defenses at depth four for possible offers. The first grading pass adds Brilliant, Great, conversion Miss and stable tied Best. Local tests passed (95), including two positive queen offers and two controls. These are development cases. Next check new whole games, quiet saves, missed conversions and false positives before calibration. Game rating remains open.


## Ten-grade interface · 12 December 2026

[Shared move labels](../../apps/web/src/ui/moveLabels.tsx) drive the counts, board badges, highlights, move filters and chart markers. All ten grades are available on desktop and mobile. The desktop breakdown starts collapsed to leave room for the coach. The production subpath checks exercise the desktop grade filter and all ten mobile rows. Typecheck, 100 tests, license checks, build and both Chromium flows passed.

The 30-position development benchmark averaged 281.6 ms and 4.53 plies, with 107 MiB maximum sampled renderer RSS. Against Stockfish 19 Lite at 50k nodes the first and second MultiPV matches were 14/30 and 9/30, and replies 18/29. All four sacrifice-control replies matched. The earlier run recorded 14/30, 8/30 and 19/29. These small changes do not establish an improvement. Next test eligibility and reports.
