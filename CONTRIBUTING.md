# Contributing to OpenChess

Use Node.js 24 and the pnpm version declared in [package.json](package.json). With nvm, run `nvm use` to select the version in [.nvmrc](.nvmrc).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:3000`. The demo provides a local game for trying the review flow without signing in to a provider. Read [AGENTS.md](AGENTS.md) and [docs/README.md](docs/README.md) for project boundaries, licenses, and behavior to preserve.

## Branch & PR Workflow

- Work on a scoped branch (`feat/...`, `fix/...`, or `chore/...`) branched from current `main`.
- Keep changes GPL-3.0-only compliant (preserve prior MIT notices; update [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [scripts/licenses.mjs](scripts/licenses.mjs) if dependencies or build configs change).
- Update [PROGRESS.md](PROGRESS.md) (and [apps/web/AGENTS.md](apps/web/AGENTS.md) if web entry points or hooks change) in the same branch, leaving `previews/` untouched.
- Verify the branch CI checks and Vercel preview before merging to `main`.

## Changing a screen

Read the [web guide](apps/web/AGENTS.md) and compare the relevant [approved screen](docs/design/README.md) before editing. Use the [web design system](apps/web/DESIGN.md) and existing components. Keep the guided board at the same coordinates and size (`0 px` shift) across changes to coaching, controls, and overlays. Update affected captures from the running app with deterministic data.

Start with [current progress](PROGRESS.md). Look up feature evidence as needed. Verify changes on a feature branch and its Vercel preview before merging to `main`.

## Verify changes

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm check:licenses
pnpm build
```

For browser checks, install Chromium and WebKit with `pnpm exec playwright install chromium webkit` (via `@playwright/test`), or set `CHROMIUM` to an existing Chromium executable. After `pnpm build`, run any project directly (Playwright auto-starts `scripts/serve-preview.mjs` under `/OpenChess/` when `BASE_URL` is unset):

```sh
pnpm test:browser
pnpm test:browser:mobile
pnpm test:browser:webkit
pnpm test:browser:all
```

Or run the built bundle through the shared ephemeral preview runner (exact CI parity):

```sh
node scripts/run-browser-tests.mjs test:browser test:browser:mobile test:browser:webkit
```

You can also pass `BASE_URL` to test an already-running server or preview deployment, set `CAPTURE_SCREENSHOTS=1` to save QA screenshots under `/tmp/openchess-qa/<project>/`, and inspect failure traces locally or from CI artifacts with `pnpm exec playwright show-trace <trace.zip>`. The desktop suite (`desktop-chromium`, 10 parallel tests) covers navigation, puzzles, bots, online play, import, analysis, retry, sharing, and persistence. The mobile Chromium suite (`mobile-chromium`, 12 parallel tests) covers library navigation, imports, chart selection, transitions, lazy CSS cascade, fixed board geometry, flipping, replay, retry, and browser Back at `375 × 667` and `390 × 844`, while `mobile-webkit` (4 parallel tests) verifies WebKit mobile transitions, navigation, Pass & Play, and bots at `390 × 844`. CI runs all three `@playwright/test` projects in parallel against the built bundle under `/OpenChess/` and uploads `test-results/` and `playwright-report/` traces on failure.
