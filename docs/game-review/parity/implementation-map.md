# OpenChess implementation map

For current priorities, follow the [paid Game Review parity roadmap](../ROADMAP.md). The tasks below reflect the inspected snapshot.

Inspected release snapshot [1b84e05](https://github.com/omeshsidda-ui/OpenChess/tree/1b84e05a4e9b3f50a7d0def11b78f86c4185562c). Product claims and eligibility have their own [source ledger](sources.md). Presence in code, exercised behavior and quality parity are separate statuses.

| Feature IDs | Code owner and current behavior | Next change or verification |
| --- | --- | --- |
| F01, F12, F13 | [App](../../../apps/web/src/App.tsx), [import](../../../apps/web/src/ImportDialog.tsx), [storage](../../../apps/web/src/data/db.ts). Imported PGN and local reopen exercised; share/deep link routes covered by browser suite. | Test older saved games, invalid imports, interrupted analysis, selected-ply restore and long shares before changing persistence. |
| F02, F07 | [Worker](../../../packages/engine-uci/src/index.ts), [analysis scheduler](../../../apps/web/src/useAnalysis.ts). Browser search, cancellation, bounded sweep and refinement; single PV per evaluation. | Preserve local/free baseline; compare candidate lines at equal search effort. Test cancellation during game switch and search only the latest active game. |
| F03–F06 | [Reviewer](../../../packages/review-engine/src/index.ts). Move labels, accuracy and ranked losses exist. Opening IDs influence scheduling and replace the merit label. The pilot confirms all-book trap omission. | Preserve opening provenance separately from merit. Check terminal positions and decisive deviations even when a line appears in the opening database. Protect ordinary book lines from spurious errors. |
| F08, F09 | [Reviewer](../../../packages/review-engine/src/index.ts), [desktop](../../../apps/web/src/ui/ReviewWorkspace.tsx), [mobile](../../../apps/web/src/ui/MobileGuided.tsx). Legal lines and limited tactical templates; ordinary report stores text, best move and loss. | Add typed evidence to support each explanation, compare legal defenses, keep old report fields readable. |
| F10, F11 | [App retry state](../../../apps/web/src/App.tsx). Retry compares the submitted UCI string with one stored move. Mobile can exit or reveal. | Grade candidate quality in the review layer then wire both layouts to the same verdict. Use all five exact outcomes from the [endgame pilot](pilot.md). Preserve selected ply and history including promotion. |
| F14, F15 | [Summary](../../../apps/web/src/ui/MobileSummary.tsx), [report](../../../packages/review-engine/src/index.ts). Accuracy per side and move-category counts are available. The inspected report has no phase-score field or estimated player rating. | Define phase attribution, calibration population, uncertainty, minimum samples and absent-data presentation before introducing new claims. |
| F16 | Static local app with account-free core and optional provider calls. No OpenChess subscription dependency. | Measure CPU, memory, first explanation and cancellation on a real mobile device; verify current Chess.com entitlements separately. |
| F17 | Opening recognition, provider imports and sharing are useful adjacent services. Persistent personalized practice recommendations were not found in the inspected review report. | Determine whether a practice flow originates in Game Review, and document where it hands off to another product. |

## Dependency order

1. Fix the documented trap case through the ordinary PGN entry. Preserve the opening title; surface the decisive ply with legal punishment; keep accuracy meaning explicit. Check both pilot controls.
2. Add exact multi-answer retry fixtures and candidate outcome data. Grade both draws and all three losses. Support replay/exit on phone and desktop. Verify saved-data compatibility.
3. Benchmark a pinned stronger engine and calibrate labels. Measure stability, compare favorable alternatives and ground coaching in playable continuations.
4. Evaluate key-moment selection versus independent instructors before adding phase and performance estimates. Require held-out evidence for rating claims. [Evaluation](evaluation.md)

Run typecheck, relevant unit tests and build for runtime changes, both browser suites for UI changes, and a physical-device check for claims about Safari. Record commands, fixtures and results in [status](../STATUS.md). The table above records the original research snapshot. The opening-trap fix and exact five-move retry lesson are implemented. See the current handoff for verification and remaining work.
