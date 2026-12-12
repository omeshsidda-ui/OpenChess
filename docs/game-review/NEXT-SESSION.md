# OpenChess Game Review handoff

**12 December 2026** · [Runtime baseline d40487a](https://github.com/omeshsidda-ui/OpenChess/tree/d40487a) · [Research cc06da9](https://github.com/omeshsidda-ui/OpenChess/tree/cc06da9/docs/game-review/reference)

## Start here

Check the working tree and latest main against [AGENTS.md](../../AGENTS.md), the [review guide](README.md) and [current status](STATUS.md). If this snapshot has aged, use the latest verified status and code. The [comparison](reference/comparison.md#engineering-order) sets the order of work. Use the [reference index](reference/README.md) to look up specific questions. Its 80 checks include unknowns across 17 families. The [session log](../../SESSION_LOG.md) gives history when needed.

OpenChess aims to offer unlimited, account-free Game Review under MIT with independent code, original or appropriately licensed assets and preserved notices. The approved interface already supports the path from public usernames or PGN through recent games, summary, guided feedback, replay and retry. Keep analysis in browser workers. Preserve the [fixed board](../design/README.md#fixed-board-contract), saved reviews, shares and subpath hosting.

## First engineering task

When the player chooses the engine's top move, how good was their **next best option**? Today the worker can return the played move twice. That tells us nothing about whether another defense holds. A sacrifice can also look sound if we miss the opponent's strongest reply. Resolve these questions before using uniqueness or sacrifice quality in Brilliant or Great judgments.

| Proposed commit | What to inspect and verify |
| --- | --- |
| 1. Define the evidence | Trace [refinement](../../apps/web/src/useAnalysis.ts), the [engine interface](../../packages/engine-uci/src/index.ts), [worker](../../packages/engine-uci/src/worker.ts) and [consumer](../../packages/review-engine/src/index.ts). Add deterministic tests for played best, played second, played worse, tied alternatives, a forced move and a terminal position. Preserve the existing played-move comparison. |
| 2. Evaluate alternatives | At selected roots, identify the strongest legal move distinct from the best. Compare at a common completed depth. Preserve White-relative cp and mate distance including terminal zero. Keep bounds distinct from exact scores. Verify the opponent's best reply at the tested depth and replay every PV from its own parent. Test both colors, repetitions, cancellation, timeouts and disposal. |
| 3. Integrate and measure | Carry optional evidence through refinement. Preserve provider evaluations and old reports. Incomplete search means uncertainty. A sole legal move has no runner-up. Neither case justifies a special label by itself. Measure latency, completed depth, memory and tactical agreement against the baseline before expanding search. |

**Acceptance example.** Given three legal moves ranked A, B, C at a completed depth, playing A yields best A, played A and distinct B. Playing C yields best A, played C and distinct B. If A and B tie, preserve the tie. If a deeper pass stops halfway, never mix depths or infer an only move from that partial pass.

Use the [workbook](reference/trials.md) for legal controls and the pinned game. Add unseen positions and an independent tactical check. The [prior sample](STATUS.md#candidate-search--12-december-2026) matched 6 of 12 first choices before and after. Agreement on the best move alone cannot validate a runner-up. Record the reference version, search budget, device, sample and failures. Keep benchmark-only engines outside the shipped app.

## What still needs evidence

- [Judgments](reference/judgments.md) separates published rules from unknown calibration, thresholds and precedence. Keep grades unchanged in this slice. Later work covers special grades, grounded coaching, retry, interactions and game-level outputs.
- Follow the [matched research plan](PARITY-RESEARCH-PLAN.md) when authorized paid access is available. Record the same game, ply, orientation, tier, settings and actions on each surface. A signed-in comparison and physical iPhone Safari checks remain open. Local engine work can proceed independently.
- Live provider availability still needs a normal-network check. Cached feeds and PGN recovery have fixture coverage. Keep the account connection optional.

## Verification and handoff

Use Node 24 and pinned pnpm. Follow [verification commands](../../CONTRIBUTING.md#verify-changes) including both Chromium suites on the production subpath for integration. Update status, affected design and comparison notes, and append the session log. Record anything unverified. For an authorized push, fetch main again and check both GitHub check runs and the combined commit status on the exact remote SHA.

## Copy into a fresh session

> Work in OpenChess. Read AGENTS.md and docs/game-review/NEXT-SESSION.md, then check current STATUS.md and the linked engineering order against main. Implement the first engineering task through integration and benchmarks. Keep the UI and grades unchanged. Use the Antigravity skill and AGY Hydrogen for bounded fixture work and independent review. Check VPS load, memory and available AI quotas first and monitor them. Start with one lightweight job. Own the search design, math, code and verification yourself. Run the repository checks, update context and SESSION_LOG.md, commit progressively and push to main. Verify both GitHub checks and combined status on the remote SHA. Report measured results, gaps and the next task.
