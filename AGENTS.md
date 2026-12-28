# OpenChess

## Working together

- Explain player-visible outcomes first in everyday English. Match the requested depth. Recommend one approach, explain meaningful trade-offs and leave routine engineering choices to the agent. Give one useful next action only when needed.
- Questions, research and planning stay read-only. Explain a decision when asked why. Pause on “wait”. Resolve “go ahead” against the last clear proposal. Feedback guides revisions. Only generate a transferable prompt on request.
- For implementation, own the work through a verified preview. Handle technical phases internally. Ask only for consequential choices, missing essentials or approval. A successful test alone does not authorize publication.
- For “continue”, status or switching tools, inspect `node scripts/agent/context.mjs` and Git first. Recover with [openchess-dev](.agents/skills/openchess-dev/SKILL.md). Never ask for pasted logs or old chats when local evidence suffices.

## Commands

Run from the repository root with Node 24 and the pnpm version pinned in package.json.

- Start with `git status -sb` and [PROGRESS.md](PROGRESS.md). Open detailed docs only as needed.
- Follow the [openchess-dev](.agents/skills/openchess-dev/SKILL.md) skill for end-to-end execution, context syncing, and preview-gated shipping (plus [chesscom-ui-parity](.agents/skills/chesscom-ui-parity/SKILL.md) for UI/layout work).
- Install with `pnpm install --frozen-lockfile` and run locally with `pnpm dev`.
- Before pushing, run `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm check:licenses && pnpm build`.
- For UI or navigation, run the parallel `@playwright/test` suites against the `/OpenChess/` production build via `pnpm test:browser && pnpm test:browser:mobile && pnpm test:browser:webkit` (or `pnpm test:browser:all`, or `node scripts/run-browser-tests.mjs test:browser test:browser:mobile test:browser:webkit` for CI parity). Inspect failure traces with `pnpm exec playwright show-trace <zip>` and opt into QA screenshots with `CAPTURE_SCREENSHOTS=1`. See [setup](CONTRIBUTING.md#verify-changes).
- Verify both `gh api repos/{owner}/{repo}/commits/<sha>/check-runs` and `gh api repos/{owner}/{repo}/commits/<sha>/status` for the pushed SHA.

## Repo map

- `packages/core` handles rules, PGN, FEN and immutable move trees.
- `packages/engine-uci` runs cancellable browser searches. See its [score contract](packages/engine-uci/README.md).
- `packages/review-engine` owns grading, accuracy, coaching, turning points and retry.
- `apps/web/src/app/App.tsx` coordinates navigation, local saves and sharing. See [web guide](apps/web/AGENTS.md) for UI changes.
- `tests/browser` covers desktop and mobile. `scripts` contains benchmarks and license checks.
- `docs/game-review` holds optional references for individual features, experiments and historical results.

<a id="game-review-work"></a>
<a id="session-log"></a>

## Hard rules

- Work on a feature branch from current main. Push the branch and verify its Vercel preview before merging to main. Check CI and Vercel again after merge.

- Leave unrelated files and untracked `previews/` untouched. Keep [PROGRESS.md](PROGRESS.md) short and current.
- Reuse open source first. Check existing packages and the relevant [resource entry](docs/game-review/RESEARCH.md#what-to-use). Record concrete gaps before writing replacements. Verify licenses and preserve notices.
- Keep Game Review free, unlimited, account-free and local. OpenChess is GPL-3.0-only (keeping prior MIT notices intact). Preserve worker cancellation, White-relative scores, mate zero, saved games, share links and static subpaths.
- Preserve the approved UI. At a fixed viewport the guided board's x, y, width and height must stay identical through moves, coach updates, replay, retry, overlays, flipping and Back. See the [fixed board contract](docs/design/README.md#fixed-board-contract).
