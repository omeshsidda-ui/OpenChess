# OpenChess Game Review handoff

**Resume at Phase 3, Batch 4 · Coach settings, voice and gestures**

12 December 2026 · [Last verified app commit 29c1fda](https://github.com/omeshsidda-ui/OpenChess/tree/29c1fda) · [Verification and limits](STATUS.md#current-checkpoint)

## Start here

Fetch main and check the working tree against [AGENTS.md](../../AGENTS.md), [review guide](README.md) and [status](STATUS.md). Documentation commits may follow the app commit above. Leave unrelated files alone, including the existing untracked `previews/` directory. If main has advanced, reconcile newer changes first.

The public research pass is complete. Use the [five phases](ROADMAP.md#five-implementation-phases) for sequencing, the [implementation map](parity/implementation-map.md) for current files and the [reference index](reference/README.md) for specific behavior. The [comparison](reference/comparison.md) describes d40487a. Its 80 checks across 17 families include unknowns. Earlier “next” notes in the [session log](../../SESSION_LOG.md) and status history belong to those releases.

Build an independent, free, unlimited, account-free MIT reviewer. Implement first versions across all five phases, then refine against measured evidence. Preserve the approved UI, [fixed board](../design/README.md#fixed-board-contract), browser workers, saved games, share links and static subpath. Keep uncertainty visible. Never invent proprietary formulas or claim equivalence from feature coverage.

## What shipped

| Stage | Latest working behavior | Limits |
| --- | --- | --- |
| 1 · Analysis | [Browser WebAssembly search](STATUS.md#browser-engine-upgrade--12-december-2026), TypeScript fallback, Quick, Deep and Maximum, local best, played and distinct second at a common depth. | [Search contract](../../packages/engine-uci/README.md#distinct-alternatives) separates candidate evidence from provider or deeper scores. Runner-up and defense accuracy need work. |
| 2 · Judgments and reports | [All ten labels](STATUS.md#phase-2-reports-and-stability--12-december-2026), including Brilliant, Great and Miss, critical moments, accuracy, phase assessments and experimental game ratings. | Special grades use limited searches. Rating estimates and thresholds need calibration. |
| 3.1 · Coaching | [Tactical lessons](STATUS.md#phase-3-coaching--12-december-2026), [defender checks and quiet moves](STATUS.md#phase-3-combinations--12-december-2026). | Some lessons remain generic. Independent teaching tests are open. |
| 3.2 · Personalization | [Rating-aware text, opening lessons, local history and recaps](STATUS.md#phase-3-personalized-coaching--12-december-2026). | Narration currently produces text. |
| 3.3 · Demonstrations | [Show, Best, Hide, stepping, pause and replay](STATUS.md#phase-3-line-playback--12-december-2026), [coach marks, clickable squares and independent Best arrows](STATUS.md#phase-3-visual-coaching--12-december-2026). | Local timing and interaction choices still need matched comparison. |

## Next engineering task

**Phase 3, Batch 4** covers F08.1, F08.7 and F16.7. Read [mobile gestures and settings](reference/journey.md), [coach behavior](reference/learning.md), [web instructions](../../apps/web/AGENTS.md), [approved screens](../design/README.md) and [web tokens](../../apps/web/DESIGN.md).

1. Add original coach choices and tone preferences. Keep avatar visibility and voice mute independent. Persist locally and retain readable text with either disabled. Start at [App](../../apps/web/src/App.tsx), [desktop review](../../apps/web/src/ui/ReviewWorkspace.tsx), [mobile summary](../../apps/web/src/ui/MobileSummary.tsx), [guided review](../../apps/web/src/ui/MobileGuided.tsx) and [settings sheets](../../apps/web/src/ui/MobileSheet.tsx).
2. Add optional local speech with text fallback if unsupported or no local voice is available. Cancel stale speech on navigation, replay, retry, mute, game change and exit. Keep [lesson facts](../../packages/review-engine/src/narration.ts), scores, lines and worker budgets unchanged. Prevent spoken hints from revealing retry answers.
3. Let players pull down and restore the mobile coach bubble to reach controls. Test long text, reduced motion, Back and an accessible alternative. Assert identical board x, y, width and height at a constant viewport. Extend [coaching browser checks](../../tests/browser/coaching-lines.cjs) with deterministic speech and preference tests.

## What follows

- **Phase 4** extends existing retry, two hints, reveal, exact drawing defenses and variations. Evaluate the actual attempt, credit other sound moves with evidence, show consequences and preserve the selected position across analysis, exploration, practice and return.
- **Phase 5** extends the current Skills detail sheet into recognition and progress. Cover Takeaways, finish and reopen, remaining settings and applicable study handoffs. Audit all 80 checks, recording unknowns and adjacent services separately.
- **Refinement** needs held-out whole games, stronger defense and label benchmarks, independent coaching assessments, physical iPhone Safari and authorized [matched trials](PARITY-RESEARCH-PLAN.md). Verify live provider availability on a normal network. These gaps do not block Batch 4.

## Verification and handoff

Use Node 24 and pinned pnpm 11.25.0. Check VPS load, memory and available quotas first. Run heavy jobs sequentially. Codex owns all feature code, algorithms, tests and verification. Use the Antigravity skill with AGY Hydrogen for small read-only inventories and independent reviews. Follow [verification commands](../../CONTRIBUTING.md#verify-changes), including typecheck, tests, licenses, production build and both Chromium suites under `/OpenChess/` for this UI work. Update affected context and append the session log with each change. After pushing, fetch main and verify GitHub check runs and combined status including Vercel for that exact SHA.

## Copy into a fresh session

> Continue OpenChess from AGENTS.md and docs/game-review/NEXT-SESSION.md. Reconcile STATUS.md and ROADMAP.md with main. Start Phase 3, Batch 4 with coach selection, separate avatar and mute settings, optional local voice and mobile bubble gestures. Preserve the fixed board and existing features. Check VPS resources and available quotas. Use Antigravity with AGY Hydrogen only for routine read-only support. Write the code and tests yourself. Work autonomously in progressive commits directly to main, run required checks, refresh context and SESSION_LOG.md, and verify GitHub CI and Vercel on the remote SHA. Report results, limits and next steps.
