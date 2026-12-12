# Matched review workbook

[Research index](README.md) · [Classification hypotheses](judgments.md) · [Existing pilot and tablebases](../parity/pilot.md) · [Quality protocol](../parity/evaluation.md)

**Evidence level.** The game and lines below were checked with the repository’s pinned chess.js 1.4.0 on Node 24 on 12 December 2026. That establishes legal positions and listed terminal states. No paid verdicts were observed. The drawing fixture additionally has prior independent tablebase evidence. A displayed move suffix alone is insufficient evidence of mate.

## First full-game capture

Use the [pinned public game](../parity/fixtures/hikaru-jacky72.pgn), [original game](https://www.chess.com/game/live/132172223047). White jacky72 2883, Black Hikaru 3237, 60 seconds, 0–1, 130 plies. File SHA-256 `70e0da7e1a7151e99b8ee85c088d9d5cd45d66ad48c6fc9a89a0ca60509316f0`. An archived spectator view and an owner review can differ. Verify identities, moves, time control and rating source. This PGN lacks per-move clocks.

Ply 0 is the initial game position. At ply n the move has been played. Each FEN in this table is the **parent** at n−1. Start both products with White below, then repeat with Black below. Keep side filtering independent.

| ID | Ply and action | Parent FEN | Question to resolve |
| --- | --- | --- | --- |
| P1 | 15 · 8.h6 | `r1bqk1nr/p3ppbp/2p3p1/3p3P/8/2N5/PPP1PPP1/R1BQKB1R w KQkq - 0 8` | Where did Book end? Is the pawn advance described, and what opening statistics appear? |
| P2 | 29 · 15.Bxf8 | `r1b1nrk1/p3p1Bp/2p2ppP/3p4/3Q4/q1P5/P1P1PPP1/R3KB1R w KQ - 0 15` | Continue through Kxf8. Record material before and after the recapture. Does the coach distinguish trading from giving away a bishop? |
| P3 | 58 · 29…Nf2+ | `r7/1b2k2p/7P/1P3p2/p2pn3/3K4/P1P1B3/1R5R b - - 1 29` | Check and attack on h1. Compare a demonstrated line with actual 30.Kxd4 Nxh1. Does the explanation identify both targets? |
| P4 | 96 · 48…f1=Q | `8/kb6/8/3n4/P7/1K1R4/5pB1/2r5 b - - 6 48` | Continue 49.Bxf1 Rxf1. Record phase, grade and handling of immediate recapture. A disappearing queen alone does not prove sacrifice quality. |
| P5 | 130 · 65…Rh2+ | `8/8/kn6/3b4/8/6Rr/3K4/8 b - - 17 65` | Finished game with check. Compare final action, result, report, reopening and saved ply. |

Record the product’s actual key list before selecting the checkpoints. If none offers Retry, choose the first eligible mistake in the game and log its parent. If no retry exists, preserve that negative observation and use another authorized game. Never silently substitute a different position.

## Sacrifice controls

| ID | Starting FEN and legal continuation | What the board proves |
| --- | --- | --- |
| B1 | `5r1k/6pp/7N/3Q4/8/8/8/6K1 w - - 2 2` · 2.Qg8+ Rxg8 3.Nf7# | The knight guards g8. Rxg8 is the only legal reply to the queen offer. The knight then mates. Compare the role of obvious mate, material surplus and phase before expecting Brilliant. |
| B2 | `5r1k/6pp/8/3Q4/8/8/8/6K1 w - - 2 2` · 2.Qg8+ | Remove the knight. Both Rxg8 and Kxg8 are legal. The mating explanation from B1 is false here. |
| B3 | `rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5` · 5.Nxe5 Bxd1 6.Bxf7+ Ke7 7.Nd5# | Légal pattern. The attacked piece is the queen on d1, not the moving knight. Taking the queen permits this mate. |
| B4 | Same parent as B3 · 5.Nxe5 dxe5 6.Qxg4 | A legal alternative to taking the queen exists. The attractive played line alone does not establish forced mate or a badge. |
| B5 | `r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 4 5` · 5.Nxe5 Nxe5 | Replace 4…g6 with 4…Nc6. Black can recapture with the knight. Recheck the tactic against this defense. |

Reconstruct B1 with 1.Nh6+ Kh8 from `5rk1/5Npp/8/3Q4/8/8/8/6K1 w - - 0 1`. Kh8 is forced. Reconstruct B3 and B4 from 1.e4 e5 2.Nf3 d6 3.Bc4 Bg4 4.Nc3 g6. Use setup positions for legality checks even if the publisher rejects them. Missing review eligibility is a separate result.

## Other decision controls

| ID | Input | Oracle and use |
| --- | --- | --- |
| M1 | 1.f3 e5 2.g4 Qh4# | Verify the decision at ply 3 even inside a named opening. The outcome is checkmate. |
| M2 | 1.f3 e5 2.g4 Nc6 | Same parent before Black’s second move. Qh4# was available. Record Miss eligibility without assuming that an unfinished game is accepted. |
| M3 | 1.e4 e5 2.f3 Nc6 3.g4 Qh4+ | Ke2 is the only legal reply. No mate. Distinguishes a sole legal move from a hard-to-find sole saving move. |
| T1 | `7k/5Q2/6K1/8/8/8/8/8 w - - 0 1` | Qf8# and Qg7# independently mate. Qe6 stalemates. Ideal for retry alternatives and a no-legal-replies false positive. |
| T2 | `8/8/6P1/7k/4K3/8/8/8 b - - 0 1` | Kxg6 and Kh6 draw. Kg5 loses, with 2.g7 Kh6 3.g8=Q+ as one line. Repeat the other two [verified positions](../../../packages/review-engine/src/drawing-defenses.json). |

## Capture sheet

Make a fresh copy for each product, build, tier and run. Use anonymized identifiers for private material. Keep credentials and unapproved recordings out of Git. Record unknown, absent, inaccessible and ineligible separately.

| Field | Value to record |
| --- | --- |
| Run | Date and timezone, device, OS, app/browser version, locale, viewport, theme, account tier and remaining allowance |
| Input | Game ID, PGN hash, starting FEN and prior moves, clock data, ratings and source, role, orientation, focus side |
| Analysis | Quick, full or cached, engine and strength as displayed, settings snapshot, elapsed to first and stable results, repeat number |
| Summary | Both accuracies, counts per grade, estimated ratings, phase values and symbols, ordered key plies, remaining points, takeaways |
| Event | Feature ID, mainline ply, local branch step, parent and displayed FEN, SAN, UCI, user input, enabled actions, state after, evidence time |
| Judgment | Grade, score unit and side, recommendation, response and legal continuation, what the coach asserts, marks, voice, hint level |
| Retry | Attempt, correctness, displayed score or adjusted accuracy, replay, next action, original position on exit, saved state on reload |
| Evidence | Source or authorized recording ID and timestamp, reviewer, contradiction, confidence, independent oracle and unresolved question |

### First comparison run

1. Freeze inputs and capture both summaries before exploring. Keep original order and classification counts. Capture the first book exit, positive key and error. Run the [branch test](journey.md#the-branch-test) and [retry trials](learning.md#retry-trials).
2. Reopen after one skill claim and after completion. Repeat with matched engine settings. Vary one factor per subsequent run. Do not infer a rating effect from edited PGN headers unless the reference actually reads them.
3. Pilot across twenty complete games if available. Include fast and slow play, different strengths, routine and tactical wins, quiet saves, long endings, short games and few-error draws. Keep synthetic controls separate. A target sample is not a measured result.
4. Hold out whole games, players where possible and near-duplicate tactics before tuning. Keep the existing pilot and the twelve [engine samples](../STATUS.md#candidate-search--12-december-2026) in development only. Include natural negative examples. AS offers a way for an authorized Diamond member to find rated Brilliant examples by type and speed. That selected collection cannot estimate prevalence or false positives.
5. Publish the denominators. For labels use a confusion matrix and per-class precision and recall. For moments use exact-ply coverage, ordering and duplicate lessons. For accuracy and rating report absolute error and signed bias by cohort. For retries count false acceptance, false rejection and ungraded attempts separately. Compare legal outcomes and blind teaching scores independently from agreement. Use the [four scorecards](../parity/evaluation.md).

**Stop rule for a claim of equivalence.** A matching number on a demo, a matching label on one position or a passing UI test cannot establish general agreement. Report unsupported populations, unstable outputs and missing controls. Reserve any claim of superior teaching for independent player evidence.
