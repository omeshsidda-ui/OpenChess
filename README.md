<div align="center">

<img src="apps/web/public/icon-192.png" alt="OpenChess logo" width="96" height="96" />

# OpenChess

**Free, unlimited Chess.com-style Game Review running 100% in your browser.**

[Live Demo](https://open-chess-blue.vercel.app) · [Features](#why-openchess) · [Screenshots](#screenshots) · [Quick Start](#quick-start) · [Roadmap](#roadmap)

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-blue.svg?style=flat-square" alt="License: GPL-3.0" /></a>
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.9" />
  <img src="https://img.shields.io/badge/Engine-Stockfish%2019%20Lite%20WASM-4e8a38?style=flat-square" alt="Stockfish 19 Lite WASM" />
  <a href="https://github.com/omeshsidda-ui/OpenChess/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/omeshsidda-ui/OpenChess/ci.yml?branch=main&style=flat-square&logo=github&label=CI" alt="CI Status" /></a>
</p>

</div>

---

## Screenshots

### Desktop Workspace (3-Column Review)

<table>
  <tr>
    <th width="50%">Game Review Summary</th>
    <th width="50%">Guided Review &amp; Coach</th>
  </tr>
  <tr>
    <td><img src="docs/design/screens/desktop.png" alt="OpenChess Desktop Game Review Summary showing evaluation graph, accuracy, skills, and ten move grades" /></td>
    <td><img src="docs/design/screens/desktop-guided.png" alt="OpenChess Desktop Guided Review showing coach feedback, best move arrow, move list, and retry controls" /></td>
  </tr>
</table>

### Mobile &amp; iPhone Web App

<table align="center">
  <tr>
    <th align="center">Mobile Home</th>
    <th align="center">Mobile Guided Review</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/design/screens/home.png" alt="OpenChess Mobile Home screen with sample games and Chess.com, Lichess, and PGN/FEN imports" width="280" /></td>
    <td align="center"><img src="docs/design/screens/guided.png" alt="OpenChess Mobile Guided Review showing coach bubble, move badge, best move arrow, and Retry button" width="280" /></td>
  </tr>
</table>

> [!NOTE]
> The guided chessboard keeps a fixed position and size across moves, coach updates, line playback, retry, overlays, board flips, and browser Back. See [docs/design/README.md](docs/design/README.md) for all screens.

---

## Why OpenChess

No subscription, no login wall, and no daily review limit. OpenChess brings a full Game Review workflow to any desktop or mobile browser.

| Capability | What You Get |
| --- | --- |
| **Play vs. Bots** | 10 free, unlocked bots (`600–2200` Elo) with original illustrated portraits, a 2-step picker & match-options flow, non-drifting clocks (`10 min`, `5 min`, `3 \| 2`, `Untimed`), `Friendly` / `Challenge` modes, pause & resume, and one-tap handoff to **Game Review** |
| **Stockfish 19 Lite WASM** | Lazy-loaded single-threaded Web Worker (`$0` server cost, no COOP/COEP headers required); Home skips engine downloads, with built-in WASM/TS fallbacks and **Quick / Deep / Maximum** strength presets |
| **10 Move Grades &amp; Reports** | `Brilliant`, `Great`, `Best`, `Excellent`, `Good`, `Book`, `Inaccuracy`, `Mistake`, `Miss`, and `Blunder`, plus evaluation graph, phase accuracy, and experimental game ratings |
| **Coach, Retry &amp; Explore** | Human-style coaching (**Leo** or **Pip**, **Direct** or **Encouraging**, optional local speech), **Show** consequence &amp; **Best** line replay, interactive square chips, **Retry** with hints/reveal, and **Explore / Practice** against the engine |
| **Skills &amp; Takeaways** | Recognizes 6 chess skills from verified mainline moves, tracks points locally on your device, and links end-of-review **Takeaways** straight back to the board |
| **Imports &amp; Share Links** | Import recent games by **Chess.com** or **Lichess** username (reuses Lichess evaluations when available), paste/upload **PGN or FEN**, and share positions or variations via URL |
| **Board Polish &amp; Audio** | Spatial pieces, animated evaluation bar, bent knight arrows, dark &amp; light themes, and opt-in **CC0** wood-board sound effects |

---

## Privacy &amp; Architecture

**100% local by default.** Games, reviews, saved history, skill progress, and preferences stay in your browser's **IndexedDB** (`Dexie`) and `localStorage`. PGN and FEN analysis never leaves your device; username lookups only query the Chess.com or Lichess public API you select.

| Package | Responsibility |
| --- | --- |
| [`apps/web`](apps/web) | Responsive React workspace, fixed-frame chessboard, provider &amp; PGN/FEN imports, ECO opening lookup, share links, and IndexedDB persistence |
| [`packages/core`](packages/core) | Chess rules, PGN parsing with variations, custom FEN positions, and immutable move trees |
| [`packages/engine-uci`](packages/engine-uci) | Cancellable browser-worker engine adapter (Stockfish 19 Lite WASM + built-in fallback evaluators) |
| [`packages/review-engine`](packages/review-engine) | Win-percentage deltas, 10 move grades, phase accuracy, tactical coaching, turning points, Skills, and retry comparison |

---

## Roadmap

V1 Game Review is complete. Next up alongside held-out grading &amp; Skills calibration ([PROGRESS.md](PROGRESS.md) · [Game Review Roadmap](docs/game-review/ROADMAP.md)):

- **Puzzles** — Unlimited tactical puzzle training sourced from the Lichess CC0 database
- **Lichess Online Play** — Play rated or casual Lichess games directly inside OpenChess
- **Pass & Play** — Face-to-face two-player chess on one device with clocks and Game Review handoff

---

## Quick Start

Requires **Node.js 24** ([`.nvmrc`](.nvmrc)) and **pnpm 11.25.0** ([`package.json`](package.json)).

```sh
git clone https://github.com/omeshsidda-ui/OpenChess.git
cd OpenChess
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:3000` and try a built-in sample game or import your own.

<details>
<summary><strong>Verification, production build &amp; browser tests</strong></summary>

```sh
pnpm typecheck       # TypeScript checks across all workspace packages
pnpm test            # Unit tests via Vitest
pnpm check:licenses  # Verify third-party license metadata
pnpm build           # Production static bundle + source archive in apps/web/dist
```

To run the desktop and mobile Playwright suites against the built bundle:

```sh
pnpm --filter @openchess/web exec vite preview --host 127.0.0.1 --port 3000 --strictPort
pnpm test:browser
pnpm test:browser:mobile
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup details and [AGENTS.md](AGENTS.md) for codebase conventions.

</details>

---

## License &amp; Credits

OpenChess is distributed under [**GPL-3.0-only**](LICENSE); earlier pre-Stockfish contributions retain their [**MIT notice**](LICENSE-MIT). Production builds bundle a source archive and upstream build instructions ([SOURCE.txt](SOURCE.txt)).

- **Engine:** [Stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js/tree/6ab3d63f7fe06d609b113f1caff2eac039542843) Lite single-threaded (`GPL-3.0`)
- **Chess Artwork, Openings &amp; Audio:** [Spatial pieces](apps/web/public/pieces/spatial/LICENSE) by Maurizio Monge (`MIT`), [Lichess openings](apps/web/public/openings/CC0.txt) (`CC0-1.0`), and [Chess Puzzle Blitz SFX](apps/web/public/sounds/ATTRIBUTION.txt) by el_boss (`CC0-1.0`)
- Full dependency list in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

*OpenChess is independent and unaffiliated with Chess.com or Lichess.*
