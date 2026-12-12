# Chess.com Game Review parity research plan

Resume from the [indexed checks](reference/README.md) and [matched trials](reference/trials.md). Check [current status](STATUS.md) before collecting more evidence.

## Outcome and scope

Our first priority is full parity with Chess.com’s paid Game Review, screen by screen and action by action, under the OpenChess name. Make the entire experience free to everyone, open source and MIT-licensed, with no subscription, account requirement or review quota. Record platform and tier differences and adjacent dependencies. Measure feature coverage, screen and interaction fidelity, chess correctness and teaching quality separately. Keep beyond-parity ideas in a separate backlog.

Use the [approved screens](../design/README.md) as the OpenChess baseline and the [ledger](parity/sources.md) for comparator evidence. For guided transitions record the board rectangle before and after each action at the same viewport. A still image cannot verify motion.

The [first research snapshot](parity/README.md) records results, fixtures and outstanding evidence. This is the plan for the research sprint. Its candidate topics are questions to investigate. The [current handoff](STATUS.md) records shipped OpenChess behavior. The [roadmap](ROADMAP.md) governs implementation.

## Orchestration

The lead owns the source ledger, feature IDs, corpus, and final synthesis. For this planning pass, the latest available Luna was `gpt-6-luna`. At execution time check the available Luna models and record the model and date used. Give each researcher this plan, the current handoff and its own assignment. Each returns findings and gaps to the lead. Only the lead edits the shared inventory and handoff.

1. **Pilot.** Pick one legally reusable complete game with a missed tactic. Pin its PGN, starting position, side, ply and replay sequence. Follow the same game from entry to summary to guided review to retry and exit. Record which surfaces and account tiers can actually be observed. Agree on feature IDs and source format before fanning out.
2. **Parallel discovery.** Run the six assignments below with the pilot record. Each researcher owns the indicated draft. If evidence is inaccessible, continue on other platforms and leave a precise verification question.
3. **Independent audit.** Swap inventory and interaction drafts between researchers. Give a separate reviewer the corpus and claims without the proposed conclusions. Ask them to find a missing screen, unsupported coaching claim, false parity claim or conflicting platform observation. Record disagreements and supporting sources.
4. **Synthesis.** Deduplicate by player outcome, retain platform-specific variants, and join each feature to its evidence, screen, OpenChess implementation location, dependencies and acceptance test. Publish a dated coverage summary with denominators and unknowns. Select one implementable task for the next session.

## Assignments and prompts

| Owner | Give the researcher this assignment | Expected document under `docs/game-review/parity/` |
| --- | --- | --- |
| Product inventory | Trace entry from a completed game and imported or archived games. Investigate analysis settings, review generation, summary metrics, ratings or phase breakdowns, move labels, coaching, retries, navigation, completion, sharing, reopening, and handoffs to analysis or practice. Check eligibility, tier, and platform for each. Identify adjacent features and explain the boundary. | `features.md` |
| Screens and interactions | Walk desktop web, narrow web, native iOS and Android separately where available. Draw the screen graph. For each state describe entry, information hierarchy, board orientation and overlays, controls, transitions, focus, Back, scroll and recovery. Include loading, partial data, terminal position, retry success/failure and alternate-line exploration. | `screens.md` with original wireframes and a platform matrix |
| Scoring and analysis | Investigate documented accuracy, evaluation perspective, expected points, categorical and special labels, available search settings and missing data. Compare published descriptions with observed examples. Design an independent method and regression cases for quiet moves, different ratings, mate and near-equal alternatives. | `scoring.md` |
| Coaching and learning | Investigate why a move is praised or criticized, best alternatives, playable punishment, hints, reveal, accepted alternatives and end-of-review learning. Trace a correct retry, a plausible losing alternative and a valid second solution. Specify the board evidence required for every causal sentence. | `coaching.md` |
| OpenChess implementation | Trace the same flows in the repo and label each capability verified, partial, absent or unverified at a commit. Map to core, evaluator, review engine, UI, persistence or assets. Check open-resource licenses, local compute budget, data migrations and free operation. Propose a small deliverable with tests for each gap. | `implementation-map.md` |
| Quality and falsification | Design a reproducible benchmark across rating bands, time controls, tactical and quiet games, lost and drawn positions and devices. Compare factual claims, usefulness of selected moments, control usability, time to first explanation and operating cost. Publish failures and limits. | `evaluation.md` |

## Evidence contract

Start with official help, product release notes, documented demonstrations and accessible firsthand observations. Log source URL, article title or video timestamp, access date, platform/version, account eligibility, PGN/ply if applicable, and what the source establishes. Use separate fields for published description, observed behavior, inference and proposed OpenChess behavior. An inaccessible or outdated article stays a lead. Record conflicting evidence with dates. Verify current tier restrictions before reporting them.

Also search official release videos by title and timestamp, and official iOS/Android release histories by version. Include locale, keyboard shortcuts, interrupted analysis, and unsupported inputs in the platform matrix. Record exact PGNs or hashes, search settings, and raw score perspective so disagreements can be reproduced.

Starting points include the [Chess.com help center](https://support.chess.com/), [move-classification guide](https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-etc), [Game Review entry](https://www.chess.com/analysis), [membership comparison](https://www.chess.com/membership) and [OpenChess research inventory](RESEARCH.md). The earlier research pass encountered an access block on the classification article. Never infer a proprietary formula, engine budget, or coach implementation from a matching example. Link official illustrations and create original wireframes and OpenChess screenshots for the repo.

**Pilot fixture.** Use `1. f3 e5 2. g4 Qh4# 0-1` and the negative control `1. e4 e5 2. f3 Nc6 3. g4 Qh4+ *` (only `Ke2` escapes) to check move numbering, terminal mate, selected ply, suggested defense, retry and reopening. The board establishes the mate. Log the comparator’s label and suggested move only after observation. If a product declines to review a short game, document the boundary and continue the pilot on a longer fixture.

## Implementation-ready record

For every feature capture a stable ID, player goal, platform/tier, prerequisites, trigger, expected output, alternate and failure paths, source IDs, observed OpenChess behavior at a commit, intended differences, affected code, acceptance scenario, dependencies and next verification step. Give every screen a linked ID and specify the 390 × 844 and short-phone layouts alongside desktop. Follow the [design guide](../design/README.md) for paired screenshots and interaction checks. Record missing references and discrepancies for each state.

**Worked example — retry.** From a reviewed mistake, enter retry and reconstruct the position immediately before the played move. Record what each reference platform does with a recommended move, a different legal defense, an illegal move, reveal and Back. For OpenChess, use a tablebase-verified fixture with two drawing defenses and one losing move. Accept both draws, show the consequence of the loss, and restore the original reviewed ply on exit. The tablebase criterion is an OpenChess acceptance decision. Chess.com’s treatment of the second defense remains an observation to collect.

## Completion and handoff

The sprint is ready for implementation when each sourced feature maps to a screen or data contract and has a reproducible acceptance case, each investigated surface has a coverage or access entry, and an independent reviewer can trace sample claims back to sources. Track research verification separately from implementation status. Report open questions and assign their next checks. Do not declare global parity from a feature count or matching labels.

Use held-out same-game comparisons to assess quality. Record reviewer rating, blind the product identity where feasible, and report correctness, relevance, comprehension and performance separately. Recheck the inventory when a documented product release changes behavior. Update [STATUS.md](STATUS.md) with the research snapshot, coverage gaps, verification and next task. Move subsequently validated engineering priorities into [ROADMAP.md](ROADMAP.md).
