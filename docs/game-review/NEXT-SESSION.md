# OpenChess Game Review handoff

**12 December 2026** · [Candidate worker 2d6a370](https://github.com/omeshsidda-ui/OpenChess/tree/2d6a370) · [Research cc06da9](https://github.com/omeshsidda-ui/OpenChess/tree/cc06da9/docs/game-review/reference)

## Start here

Check the working tree and latest main against [AGENTS.md](../../AGENTS.md), the [review guide](README.md) and [current status](STATUS.md). If this snapshot has aged, use the latest verified status and code. The [comparison](reference/comparison.md#engineering-order) sets the order of work. Use the [reference index](reference/README.md) to look up specific questions. Its 80 checks include unknowns across 17 families. The [session log](../../SESSION_LOG.md) gives history when needed.

OpenChess aims to offer unlimited, account-free Game Review under MIT with independent code, original or appropriately licensed assets and preserved notices. The approved interface already supports the path from public usernames or PGN through recent games, summary, guided feedback, replay and retry. Keep analysis in browser workers. Preserve the [fixed board](../design/README.md#fixed-board-contract), saved reviews, shares and subpath hosting.

## Current foundation

Distinct candidate evaluation is implemented. Read the [contract](../../packages/engine-uci/README.md#distinct-alternatives), [benchmark and limits](STATUS.md#distinct-candidates--12-december-2026), [worker controls](../../packages/engine-uci/src/worker.test.ts) and [refinement merge](../../apps/web/src/useAnalysis.ts). A local ranking compares best, played and distinct second at one completed depth, including ties. The legacy comparison still drives eligible paired grading. Saved reviews can lack candidate data. A provider score or deeper sweep may sit beside a different local ranking.

## Phase 1 progress

[WebAssembly search](STATUS.md#browser-engine-upgrade--12-december-2026), [strength selection](STATUS.md#review-strength--12-december-2026) and [decision evidence](STATUS.md#decision-evidence--12-december-2026) are implemented. At 280 ms the new engine averaged 4.57 completed plies versus 2.93 in the baseline on 30 roots. Exact second-choice agreement is still weak. Keep the TypeScript fallback, external Stockfish benchmark and the fixed board.

## Phase 2 progress

[Ten judgments and reports](STATUS.md#phase-2-reports-and-stability--12-december-2026) have an initial implementation. Review [scoring gates](DESIGN.md#phase-2-scoring-and-reporting), [defensive search](../../packages/engine-uci/README.md#special-judgment-evidence), [controls](../../packages/review-engine/test/special.test.ts) and [relative performance](../../packages/review-engine/src/performance.ts). These heuristics remain uncalibrated. The 30 roots and three games in [compare-reviews](../../scripts/compare-reviews.mjs) are development examples.

## Next engineering task

[Critical move coaching](STATUS.md#phase-3-coaching--12-december-2026) has started Phase 3. Basic tactical explanations now cover Best and missed recommendations. [Combinations and quiet coaching](STATUS.md#phase-3-combinations--12-december-2026) now cover selected tactical and positional patterns. Coaching depth, opening history and recaps have initial coverage. [Interactive playback](STATUS.md#phase-3-line-playback--12-december-2026) and [visual coaching](STATUS.md#phase-3-visual-coaching--12-december-2026) now have desktop and phone coverage. Next implement coach preferences, original avatars and personalities, optional local speech, independent mute and coach bubble gestures. Check speech cancellation on navigation, unavailable voices and reduced motion. Keep the same fixed-board geometry and worker deadline. Track deeper-search disagreements, abstentions, false positives and missing highlights on fresh whole games. Defer fitting rating curves until representative evidence exists.

## What still needs evidence

- [Judgments](reference/judgments.md) separates published rules from unknown calibration, thresholds and precedence. Collect representative tactical, positional and endgame examples. Preserve a separate held-out set.
- Follow the [matched research plan](PARITY-RESEARCH-PLAN.md) when authorized paid access is available. Record the same game, ply, orientation, tier, settings and actions on each surface. A signed-in comparison and physical iPhone Safari checks remain open. Local engine work can proceed independently.
- Live provider availability still needs a normal-network check. Cached feeds and PGN recovery have fixture coverage. Keep the account connection optional.

## Verification and handoff

Use Node 24 and pinned pnpm. Follow [verification commands](../../CONTRIBUTING.md#verify-changes) including both Chromium suites on the production subpath for integration. Update status, affected design and comparison notes, and append the session log. Record anything unverified. For an authorized push, fetch main again and check both GitHub check runs and the combined commit status on the exact remote SHA.

## Copy into a fresh session

> Work in OpenChess. Read AGENTS.md and docs/game-review/NEXT-SESSION.md, then check current STATUS.md and the linked engineering order against main. Continue Phase 3 with coach preferences, local speech and coach bubble gestures. Preserve the candidate and whole-game benchmarks and document uncertainty. Keep the board fixed and preserve existing behavior. Use the Antigravity skill and AGY Hydrogen for read-only routine checks. Write all feature code yourself. Check VPS load, memory and available AI quotas first and monitor them. Start with one lightweight job. Own the search design, math, code and verification yourself. Run the repository checks, update context and SESSION_LOG.md, commit progressively and push to main. Verify both GitHub checks and combined status on the remote SHA. Report measured results, gaps and the next task.
