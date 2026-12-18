---
name: openchess-dev
description: Develop, resume, verify or release OpenChess. Use for project status, interrupted work, fixes, feature implementation and shipping. Respect read-only questions and planning.
---

Follow [AGENTS.md](../../../AGENTS.md). Check Git and [progress](../../../PROGRESS.md) first. Run `node scripts/agent/context.mjs` if the snapshot is missing or stale.

- **Question or plan.** Answer directly. Give the recommended outcome, relevant risk and how to tell it worked. No branch, checkpoint writes or deployment. “What next?” means recommend one task using current work and the [roadmap](../../../docs/ROADMAP.md).
- **Continue or implement.** Read [recovery](references/recovery.md). Confirm scope from the request and local evidence. Keep one writer per checkout. Use [outcomes](references/outcomes.md) for private planning, evidence and bounded repairs. Save at milestones and before handoffs.
- **Build.** Reuse existing resources. For uncertain library APIs use the [Context7 guidance](references/outcomes.md#library-questions). Read the [web guide](../../../apps/web/AGENTS.md) and [UI skill](../chesscom-ui-parity/SKILL.md) for screens or navigation, the [engine contract](../../../packages/engine-uci/README.md) for engine changes, and the [reuse guide](../../../docs/game-review/RESEARCH.md) before new dependencies, datasets or APIs. Keep styling isolated from unrelated logic. Respect workflow token permissions.
- **Verify and ship.** Follow [release](references/release.md) before pushing and on “ship it”. Fix recoverable failures within the outcome limits. Stop repeated attempts on a stalled check. Stop at preview unless authorized to merge. If something blocks progress, finish independent work and explain what remains, the impact and the smallest needed decision.

Lead with the real state in everyday language. Distinguish building, testing, ready to test, blocked and live. Keep branch and commit details available on request. Do not equate a push with publication.
