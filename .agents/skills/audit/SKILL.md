---
name: audit
description: Strictly read-only OpenChess audit (mobile, desktop, perf, architecture, or repo hygiene) using deterministic gates and focused read-only subagents. Writes findings to previews/handoff/audit.md. Zero repo edits.
argument-hint: "[mobile|desktop|perf|repo]"
---

# Read-Only Audit Pipeline (`/audit`)

> Strictly read-only: **never** edit tracked files, create branches, commit, or merge.

## Steps

1. Inspect `git status -sb`, `git log -n 5 --oneline`, and [PROGRESS.md](../../../PROGRESS.md).
2. Choose audit track from user argument (default: current branch diff or full repo health):
   - **Code / PR / Repo (`repo` or branch diff):** Run deterministic checks (`node scripts/agent/verify.mjs --fast` + `pnpm check:licenses`) and inspect `git diff main...HEAD` (or delegate deep review to read-only `research` subagent) for GPL-3.0, DAG, CSS layer, and React 19 issues.
   - **Desktop / Mobile UI (`desktop` or `mobile`):** Ensure `browser-box` is stopped, capture current state with `node .agents/skills/chesscom-ui-parity/scripts/capture.mjs --mode=dev --viewport=<target> --routes=<routes> --out=previews/audit-run`, then invoke `visual-critic` (`Model: "flash"`) with the exact capture PNG paths, `metrics.json`, and matching `previews/chesscom-ref/` paths.
   - **Performance / A11y (`perf`):** Run `pnpm check:bundles` (inspecting entry + `modulepreload` gzip sizes and lazy sentinels) and verify `ui-hygiene.cjs` coverage across Desktop/Mobile specs.
3. Write the prioritized **P0 / P1 / P2** report + recommended 1-PR plan to gitignored `previews/handoff/audit.md` (so any follow-up `/mobile`, `/desktop`, or `/fix` chat reads it directly with zero copy-paste).
4. Present a crisp executive summary in chat and wait for the user's next command.
