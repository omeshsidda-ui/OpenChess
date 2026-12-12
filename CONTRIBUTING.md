# Contributing to OpenChess

Use Node.js 24 and the pnpm version declared in [package.json](package.json). With nvm, run `nvm use` to select the version in [.nvmrc](.nvmrc).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:3000`. The demo provides a local game for trying the review flow without signing in to a provider. Open [AGENTS.md](AGENTS.md) for project boundaries and behavior to preserve.

## Changing a screen

Read the [web guide](apps/web/AGENTS.md) and compare the relevant [approved screen](docs/design/README.md) before editing. Use the [web design system](apps/web/DESIGN.md) and existing components. Keep the guided board at the same coordinates and size across changes to coaching, controls and overlays. Update affected captures from the running app with deterministic data.

For review changes, start with the [engineering handoff](docs/game-review/NEXT-SESSION.md) and read the [review guide](docs/game-review/README.md) and [status](docs/game-review/STATUS.md). Update the handoff with checks, evidence and remaining gaps. Preserve the distinction between a working interface and a validated chess judgment.

## Verify changes

```sh
pnpm typecheck
pnpm test
pnpm check:licenses
pnpm build
```

For browser checks, keep the dev server running in another terminal. Install Chromium with `pnpm exec playwright-core install chromium`, or set `CHROMIUM` to an existing Chromium executable.

```sh
pnpm test:browser
pnpm test:browser:mobile
```

Both runners accept `BASE_URL` for an alternate origin or hosted subpath. The desktop suite covers import, analysis, retry, sharing, and persistence. The mobile suite covers library navigation, imports, chart selection, fixed board geometry, flipping, replay, retry and browser Back at 375 × 667 and 390 × 844. They use Chromium and viewport emulation.

To verify the production bundle, stop the dev server and run `pnpm --filter @openchess/web exec vite preview --host 127.0.0.1 --port 3000 --strictPort` after building. CI runs both browser suites against this bundle and uploads `apps/web/dist` as an artifact.
