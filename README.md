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

The built-in demo has recorded engine results. Imported games get a bounded local sweep followed by longer searches of selected turning points. The lightweight TypeScript engine is an early baseline. Its scores and depths are approximate. Accuracy reflects scored non-book moves. A played mate can surface a mistake even in a named opening. Coaching can replay the consequence and the better line from the same decision. Retry accepts both drawing defenses in each of three verified endgames. Outside those positions, a move that differs from the recommendation is left ungraded. Share links carry the game and selected mainline position. The recipient can run their own review.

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

See the [Game Review guide](docs/game-review/README.md) for the current status, research, design, and roadmap.
