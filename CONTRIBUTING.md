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
pnpm lint
pnpm typecheck
pnpm test
pnpm check:licenses
pnpm build
```

For browser checks, install Chromium with `pnpm exec playwright-core install chromium`, or set `CHROMIUM` to an existing Chromium executable. To match hosted subpath deployments (`/OpenChess/`), serve `apps/web/dist` under `/OpenChess/` (for example on port `4173`) and run:

```sh
BASE_URL=http://127.0.0.1:4173/OpenChess/ pnpm test:browser
BASE_URL=http://127.0.0.1:4173/OpenChess/ pnpm test:browser:mobile
```

Both runners accept `BASE_URL` for an alternate origin or hosted subpath. The desktop suite covers navigation, puzzles, bots, online play, import, analysis, retry, sharing, and persistence. The mobile suite covers library navigation, imports, chart selection, fixed board geometry, flipping, replay, retry, and browser Back at `375 × 667` and `390 × 844`. CI runs both browser suites against the built bundle under `/OpenChess/` and uploads `apps/web/dist` as an artifact.
