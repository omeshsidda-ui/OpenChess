# Game Review roadmap

[Current status](STATUS.md) records what has shipped. Each milestone below has an observable completion condition.

1. **Capture the baseline.** Assemble complete games and positions spanning a missed punishment, a quiet defense, near-equivalent moves, a false tactical motif and a verdict that changes with deeper search. Record the selected moment, coaching text, replay and retry verdict. Reserve unseen games for later comparisons.
   The [pilot](parity/pilot.md) supplies the first baseline. The all-book mate regression and its legal-escape control now have automated coverage.
2. **Teach the drawing defense.** The first verified endgame credits both draws and grades all three losses. Extend this to unseen positions. Show a legal continuation and explain the consequence for each choice. Confirm the behavior through the normal review entry point and after reopening the game.
3. **Benchmark stronger analysis.** Compare the local evaluator, pinned reference Stockfish and a permissive WASM candidate. Measure cold start, time to first evaluation, full-review time, memory, tactical agreement and cancellation. Test on a real iPhone as well as desktop. Record budgets and device details so another agent can repeat the comparison.
4. **Explain one critical decision.** Compare the played move, a sound alternative, and the opponent’s strongest defense. Link each factual claim to replayable board evidence. Include negative examples where a seemingly identical tactic fails. Review lesson accuracy on held-out positions.
5. **Select lessons across a game.** Cover good defenses, quiet moves and conversions as well as tactical errors. Avoid spending multiple lessons on one underlying mistake. Blind-test selected moments and explanations against Chess.com on the same games, with ratings and time controls recorded.
6. **Adapt lessons and practice.** Use plausible human alternatives and recurring errors to generate retries. Check whether players can recognize the idea in a new position. Track latency and cost so the core review remains available free.

For app changes, retain browser regression coverage for import, cancellation, saved reviews, sharing and narrow-screen navigation. Run the applicable checks in the [root coding guide](../../AGENTS.md).
