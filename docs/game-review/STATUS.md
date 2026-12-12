# Current Game Review status

## First priority

Deliver every player-facing capability of paid Chess.com Game Review in free, MIT-licensed OpenChess. No subscription, account requirement or review quota. **Full parity remains unverified.** See the [approved UI](../design/README.md), [screen evidence](parity/screens.md), [implementation map](parity/implementation-map.md) and [roadmap](ROADMAP.md).

## Research handoff · 12 December 2026

The [reference library](reference/README.md) indexes 80 checks across 17 families, including ten grades, settings, Skills, Takeaways and course deviations. [Comparison at d40487a](reference/comparison.md) separates source inspection from matched behavior. The earlier release checks below describe the app. This documentation pass checked primary sources, links, feature IDs, PGN plies, FENs and legal variations. No app changes or new paid session.

**Next engineering task.** Follow the [handoff and acceptance examples](NEXT-SESSION.md) to establish distinct candidate and defensive lines before fitting special labels. In parallel, capture the [same game and branch trials](reference/trials.md) at matched settings when paid access is available. The current paired score may compare the best move to itself. [Judgment controls](reference/judgments.md) separate published limits from missing rating calibration, sacrifice thresholds and grade precedence.

**Verified baseline.** [Runtime CI at d40487a](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48924258769) passed with 59 tests and both Chromium suites, including PGN recovery. [Research CI at cc06da9](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48929135406) and deployment passed. Counts below belong to their respective releases.

## Shipped baseline

| Release | What players can do |
| --- | --- |
| [Library · c52b48a](https://github.com/omeshsidda-ui/OpenChess/commit/c52b48a05de1f76673c858a5c7ce1e6a83eb6d16) | Start a sample, import by username or PGN/FEN, resume the last mainline move, search saved games and adjust appearance and board preferences. Dark is the default. |
| [Summary · 533a14a](https://github.com/omeshsidda-ui/OpenChess/commit/533a14a41b8894699f6fc9a84de981dd7592cf4e) | Read turning-point feedback, select a move from the graph or ranked list, compare accuracy and eight grades, inspect game counts and start a chronological review. |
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

[Ranking tests](../../packages/engine-uci/src/root.test.ts) cover best, second, worse, ties, bounds and absent alternatives. Node 24 typecheck and 11 engine tests passed. Worker integration and independent tactical measurements remain next.

## Distinct candidates · 12 December 2026

The [worker](../../packages/engine-uci/src/worker.ts) now returns [same-depth candidate lines](../../packages/engine-uci/README.md#distinct-alternatives) for legal played moves. The [tests](../../packages/engine-uci/src/worker.test.ts) replay all three lines, compare separate child searches and cover draws, mates, timeout, history and defenses B1–B5. Node 24 typecheck, 23 engine tests and production build passed. Next preserve the local set alongside provider data and record benchmark limits.
