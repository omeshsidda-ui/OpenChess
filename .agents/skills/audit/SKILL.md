---
name: audit
description: Strictly read-only OpenChess audit (mobile, desktop, perf, architecture, or repo hygiene) using budgeted parallel subagents. Writes findings to previews/handoff/audit.md. Zero repo edits.
argument-hint: "[mobile|desktop|perf|repo]"
---

# Read-Only Audit Pipeline (`/audit`)

> Strictly read-only: **never** edit tracked files, create branches, commit, or merge.

## Steps

1. Inspect `git status -sb`, `git log -n 5 --oneline`, and [PROGRESS.md](../../../PROGRESS.md).
2. Choose audit track from user argument (default: current branch diff or full repo health):
   - **Code / PR / Repo (`repo` or branch diff):** Run `run_workflow(ScriptPath="<repo>/scripts/agent/workflows/pre_pr_gate.py")` under hard budget (`with_budget`).
   - **Desktop / Mobile UI (`desktop` or `mobile`):** Capture current state with `node .agents/skills/chesscom-ui-parity/scripts/capture.mjs --mode=dev --viewport=<target> --out=previews/audit-run` (stopping `browser-box` first if any ref capture ran), then fan out `visual-critic` (`Model: "flash"`) against `previews/chesscom-ref/`.
   - **Performance / A11y (`perf`):** Check `scripts/check-bundles.mjs`, lazy chunk boundaries, and `ui-hygiene.cjs` invariants.
3. Write the prioritized **P0 / P1 / P2** report + recommended 1-PR plan to gitignored `previews/handoff/audit.md` (so any follow-up `/mobile`, `/desktop`, or `/fix` chat reads it directly with zero copy-paste).
4. Present a crisp executive summary in chat and wait for the user's next command.
