# Evaluation and falsification

Publish four separate scorecards for paid Game Review parity in free, MIT-licensed OpenChess. Report feature availability, screen and interaction fidelity, factual chess correctness and teaching quality with build, device, corpus date and sample size.

For each platform, count matched, different and unverified [screen states and transitions](screens.md#comparison-protocol) separately. Include the total inventoried, evidence links and observed differences. Verify free access across the flow. Keep unknowns visible even when every tested state matches.

## Ground truth and corpus

Use both legality controls and all 20 candidate outcomes across the [three exact drawing positions](pilot.md#expanded-drawing-defense-check). Record PGN or FEN, en-passant and castling rights, side to move, halfmove clock, relevant history, licenses and reference revisions. Score terminal status and move outcomes with an independent rules implementation/tablebase. The original pilot’s erroneous mate annotation demonstrates why a PGN suffix cannot be the oracle.

Assemble whole games across time controls, ratings, phases and game lengths. Include all-book short games, quiet drawing defenses, winning counterchecks, sacrifices with compensation, errors the opponent missed, forced moves, repeated errors from one decision, incomplete PGNs and unavailable evaluations. Reserve unseen games by game ID and player where possible. Include negative examples for each motif. Publish the sampling rule and exclusions.

## Quality comparison

1. Freeze both outputs for the same games. Record account scope, engine settings, elapsed time and source date. An unavailable comparison is missing data.
2. Two independent reviewers first annotate positions without product verdicts. Then randomize anonymous review excerpts or reconstructed boards. Score legal correctness, strength of demonstrated reply, selection of instructive moment, explanation clarity and actionability separately. Record disagreements; use a third reviewer for adjudication. Full UI identity may be visible during usability testing, so report that separately.
3. For categorical claims publish confusion matrices, raw agreement, ordinal agreement and uncertainty intervals grouped by game. Report any false mate or illegal line separately. For retry record both false rejection of a sound move and false acceptance of a losing one. For score calibration use held-out actual outcomes stratified by rating and time control.
4. Ask players to explain the idea in their own words and solve a new position with the same theme. Measure completion, hint/reveal usage, transfer and time spent. Score disagreement with a competitor separately from chess error. Set target effect sizes and sample sizes before claiming superiority.

## Runtime and UX

Pin browser, device, power mode, engine build/network, threads, nodes/time budget, input and cache state. Measure import-to-first-useful-feedback, total review time, peak memory, UI responsiveness, cancellation and bytes fetched. Compare at equal compute and equal latency. Start exploratory measurements with five cold and five warm runs; publish individual values, medians and tails and increase repetitions for a release decision. Include physical iPhone Safari, short and standard phone screens, desktop and keyboard-only flows. Chromium viewport results alone establish layout at that viewport.

## Initial gates

Zero incorrect terminal mate claims and zero illegal displayed continuations on the locked controls. Accept both drawing replies and reject all three losing replies in the pinned tablebase position. Show partial versus final analysis transparently, and preserve reviewed ply after leaving retry. The current pilot does not establish a pass rate for these prospective feature gates. Retain counterexamples after fixes and link reproducible failures in the handoff.
