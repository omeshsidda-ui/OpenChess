# OpenChess implementation map

See the [family comparison at d40487a](../reference/comparison.md) and [reference checks](../reference/README.md). The [current handoff](../STATUS.md) tracks the latest checks and next task. The original screen baseline is [024b8ac](https://github.com/omeshsidda-ui/OpenChess/tree/024b8ac9105b99a6028391a5a30ccbee6a1f5bfd). The [original pilot](pilot.md) records earlier failures. See the [feature catalog](features.md) and [web guide](../../../apps/web/AGENTS.md) for individual outcomes and UI files.

| Features | Implementation | What to verify next |
| --- | --- | --- |
| F01, F12, F13 | [App](../../../apps/web/src/App.tsx), [library](../../../apps/web/src/ui/MobileGames.tsx), [import](../../../apps/web/src/ImportDialog.tsx), [storage](../../../apps/web/src/data/db.ts), [sharing](../../../apps/web/src/data/share.ts). Remembered usernames populate a separate recent feed. Resume stores a mainline ply. Links carry game and position. | Older saves, incomplete analysis, link size limits and restoration after switching games. |
| F02, F07 | [Worker](../../../packages/engine-uci/src/index.ts) and [scheduler](../../../apps/web/src/useAnalysis.ts) run a cancellable sweep and refinement with [distinct local alternatives](../STATUS.md#distinct-candidates--12-december-2026). | Late results after game changes, deeper defensive stability and phone latency. |
| F03–F06 | [Reviewer](../../../packages/review-engine/src/index.ts) supplies labels, accuracy and loss-ranked moments. [Summary](../../../apps/web/src/ui/MobileSummary.tsx) opens the selected ply. | Preserve the played-mate exception to book grading. Check missing data, repeated mistakes, opening provenance and grade boundaries. |
| F07–F09 | [Desktop](../../../apps/web/src/ui/ReviewWorkspace.tsx), [guided](../../../apps/web/src/ui/MobileGuided.tsx), [board](../../../apps/web/src/ui/ReviewBoard.tsx) and [sheets](../../../apps/web/src/ui/MobileSheet.tsx) expose moves, lines and variations. | Check the same orientation and position across Show, Best, Flip board, retry and Back. Preserve the fixed board. |
| F10, F11 | [Retry and replay](../../../apps/web/src/App.tsx) use [exact defenses](../../../packages/review-engine/src/drawing-defense.ts) for three verified positions. Immediate checkmates are also accepted. Two optional hints precede reveal. Other legal alternatives remain ungraded outside the recommendation. | Validate other plausible defenses against independent ground truth. Compare hint, reveal and failure behavior. |
| F14, F15 | Summary shows move counts, captures, checks and accuracy by phase. Skills shows move and game details. | Skill grading, estimated rating and phase assessment require separate evidence, eligibility rules and validation. |
| F16, F17 | Account-free local review with optional provider imports and sharing. No persistent personalized practice recommendations. | Check eligibility and transitions against the reference before expanding scope. |

## Dependency order

Follow the [roadmap](../ROADMAP.md). Keep the opening trap and three exact retry fixtures as regressions. Collect missing paired screen evidence, test stronger analysis on held-out games and validate lesson selection before adding performance estimates. Record results separately for each [scorecard](evaluation.md).
