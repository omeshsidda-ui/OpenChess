---
name: desktop
description: Audit and build Chess.com Desktop parity (> 680px, 1280x720 Dark & Light) for an OpenChess screen via budgeted visual-diff loops. Do NOT use for Mobile-first features (/mobile) or merging (/ship).
argument-hint: "<screen or feature>"
---

# Desktop Parity Pipeline (`/desktop`)

Follow [AGENTS.md](../../../AGENTS.md), [apps/web/AGENTS.md](../../../apps/web/AGENTS.md), and [chesscom-ui-parity](../chesscom-ui-parity/SKILL.md).

## Phase 1 — Reference Capture & Read-Only Audit (Stop for Approval)

1. Confirm clean `main` (`git status -sb`). Do **not** edit tracked files or create a branch yet.
2. Check `previews/chesscom-ref/` for existing Desktop (`1280×720`) reference PNGs and DOM spec JSON.
   - If missing: run `browser-box start`, capture `1280×720` Chess.com PNGs + `getBoundingClientRect()`/`getComputedStyle()` via `playwright` MCP into `previews/chesscom-ref/`, pause for `noVNC` if a login/verification gate appears, and **immediately run `browser-box stop`** before any build or Playwright test.
3. Capture current OpenChess Desktop (`1280×720` Dark & Light + `1024×720`) using:
   `node .agents/skills/chesscom-ui-parity/scripts/capture.mjs --mode=dev --viewport=desktop --routes=<routes> --out=previews/desktop-audit/baseline`
4. Delegate side-by-side critique to `visual-critic` (`Model: "flash"`). Write prioritized P0/P1 visual deltas + 1-PR plan to `previews/handoff/plan.md` and present to the user. **Stop for approval.**

## Phase 2 — Budgeted Visual-Diff Loop (Max 3 Passes)

1. Create branch from clean `main`: `git switch -c feat/<slug>-desktop main`.
2. Run the isolated, HMR-powered visual-diff workflow via `run_workflow`:
   `ScriptPath: "<repo>/scripts/agent/workflows/visual_parity_loop.py"` with `Args: {"target": "desktop", "routes": [...], "ref_dir": "previews/chesscom-ref/...", "max_passes": 3}`.
   - Inner passes use `--mode=dev` (Vite HMR, ~2s per tweak — never rebuild `dist/` 20+ times).
   - Keep `visual-critic` on `flash` (Helium) returning structured JSON `{pass, p0, p1}`.
   - Preserve 100% OpenChess branding, GPL-3.0 scope, zero Chess.com bloat, and zero Mobile `0 px` regressions.
3. Run `node scripts/agent/verify.mjs --fast` and targeted desktop Playwright spec after edits.

## Phase 3 — Outer Gate & Live Preview (Stop Before Merge)

1. Run `run_workflow(ScriptPath="<repo>/scripts/agent/workflows/pre_pr_gate.py")`. Fix any P0/P1 blockers.
2. Run `node scripts/agent/verify.mjs --browser` (verifies Desktop, Mobile Chromium `0 px` fixed-board, WebKit, `ui-hygiene.cjs`, and bundle check).
3. Commit, push `feat/<slug>-desktop`, open PR (`gh pr create`), and wait via:
   `node scripts/agent/deployment-status.mjs --wait feat/<slug>-desktop "$(git rev-parse HEAD)"`.
4. Resolve the clickable preview URL with `vercel-plugin_vercel/get_access_to_vercel_url` and verify it loads cleanly.
5. Present the preview link, concise before/after summary, and check counts. **Wait for `/ship` before merging.**
