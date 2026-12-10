# OpenChess

OpenChess is an MIT-licensed chess review workspace that runs as a static web app. Import a game, find a turning point, replay the engine’s line, and retry a mistake. No account is required.

## Run locally

Use Node.js 24 and pnpm 11.

```sh
pnpm install
pnpm dev
```

The development server listens on port 3000. `pnpm build` creates the deployable site in `apps/web/dist`, including its license notices. It supports static hosting under a repository subpath. CI publishes the build as a downloadable artifact.

## How the review works

| Location | Responsibility |
| --- | --- |
| `apps/web` | Responsive board, review panel, PGN/FEN and provider imports, ECO lookup, share links, and IndexedDB storage |
| `packages/core` | Legal moves, PGN variations, custom starting positions, and the immutable move tree |
| `packages/engine-uci` | Local evaluator and abortable browser-worker interface |
| `packages/review-engine` | Expected win-percentage deltas, move categories, turning points, and coaching grounded in legal continuations |

The built-in demo has recorded engine results. Imported games get a bounded local sweep followed by longer searches of selected turning points. The lightweight TypeScript engine is an early baseline. Its scores and depths are approximate. Accuracy reflects scored non-book moves. Retry checks the recommended move. Share links carry the game and selected mainline position. The recipient can run their own review.

PGN and FEN analysis runs locally. Username imports call the chosen service. A Lichess import can reuse its supplied evaluations and try a single cached cloud position during analysis. Games and reviews stay in the current browser's IndexedDB.

See [third-party notices](THIRD_PARTY_NOTICES.md) for package licenses and the pinned CC0 opening dataset.

## Verify

```sh
pnpm typecheck
pnpm test
pnpm check:licenses
pnpm build
```

With the app running, use `pnpm test:browser` with Chromium installed. Set `CHROMIUM` to the browser executable when needed. Use `pnpm test:browser:mobile` to exercise the mobile review flow. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and [AGENTS.md](AGENTS.md) for the code map.

## Next review pass

The initial Chromium baseline used the browser smoke suite against a static build under `/OpenChess/`. Its 16-ply fixture showed a first evaluation in about 0.31 seconds and completed in about 3.66 seconds on the development machine. Treat this as a single-run baseline for comparisons on the same host. Mobile layout was checked at a 390 × 844 viewport.


- Benchmark a pinned permissive WASM engine against the current local evaluator. Compare cold start, time to first score, full-review time, memory, and tactical agreement. Test a real iPhone in addition to desktop and mobile viewport emulation.
- Add fixtures for quiet defensive moves, equivalent retry moves, endgame draws, and deeper-search label changes. Validate coaching against the replayable line before adding more motifs or special labels.
- Use the browser smoke test as a regression gate for PGN import, cancellation, saved reviews, sharing, and narrow-screen navigation.
