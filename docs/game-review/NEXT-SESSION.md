# OpenChess Game Review handoff

**Resume at Phase 5 · Skills and progress**

13 December 2026 · Local exploration and practice implemented · [Verification and limits](STATUS.md#current-checkpoint)

## Start here

Fetch main and check the working tree against [AGENTS.md](../../AGENTS.md), [review guide](README.md) and [status](STATUS.md). Leave unrelated files alone, including the existing untracked `previews/` directory. If main has advanced, reconcile newer changes first.

The public research pass is complete. Use the [five phases](ROADMAP.md#five-implementation-phases) for sequencing, the [implementation map](parity/implementation-map.md) for current files and the [reference index](reference/README.md) for specific behavior. The [comparison](reference/comparison.md) describes d40487a. Its 80 checks across 17 families include unknowns. Earlier “next” notes in the [session log](../../SESSION_LOG.md) and status history belong to those releases.

Build an independent, free, unlimited, account-free MIT reviewer. Implement first versions across all five phases, then refine against measured evidence. Preserve the approved UI, [fixed board](../design/README.md#fixed-board-contract), browser workers, saved games, share links and static subpath. Keep uncertainty visible. Never invent proprietary formulas or claim equivalence from feature coverage.

## What shipped

See the [responsive review checks](STATUS.md#responsive-review-polish--13-december-2026) for the latest desktop and import layouts.

| Stage | Latest working behavior | Limits |
| --- | --- | --- |
| 1 · Analysis | [Browser WebAssembly search](STATUS.md#browser-engine-upgrade--12-december-2026), TypeScript fallback, Quick, Deep and Maximum, local best, played and distinct second at a common depth. | [Search contract](../../packages/engine-uci/README.md#distinct-alternatives) separates candidate evidence from provider or deeper scores. Runner-up and defense accuracy need work. |
| 2 · Judgments and reports | [All ten labels](STATUS.md#phase-2-reports-and-stability--12-december-2026), including Brilliant, Great and Miss, critical moments, accuracy, phase assessments and experimental game ratings. | Special grades use limited searches. Rating estimates and thresholds need calibration. |
| 3.1 · Coaching | [Tactical lessons](STATUS.md#phase-3-coaching--12-december-2026), [defender checks and quiet moves](STATUS.md#phase-3-combinations--12-december-2026). | Some lessons remain generic. Independent teaching tests are open. |
| 3.2 · Personalization | [Rating-aware text, opening lessons, local history and recaps](STATUS.md#phase-3-personalized-coaching--12-december-2026). | Speech reads the resulting text when enabled. |
| 3.3 · Demonstrations | [Show, Best, Hide, stepping, pause and replay](STATUS.md#phase-3-line-playback--12-december-2026), [coach marks, clickable squares and independent Best arrows](STATUS.md#phase-3-visual-coaching--12-december-2026). | Local timing and interaction choices still need matched comparison. |
| 3.4 · Preferences | [Leo and Pip](../../apps/web/src/ui/Coach.tsx), Direct and Encouraging, independent avatar and voice switches, pull down for controls. | Simulated speech and touch. Verify real voices and Safari. |
| 3.4 · Board sounds | [Board sounds](STATUS.md#board-sounds--13-december-2026) in desktop and mobile review, with a persistent mute setting. | Compare the same events on physical iPhone Safari and the reference. |
| 4 · Retry | [Paired local evaluation](STATUS.md#retry-comparisons--13-december-2026), credit for close alternatives, replay from the attempt, cancellation and return. | Provisional thresholds need held-out evidence. |
| 4 · Exploration | [Private lines](../../apps/web/src/exploration.ts), Play best, engine practice, [sharing](../../apps/web/src/data/share.ts), return. | Local engine only. No master-game database or annotation editor. |

## Next engineering task

**Phase 5 · Skills and progress.** Read the [learning evidence](reference/learning.md#skills--f17) and [implementation map](parity/implementation-map.md). Start with evidence-based recognition of development, castling and tactical decisions from the review package. Keep criteria explicit and avoid claiming publisher thresholds.

1. Tie credit to the actual reviewed decision. Test duplicate visits, reopening, repeated imports, disabled earning and temporary retry, exploration or replay lines. Keep progress local and existing saves readable.
2. Extend the [Skills sheet](../../apps/web/src/ui/MobileSheet.tsx) and [desktop workspace](../../apps/web/src/ui/ReviewWorkspace.tsx) with visible eligibility, progress and access to the catalog. Preserve fixed geometry. Cover both browser suites, including [exploration and return](../../tests/browser/exploration.cjs).

## What follows

- **Phase 4 follow-up** covers remaining analysis options, annotation and master-game data questions. Preserve the local-only review path.
- **Phase 5** extends the current Skills detail sheet into recognition and progress. Cover Takeaways, finish and reopen, remaining settings and applicable study handoffs. Audit all 80 checks, recording unknowns and adjacent services separately.
- **Refinement** needs held-out whole games, stronger defense and label benchmarks, independent coaching assessments, physical iPhone Safari and authorized [matched trials](PARITY-RESEARCH-PLAN.md). Verify live provider availability on a normal network. These gaps do not block Phase 5.

## Verification and handoff

Use Node 24 and pinned pnpm 11.25.0. Check VPS load, memory and available quotas first. Run heavy jobs sequentially. Codex owns all feature code, algorithms, tests and verification. Use the Antigravity skill with AGY Hydrogen for small read-only inventories and independent reviews. Follow [verification commands](../../CONTRIBUTING.md#verify-changes), including typecheck, tests, licenses, production build and both Chromium suites under `/OpenChess/` for this UI work. Update affected context and append the session log with each change. After pushing, fetch main and verify GitHub check runs and combined status including Vercel for that exact SHA.

## Copy into a fresh session

> Continue OpenChess from AGENTS.md and docs/game-review/NEXT-SESSION.md. Reconcile STATUS.md and ROADMAP.md with main. Start Phase 5 with Skills recognition and local progress. Preserve the fixed board and existing features. Check VPS resources and available quotas. Use Antigravity with AGY Hydrogen only for routine read-only support. Write the code and tests yourself. Work autonomously in progressive commits directly to main, run required checks, refresh context and SESSION_LOG.md, and verify GitHub CI and Vercel on the remote SHA. Report results, limits and next steps.
