---
name: openchess-dev
description: End-to-end OpenChess development workflow for building features, fixing bugs, polishing UI, syncing PROGRESS/AGENTS/notices, and shipping branches via preview verification. Use on any OpenChess coding, debugging, doc-sync, or release task.
---

Execute OpenChess tasks end-to-end without dropping verification, context updates, or preview gates. Follow [AGENTS.md](../../../AGENTS.md) as the permanent contract and delegate UI styling/screenshot parity to [chesscom-ui-parity](../chesscom-ui-parity/SKILL.md).

## 1. Bootstrap & Branch

- Run `git status -sb` (leave untracked `previews/` untouched).
- Read [AGENTS.md](../../../AGENTS.md), [PROGRESS.md](../../../PROGRESS.md), and only the targeted guide for files you will modify:
  - [apps/web/AGENTS.md](../../../apps/web/AGENTS.md) for UI, routes, storage, or board changes.
  - [packages/engine-uci/README.md](../../../packages/engine-uci/README.md) for engine/UCI work.
  - [docs/game-review/RESEARCH.md](../../../docs/game-review/RESEARCH.md#what-to-use) before adding any external dependency, dataset, or API.
- Create a focused branch (`feat/...`, `fix/...`, or `chore/...`) from current `main`. Work directly on `main` only when the user explicitly requests an immediate direct fix.
- *Done when:* a scoped branch is checked out and only relevant guides were loaded.

## 2. Implement Cleanly

- Reuse existing OSS packages, CC0 data, shared UI components (`apps/web/src/ui/`), and CSS tokens (`design-tokens.css`) before adding new code.
- Keep UI-only passes out of working logic hooks/packages (`packages/*`, `useAnalysis.ts`, `useBotGame.ts`, `usePuzzles.ts`), and split large feature + UI redesigns into separate passes (or parallel subagents for independent assets).
- Preserve OpenChess invariants: **GPL-3.0-only** compliance (prior MIT notices intact), `/OpenChess/` deployment-relative paths (`import.meta.env.BASE_URL`), worker cancellation, free/account-free local Game Review, and fixed mobile board geometry.
- Keep `.github/workflows/*.yml` untouched unless `workflow` OAuth scope is granted; wire new CI checks through `package.json` scripts instead.
- *Done when:* the requested scope is implemented cleanly with `previews/` and unrelated files untouched.

## 3. Verify Locally

- Run `pnpm typecheck && pnpm test && pnpm check:licenses && pnpm build`.
- When UI, CSS, navigation, or assets changed: follow [chesscom-ui-parity](../chesscom-ui-parity/SKILL.md) (run `browser-box stop` before Vite/Playwright) and pass `pnpm test:browser && pnpm test:browser:mobile`.
- *Done when:* every required check exits `0` after the final edit.

## 4. Sync Context & Docs (Same Branch, Before Final Commit)

Update context files in the same branch so the next session needs zero catch-up:
- **[PROGRESS.md](../../../PROGRESS.md):** Add one concise bullet at the top of `## Done` and update `## Next tasks` (keep the file short).
- **[apps/web/AGENTS.md](../../../apps/web/AGENTS.md):** Update the component table only when new web entry points, hooks, or routes are added.
- **[THIRD_PARTY_NOTICES.md](../../../THIRD_PARTY_NOTICES.md):** Update whenever adding any external package, dataset, icon, or sound.
- **[README.md](../../../README.md) / `docs/design/screens/`:** Update only for major user-facing features.
- *Done when:* `git diff` includes accurate `PROGRESS.md` and affected notice/contract updates.

## 5. Push, Verify Preview & Merge Gate

- Push the branch, verify both `gh api repos/{owner}/{repo}/commits/<sha>/check-runs` and `gh api repos/{owner}/{repo}/commits/<sha>/status`, and confirm the Vercel preview link.
- Report verified checks and the preview URL, and wait for user approval before merging to `main` (unless the user explicitly asked for an immediate merge).
- After merging to `main`: confirm `main` CI and Vercel production deployment succeed, delete the temporary branch, and leave `previews/` untouched.
