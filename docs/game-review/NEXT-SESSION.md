# OpenChess Game Review handoff

**12 December 2026** · [Candidate worker 2d6a370](https://github.com/omeshsidda-ui/OpenChess/tree/2d6a370) · [Research cc06da9](https://github.com/omeshsidda-ui/OpenChess/tree/cc06da9/docs/game-review/reference)

## Start here

Check the working tree and latest main against [AGENTS.md](../../AGENTS.md), the [review guide](README.md) and [current status](STATUS.md). If this snapshot has aged, use the latest verified status and code. The [comparison](reference/comparison.md#engineering-order) sets the order of work. Use the [reference index](reference/README.md) to look up specific questions. Its 80 checks include unknowns across 17 families. The [session log](../../SESSION_LOG.md) gives history when needed.

OpenChess aims to offer unlimited, account-free Game Review under MIT with independent code, original or appropriately licensed assets and preserved notices. The approved interface already supports the path from public usernames or PGN through recent games, summary, guided feedback, replay and retry. Keep analysis in browser workers. Preserve the [fixed board](../design/README.md#fixed-board-contract), saved reviews, shares and subpath hosting.

## First engineering task

Distinct candidate evaluation is implemented. Read the [contract](../../packages/engine-uci/README.md#distinct-alternatives), [benchmark and limits](STATUS.md#distinct-candidates--12-december-2026), [worker controls](../../packages/engine-uci/src/worker.test.ts) and [refinement merge](../../apps/web/src/useAnalysis.ts). A local ranking compares best, played and distinct second at one completed depth, including ties. The legacy comparison still drives eligible paired grading. Saved reviews can lack candidate data. A provider score or deeper sweep may sit beside a different local ranking.

## Phase 1 progress

[WebAssembly search](STATUS.md#browser-engine-upgrade--12-december-2026), [strength selection](STATUS.md#review-strength--12-december-2026) and [decision evidence](STATUS.md#decision-evidence--12-december-2026) are implemented. At 280 ms the new engine averaged 4.57 completed plies versus 2.93 in the baseline on 30 roots. Exact second-choice agreement is still weak. Keep the TypeScript fallback, external Stockfish benchmark and the fixed board.

## Next engineering task

Use [decision evidence](../../packages/review-engine/src/decision.ts) to compare accepting, declining and intermediate replies, including non-sacrificing alternatives. Distinguish forced moves from unique adequate defenses. A temporary material loss alone cannot establish compensation. Add the [judgment controls](reference/judgments.md) and hold out new whole games. The 30 measured roots are now development examples.

Before releasing special judgments, test scoring stability with deeper searches, document uncertainty and verify eligibility and false positives. Treat reference labels as unknown until observed. Continue with classification and game report, coaching, interactive practice and learning in that order.

## What still needs evidence

- [Judgments](reference/judgments.md) separates published rules from unknown calibration, thresholds and precedence. Keep grades unchanged in this slice. Later work covers special grades, grounded coaching, retry, interactions and game-level outputs.
- Follow the [matched research plan](PARITY-RESEARCH-PLAN.md) when authorized paid access is available. Record the same game, ply, orientation, tier, settings and actions on each surface. A signed-in comparison and physical iPhone Safari checks remain open. Local engine work can proceed independently.
- Live provider availability still needs a normal-network check. Cached feeds and PGN recovery have fixture coverage. Keep the account connection optional.

## Verification and handoff

Use Node 24 and pinned pnpm. Follow [verification commands](../../CONTRIBUTING.md#verify-changes) including both Chromium suites on the production subpath for integration. Update status, affected design and comparison notes, and append the session log. Record anything unverified. For an authorized push, fetch main again and check both GitHub check runs and the combined commit status on the exact remote SHA.

## Copy into a fresh session

> Work in OpenChess. Read AGENTS.md and docs/game-review/NEXT-SESSION.md, then check current STATUS.md and the linked engineering order against main. Continue with the next engineering task on grading evidence. Preserve the candidate benchmark and document uncertainty. Keep the UI and grades unchanged. Use the Antigravity skill and AGY Hydrogen for bounded fixture work and independent review. Check VPS load, memory and available AI quotas first and monitor them. Start with one lightweight job. Own the search design, math, code and verification yourself. Run the repository checks, update context and SESSION_LOG.md, commit progressively and push to main. Verify both GitHub checks and combined status on the remote SHA. Report measured results, gaps and the next task.
