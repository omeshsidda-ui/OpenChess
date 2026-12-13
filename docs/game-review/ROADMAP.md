# Game Review roadmap

Our first priority is full parity with Chess.com’s paid Game Review, screen by screen and action by action, under the OpenChess name. Make the entire experience free to everyone, open source and MIT-licensed, with no subscription, account requirement or review quota.

**Current stage · Phase 5.** [Resume with Skills](NEXT-SESSION.md#next-engineering-task). Build usable first versions across the five phases, then refine individual features with reproducible comparisons. The [research index](reference/README.md) documents behavior and unknowns. Capture a matched paid run before claiming equivalence.

Use the [reuse guide](RESEARCH.md#what-to-use) in every phase. For Skills, build on the local opening index and Lichess tactical examples. Validate the decision behind each award before expanding the catalog. For engine improvements compare against Stockfish.js separately before adding new search code.

## Five implementation phases

| Phase | Already available | Work left |
| --- | --- | --- |
| 1 · Analysis | [Browser engine and budgets](STATUS.md#browser-engine-upgrade--12-december-2026), [distinct alternatives](STATUS.md#distinct-candidates--12-december-2026), decision records and limited defensive checks. | Benchmark stronger competing replies, quiet defenses, time and memory on fresh games and phones. |
| 2 · Classifications and reports | [Ten judgments, highlights, accuracy, experimental ratings and phase assessments](STATUS.md#phase-2-reports-and-stability--12-december-2026). | Measure false positives, missed highlights, repeatability and calibration across playing strengths. |
| 3 · Coaching | Batches 1–4 cover [tactics and quiet decisions](STATUS.md#phase-3-combinations--12-december-2026), [personalized text and recaps](STATUS.md#phase-3-personalized-coaching--12-december-2026), [playback](STATUS.md#phase-3-line-playback--12-december-2026), [visual coaching](STATUS.md#phase-3-visual-coaching--12-december-2026), coach choices, tone, local speech and bubble controls. | Validate real speech, gestures and coaching quality across devices. |
| 4 · Practice and exploration | Retry, two optional hints, reveal, [three exact drawing positions](parity/pilot.md#expanded-drawing-defense-check), paired retry search, [private exploration and engine practice](../../apps/web/src/exploration.ts), legal variations and position links. | [Validate retry thresholds](reference/learning.md#retry-trials) on fresh games. Check [remaining handoffs](reference/journey.md#handoffs-and-return), including annotations, master games and analysis preferences. |
| 5 · Learning and completion | Skills detail sheet, recap, local saves, resume and some settings. | [Skill recognition, points, catalog, mastery and progress](reference/learning.md#skills--f17), Takeaways, Finish and reopening. Check remaining preferences, opening study and repertoire handoffs. |

After Phase 5, audit the [80 indexed checks](reference/README.md) against both layouts. Record implemented behavior, missing work, adjacent services and unknowns separately. Prioritize refinement by measured errors and player impact. Preserve independent fixtures for evaluation.

## First milestone · Paid review experience

Document each [screen and transition](parity/screens.md) by platform, including failures and recovery. Compare matching games and positions, close verified gaps, and publish remaining differences against the [four scorecards](parity/evaluation.md). Require evidence for each claimed match and verify the whole flow without payment or sign-in. Keep improvements beyond the reference in a separate backlog.

## Mobile verification after the redesign

The [library, summary and guided reviewer](../design/README.md) have shipped. Preserve the fixed-board checks at both phone sizes. The next comparison needs a physical phone and matched review states for move feedback, Show, Best, retry, hint, reveal, exit and completion. Record the first verified difference against the [screen inventory](parity/screens.md). Track skill recognition, Brilliant, Great, rating and phase estimates independently of layout.

## Analysis and coaching work supporting parity

[Current status](STATUS.md) records what has shipped. Each milestone below has an observable completion condition.

1. **Capture the baseline.** Assemble complete games and positions spanning a missed punishment, a quiet defense, near-equivalent moves, a false tactical motif and a verdict that changes with deeper search. Record the selected moment, coaching text, replay and retry verdict. Reserve unseen games for later comparisons.
   The [pilot](parity/pilot.md) supplies the first baseline. The all-book mate regression and its legal-escape control now have automated coverage.
2. **Teach the drawing defense.** Three verified positions credit both draws and grade all losses. The retry flow replays a legal winning continuation from the attempted move. Compare transfer to held-out positions in a blind player test.
3. **Benchmark stronger analysis.** The [first browser sample](STATUS.md#candidate-search--12-december-2026) measures first-choice agreement on one game. Compare the local evaluator, pinned reference Stockfish and a permissive WASM candidate. Measure cold start, time to first evaluation, full-review time, memory, tactical agreement and cancellation. Test on a real iPhone as well as desktop. Record budgets and device details so another agent can repeat the comparison.
4. **Explain one critical decision.** The initial replay compares the played move with a stronger alternative and shows the tested reply. Expand the evidence to the opponent’s strongest defense across a held-out set. Include negative examples where a seemingly identical tactic fails. Review lesson accuracy on held-out positions.
5. **Select lessons across a game.** Cover good defenses, quiet moves and conversions as well as tactical errors. Avoid spending multiple lessons on one underlying mistake. Blind-test selected moments and explanations against Chess.com on the same games, with ratings and time controls recorded.
6. **Adapt lessons and practice.** Two optional retry hints and immediate mate recognition have shipped. Use plausible human alternatives and recurring errors to generate retries. Check whether players can recognize the idea in a new position. Track latency and cost so the entire review remains available free.

For app changes, retain browser regression coverage for import, cancellation, saved reviews, sharing and narrow-screen navigation. Run the applicable checks in the [root coding guide](../../AGENTS.md).
