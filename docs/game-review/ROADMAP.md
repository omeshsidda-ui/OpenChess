# Game Review roadmap

Our first priority is full parity with Chess.com’s paid Game Review, screen by screen and action by action, under the OpenChess name. Make the entire experience free to everyone, open source and MIT-licensed, with no subscription, account requirement or review quota.

Use the [reference index](reference/README.md) for the evidence behind each milestone. The [ordered engineering handoff](reference/comparison.md#engineering-order) starts with distinct alternatives, including stronger defenses to apparent sacrifices. Capture a matched paid run before claiming any milestone equivalent.

The [first candidate milestone](STATUS.md#distinct-candidates--12-december-2026) supplies distinct local alternatives. [Phase 2](STATUS.md#phase-2-reports-and-stability--12-december-2026) adds limited defensive checks and initial special grades. [Continue grounded coaching](NEXT-SESSION.md#next-engineering-task).

## Five implementation phases

1. Analysis intelligence. [Browser engine, strength and decision records](STATUS.md#browser-engine-upgrade--12-december-2026) shipped. Extend competing defense tests.
2. Classifications and reports. All ten judgments, critical moments, accuracy, experimental game ratings and phase assessments have first versions. Measure reliability on representative games.
3. Coaching. [Critical decisions and initial tactical patterns](STATUS.md#phase-3-coaching--12-december-2026) support replay. [Defender tactics and quiet decisions](STATUS.md#phase-3-combinations--12-december-2026) have initial coverage. Personalized prompts, opening history and recap have first versions. Interactive demonstrations and [teaching marks](STATUS.md#phase-3-visual-coaching--12-december-2026) are available. Complete coach selection, voice and bubble gestures.
4. Practice and exploration. Assess actual retries and alternatives, hints, analysis, variations and return.
5. Learning and completion. Connect skills, progress, takeaways and remaining settings. Audit all 80 checks before the refinement pass.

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
