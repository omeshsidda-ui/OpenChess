# Developer Experience v2

Both tools read the root AGENTS.md. Keep everyday collaboration there, engineering procedures in [openchess-dev](../../.agents/skills/openchess-dev/SKILL.md) and personal preferences in each user's local settings. A short progress file records shared outcomes. Keep old milestones in the archive.

Git shows changes and commits but cannot explain unfinished intent. A private Git-local checkpoint fills that gap. One writer per checkout, with revision checks on notes. This protects checkpoints from stale writes. It cannot prevent another process editing files. Separate clones, remote sessions and linked worktrees have independent notes. Never upload raw transcripts or credentials. No model relay, subscription or background service is required.

Antigravity and Codex need different startup responses. Both adapters read the same snapshot, without network calls or edits. Trust project hooks only after reviewing them. If they are unavailable, use the manual snapshot. Existing hook checks remain enabled. A preview record identifies a build and never grants release permission.

The agent runs existing pnpm checks, Vite and browser suites. GitHub checks and Vercel statuses come from separate endpoints. The helper checks both because a green build alone cannot establish deployment. Inspect the deployed experience too.

To evaluate workflow changes, use [these sanitized scenarios](../../.agents/skills/openchess-dev/evals/evals.json) in separate disposable copies with fresh conversations on the baseline and candidate. Simulate releases with fixtures. Compare actual changes, user decisions, copied prompts and correct stopping points. Run `pnpm test scripts/agent` for deterministic checks.

## 2.1 — Plans, retries and documentation

The existing task file records one next action but cannot distinguish verified outcomes from repeated failed attempts. Keep Conductor-style completion criteria and Ralph-style repair limits in that same private checkpoint. A separate planner would duplicate the project history. A background model loop would spend quota and could compete with the current writer. The agent performs the work and reports each result. The helper tracks repeated failures and blocks unfinished previews. It never launches models or publishes changes.

Use the Context7 service for public library questions. Codex can use its connected app. Antigravity uses the workspace MCP definition. No credentials, package install or runtime integration with the chess app are required. Project trust, connectivity and service limits may affect availability.
