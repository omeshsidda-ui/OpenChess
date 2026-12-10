# Contributing to OpenChess

Use Node.js 24 and the pnpm version declared in [package.json](package.json). With nvm, run `nvm use` to select the version in [.nvmrc](.nvmrc).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:3000`. The demo provides a local game for trying the review flow without signing in to a provider. Open [AGENTS.md](AGENTS.md) for project boundaries and behavior to preserve.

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

Both runners accept `BASE_URL` for an alternate origin or hosted subpath. The desktop suite covers import, analysis, retry, sharing, and persistence. The mobile suite covers the Games-to-review flow, viewport fit, retry, and browser Back. They use Chromium and viewport emulation.

To verify the production bundle, stop the dev server and run `pnpm --filter @openchess/web exec vite preview --host 127.0.0.1 --port 3000 --strictPort` after building. CI runs both browser suites against this bundle and uploads `apps/web/dist` as an artifact.
