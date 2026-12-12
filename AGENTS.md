# OpenChess coding guide

OpenChess is a static React and TypeScript chess review app. Work from the repository root with Node.js 24 and the pnpm version pinned in `package.json`. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and verification commands.

For frontend changes, read the [web guide](apps/web/AGENTS.md), [approved screens](docs/design/README.md) and [visual tokens and components](apps/web/DESIGN.md). Use the project-local [designs skill](.agents/skills/designs/SKILL.md) only when visual alternatives are requested.

## Game Review work

For a fresh session, use the [engineering handoff](docs/game-review/NEXT-SESSION.md) to locate the current task, tests and open questions. Reconcile it with [status](docs/game-review/STATUS.md) and main. Consult the [feature comparison](docs/game-review/reference/comparison.md) for evidence by feature. Refresh the handoff when priorities change.

Our first priority is full parity with Chess.com’s paid Game Review, screen by screen and action by action, under the OpenChess name. Make the entire experience free to everyone, open source and MIT-licensed, with no subscription, account requirement or review quota.

Target every player-facing feature, including screen order, layout, visual hierarchy, controls, gestures, animation, feedback, analysis, coaching and retry outcomes. Follow the [parity research plan](docs/game-review/PARITY-RESEARCH-PLAN.md) to compare the same game and state on each platform. Document gaps and unknowns. Defer enhancements beyond parity. Implement independently with original or appropriately licensed assets and preserve third-party notices.

Before changing analysis, grading, coaching, turning points, retry, or their review UI and benchmarks, read [the Game Review guide](docs/game-review/README.md) and [current status](docs/game-review/STATUS.md). In the same change, update STATUS.md with the outcome, evidence or checks run, outstanding gaps, and next task. Update the design, research inventory, or roadmap when the change affects them. Keep review progress in that folder. When integrating concurrent work, reconcile the handoff with the latest main branch.

## Preserve the approved interface

- Use the shipped Classic Refined + Modern Native design. The [screen guide](docs/design/README.md#current-mobile-interface) maps Home, history, imports, settings, summary, guided review and retry to real renders. Earlier iPhone studies and temporary previews are historical.
- **Keep the guided board fixed.** At a constant viewport its x, y, width and height must remain identical through move changes, coach updates, replay, retry, overlays, flipping and Back. Follow the [fixed board contract](docs/design/README.md#fixed-board-contract).
- Both mobile review screens say Game Review. Edit `MobileSummary` for the comparison and chart, `MobileGuided` for move-by-move coaching, and `ReviewBoard` for shared board rendering. Use [review design](docs/game-review/DESIGN.md) for analysis and scoring contracts.
- Check the [implementation map](docs/game-review/parity/implementation-map.md) for shipped behavior. Record reference observations separately from OpenChess screenshots. A visible control alone does not establish grading or behavior parity.

## Where changes belong

| Area | Entry point | Responsibility |
| --- | --- | --- |
| Chess rules | `packages/core/src/index.ts` | Parse PGN/FEN and variations, model the move tree, and apply legal moves |
| Evaluation | `packages/engine-uci/src/index.ts` and `worker.ts` | Run cancellable position searches in browser workers |
| Review | `packages/review-engine/src/index.ts` | Turn evaluations into classifications, accuracy, turning points, and coaching |
| App | `apps/web/src/App.tsx` | Coordinate the active game, review, persistence, sharing, and responsive UI |
| Browser tests | `tests/browser/` | Exercise the desktop workspace and the mobile review flow against a running app |

Keep chess rules, evaluation, and review logic in their existing packages so the web app can reuse them across layouts.

## Contracts to preserve

- Move nodes carry a FEN and parent/child links. The first child continues the mainline. Use the existing immutable move-tree operations for branching and legal moves. Keep SAN for display and coordinate moves for the engine and replay.
- Engine scores use White's perspective. Centipawns and mate scores are distinct, and mate zero represents terminal checkmate. Follow the engine [scoring contract](packages/engine-uci/README.md) when changing evaluation or review logic.
- Analysis runs in the browser. Preserve worker cancellation and disposal when a search is superseded. Keep external requests scoped to the existing provider imports and optional Lichess evaluation.
- Keep static hosting under a repository subpath working. Preserve compatibility with existing share links and locally saved games when changing data formats.
- Preserve attribution for the pinned CC0 openings dataset and review the license of any new runtime dependency. The build generates third-party notices.

## Before handing off

- Run `pnpm typecheck` and the relevant Vitest suite for code changes. Run `pnpm build` for changes that affect runtime or packaging.
- For UI and navigation changes, run both browser suites. Verify the affected flow at desktop and phone widths, including browser Back when navigation changes.
- Use deterministic fixtures for chess and provider behavior. Report which checks ran, any remaining verification gaps, and the affected flow.

## Session log

At the end of a session, every agent must append a dated entry to [SESSION_LOG.md](SESSION_LOG.md) if they made a meaningful change, verified a finding, made a decision, or hit a blocker that affects future work. Record what happened, what you checked, and what remains open. Routine sessions with no new information can skip the log. Include the entry in the same commit when committing related changes. Keep earlier entries and leave out credentials and private data.

## Branches and GitHub checks

Use main for direct updates when the owner requests them. Before creating a remote branch, check whether the work needs a pull request. Use manually dispatched workflows and downloadable artifacts for one-off previews or evidence collection. After integration, fetch main, verify each retired branch tip is its ancestor, and remove the merged branch when cleanup is authorized. Preserve any branch with new commits.

Keep browser CI on the verified Ubuntu 24.04 runner. When changing the runner or Playwright version, verify Chromium installation with system dependencies and run both smoke suites against the production build. After pushing, verify both GitHub check runs and the combined commit status for the exact remote main SHA. Use `gh api repos/{owner}/{repo}/commits/<sha>/check-runs` and `gh api repos/{owner}/{repo}/commits/<sha>/status`. A passing Actions run can coexist with a failed deployment status. Investigate the failing check or deployment and record the cause and fix in the handoff.
