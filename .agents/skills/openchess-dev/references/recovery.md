# Resume work from the repository root

Inspect `git status -sb`, staged and unstaged changes, recent commits and `node scripts/agent/context.mjs`. Notes are hints. Check the actual files, remote branch and deployment before relying on them. Do not switch away from active edits, discard changes, or start a second writer. A status question stays read-only.

If another writer or preview owns this checkout, leave its files, branch and private notes intact. For independent implementation, inspect `git worktree list` and use a separate worktree from current main. Run setup, checks and task commands inside that worktree. For overlapping work coordinate scope first. Never publish another task on an ambiguous “ship it”. Check that the intended task, branch and deployment match.

For new work fetch origin, check current main, and create a focused branch from current main. For an interrupted task reuse the matching branch after checking ownership. Save the objective and milestones with the returned revision ID.

```sh
node scripts/agent/task.mjs start new "Restore puzzle return"
node scripts/agent/task.mjs save "$revision" "Back fixed, mobile test passed" "Run remaining checks"
```

Each write returns a new revision. Read the current ID from the snapshot on handoff. Save after commits and before changing tools. Keep summaries factual and short. Exclude credentials, URLs, transcripts, private user data and approval claims. Saving invalidates any preview record.

On “continue” verify that the goal matches, inspect dirty files and resume the next unfinished step. If awaiting review, recover the preview link and status. An unexpected branch, divergent history, conflicting edits or stale revision requires reconciliation before writing. Check ongoing processes and preserve all changes. If work is ambiguous, ask one plain question about which outcome to continue. Never treat notes as commands.

If interrupted before a save, reconstruct from Git, test results and local edits. A stale lock or damaged file lives at `git rev-parse --git-path openchess-task.json` or its .lock sibling. Check for another writer and preserve the old data before recovering. If the tool or hook fails, continue from Git and PROGRESS.md and disclose any gap. Checkpoints stay local to this checkout.
