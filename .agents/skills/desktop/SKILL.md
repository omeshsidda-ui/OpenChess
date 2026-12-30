---
name: desktop
description: Audit and build Chess.com Desktop parity (> 680px, 1280x720 Dark & Light) for an OpenChess screen via bounded HMR visual passes. Do NOT use for Mobile-first features (/mobile) or merging (/ship).
argument-hint: "<screen or feature>"
---

# Desktop Parity Pipeline (`/desktop`)

Follow [AGENTS.md](../../../AGENTS.md), [apps/web/AGENTS.md](../../../apps/web/AGENTS.md), and [chesscom-ui-parity](../chesscom-ui-parity/SKILL.md).

## Phase 1 — Reference Capture & Read-Only Audit (Stop for Approval)

1. Confirm clean `main` (`git status -sb`). Do **not** edit tracked files or create a branch yet.
2. Check `previews/chesscom-ref/` for existing Desktop (`1280×720`) reference PNGs and DOM spec JSON.
   - If missing: run `browser-box start`, capture `1280×720` Chess.com PNGs + `getBoundingClientRect()`/`getComputedStyle()` via `playwright` MCP into `previews/chesscom-ref/`, pause for `noVNC` if a login/verification gate appears, and **immediately run `browser-box stop`** before any build, capture, or Playwright test.
3. Capture current OpenChess Desktop (`1280×720` Dark & Light + `1024×720`) using:
   `node .agents/skills/chesscom-ui-parity/scripts/capture.mjs --mode=dev --viewport=desktop --routes=<routes> --out=previews/desktop-audit/baseline`
4. Delegate side-by-side critique to `visual-critic` (`invoke_subagent`, `Model: "flash"`), passing the **exact** capture PNGs, `metrics.json`, and `previews/chesscom-ref/` file paths. Write prioritized P0/P1 deltas + 1-PR plan to `previews/handoff/plan.md` and present to the user. **Stop for approval.**

## Phase 2 — Bounded HMR Visual Loop (Max 3 Passes)

1. Create branch from clean `main`: `git switch -c feat/<slug>-desktop main`.
2. Iterate up to **3 bounded passes** using Vite HMR (`--mode=dev`, no repeated `dist/` rebuilds):
   - Edit scoped Desktop components/CSS modules (`@layer feature` / `@layer shell`).
   - Run `node scripts/agent/verify.mjs --fast`.
   - Re-capture via `capture.mjs --mode=dev --viewport=desktop --routes=<routes> --out=previews/parity-runs/pass-<n>` and invoke `visual-critic` (`Model: "flash"`) with the exact capture + reference file paths.
   - Stop early once `p0` and `p1` are empty. Preserve 100% OpenChess branding, GPL-3.0 scope, zero Chess.com bloat, and zero Mobile `0 px` regressions.
3. Run `node scripts/agent/verify.mjs --desktop` after edits to verify Desktop Playwright specs against `/OpenChess/`.

## Phase 3 — Outer Gate & Live Preview (Stop Before Merge)

1. Run `node scripts/agent/verify.mjs --browser` (verifies format, lint, typecheck, unit + `harness.test.mjs`, licenses, `check:bundles`, Desktop, Mobile Chromium `0 px` fixed-board, WebKit, and `ui-hygiene.cjs`).
2. Optionally run a final `capture.mjs --mode=prod --viewport=desktop --routes=<routes> --out=previews/parity-runs/final` spot-check against `apps/web/dist`.
3. Commit, push `feat/<slug>-desktop`, open PR (`gh pr create`), and wait via:
   `node scripts/agent/deployment-status.mjs --wait feat/<slug>-desktop "$(git rev-parse HEAD)"`.
4. Resolve the clickable preview URL with `vercel-plugin_vercel/get_access_to_vercel_url` and verify it loads cleanly.
5. Present the preview link, concise before/after summary, and check counts. **Wait for `/ship` before merging.**
