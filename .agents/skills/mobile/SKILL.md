---
name: mobile
description: Plan and build a Mobile-first OpenChess feature (<= 680px iOS parity + shared logic) through a verified Vercel preview. Do NOT use for Desktop parity passes (/desktop) or merging (/ship).
argument-hint: "<feature or roadmap item>"
---

# Mobile-First Feature Pipeline (`/mobile`)

Follow [AGENTS.md](../../../AGENTS.md) and [apps/web/AGENTS.md](../../../apps/web/AGENTS.md). Keep one active feature branch at a time.

## Phase 1 — Read-Only Plan (Stop for Approval)

1. Confirm clean Git state (`git status -sb`). Do **not** edit tracked files or create a branch yet.
2. Delegate codebase mapping to the `repo-scout` subagent (`invoke_subagent`, `Model: "flash"`) so the main thread stays lean.
3. Check [docs/game-review/RESEARCH.md](../../../docs/game-review/RESEARCH.md#what-to-use) before introducing any dependency, dataset, or API.
4. Check `previews/chesscom-ref/` for matching iOS reference screenshots; if missing and UI layout is non-trivial, note which iOS screenshots would help (never use mobile-web Chess.com).
5. Write a concise phased plan artifact (and mirror a short summary to gitignored `previews/handoff/plan.md`) covering: shared logic (`apps/web/src/features/<slug>/`), Mobile iOS UI (`<= 680px`, `0 px` fixed-board contract), minimal safe Desktop hook (no broken route), unit + Playwright test coverage, and `.oxlintrc.json` DAG override if creating a new feature folder.
6. **Stop and ask the user for approval** (if not already explicitly approved).

## Phase 2 — Implement & Inner Loop

1. Create branch from clean `main`: `git switch -c feat/<slug>-mobile main`.
2. Build shared models/hooks in `apps/web/src/features/<slug>/` and Mobile UI using `*.module.css` inside `@layer feature` (promoting shared code to `apps/web/src/shared/`).
3. After each logical slice, run the fast inner loop:
   `node scripts/agent/verify.mjs --fast`
   plus targeted mobile tests (`pnpm exec playwright test tests/browser/mobile.spec.cjs -g "<pattern>"`).
4. For visual UI work with iOS references, run the budgeted visual-diff workflow via `run_workflow`:
   `ScriptPath: "<repo>/scripts/agent/workflows/visual_parity_loop.py"` with `Args: {"target": "mobile", "routes": [...], "max_passes": 3}`.

## Phase 3 — Outer Gate & Live Preview (Stop Before Merge)

1. Run pre-PR read-only audit workflow via `run_workflow`:
   `ScriptPath: "<repo>/scripts/agent/workflows/pre_pr_gate.py"`. Fix any P0/P1 blockers.
2. Run the full outer gate: `node scripts/agent/verify.mjs --browser`.
3. Commit scoped work, push `feat/<slug>-mobile`, and open a PR (`gh pr create`).
4. Wait for CI + Vercel with zero polling turns:
   `node scripts/agent/deployment-status.mjs --wait feat/<slug>-mobile "$(git rev-parse HEAD)"`.
5. Resolve the clickable shareable preview URL via `vercel-plugin_vercel/get_access_to_vercel_url` (never scrape PR comments or `curl` 401 pages) and smoke-test the changed journey.
6. Return **one clickable Vercel preview link**, a short player-visible summary, and check counts. **Stop and wait for explicit approval (`/ship`) before merging.**
