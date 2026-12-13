# OpenChess

Our first priority is full parity with Chess.com’s paid Game Review, screen by screen and action by action, under the OpenChess name. Make the entire experience free and open source, with no subscription, account requirement or review quota. See the [Game Review status](docs/game-review/STATUS.md) for what works today.

OpenChess is a [GPL-3.0-only](LICENSE) chess review workspace that runs as a static web app. Import a game, find a turning point, replay the engine’s line, and retry a mistake. No account is required.

OpenChess is independent and unaffiliated with Chess.com or Lichess. Contributors can explore the [feature comparison](docs/game-review/reference/comparison.md) and [current progress](PROGRESS.md).

## Recent games

Choose a provider and enable **Remember on this device** before finding games. [Home](docs/design/screens/recent.png) shows the latest five combined. My Games and desktop show up to five per provider. Open a row to start a review from your side. The app checks for updates on launch or return after five minutes. Use Manage to change or remove a username. Removing it leaves saved reviews intact. For a delayed or unavailable game, paste the exported PGN.

## On a phone

Start with a sample game or choose Chess.com, Lichess or PGN / FEN. The summary shows accuracy by phase, sample counts and key moments. Tap **Start review** to try the moves yourself. **Continue Review** returns to your last reviewed mainline move in this browser. Use **My Games** to search saved games or copy a PGN.

Tap a chart marker or key moment to visit that move. In guided review, use the arrows to step through moves and **Next** to jump to a key moment. **Show** and **Best** replay available lines. **Retry** lets you play from the position before a mistake. Try either of the two hints or reveal the move. **Skills** shows the move explanation and game details. Use the gear to flip the board. The board stays in place while the feedback and controls change.

[Home](docs/design/screens/home.png) · [Summary](docs/design/screens/summary.png) · [Guided review](docs/design/screens/guided.png) · [Retry](docs/design/screens/guided-retry.png) · [All mobile screens](docs/design/README.md)

## Run locally

Use Node.js 24 and the pnpm version pinned in [package.json](package.json).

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

The built-in demo has recorded engine results. Imported games get a bounded local sweep followed by longer searches of selected turning points. The first local search loads Stockfish 19 Lite single-threaded in a worker. Home downloads no engine assets. Analysis runs without cross-origin isolation, with the original WASM and TypeScript engines available as fallbacks. Search time and depth vary by device. Accuracy reflects scored non-book moves. A played mate can surface a mistake even in a named opening. Coaching can replay the consequence and the better line from the same decision. Retry accepts both drawing defenses in each of three verified endgames. An immediate checkmate is also accepted. Other alternatives remain ungraded. Two optional hints lead from a goal to the piece’s starting square. Accuracy by phase includes scored move counts. Share links carry the game and selected mainline position. The recipient can run their own review.

PGN and FEN analysis runs locally. Username imports call the chosen service. A Lichess import can reuse its supplied evaluations and try a single cached cloud position during analysis. Games and reviews stay in the current browser's IndexedDB.

The combined app is distributed under GPLv3. Earlier contributions retain their [MIT notice](LICENSE-MIT). Each production build includes a source archive, the [upstream engine and network links](SOURCE.txt), and build instructions under Settings → Source code. Build from the repository root with `pnpm build` and `tar` available. Distribute the whole output directory.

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
