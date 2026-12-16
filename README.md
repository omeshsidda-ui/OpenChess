<div align="center">

<img src="apps/web/public/icon-192.png" alt="OpenChess logo" width="96" height="96" />

# OpenChess

**Free, unlimited Chess.com-style Game Review, Play Online (Lichess), Play vs. Bots, Unlimited Puzzles, and Openings — running 100% in your browser.**

*Account-free, local-first, and open source under GPL-3.0-only.*

[Live Demo](https://open-chess-blue.vercel.app) · [Screenshots](#screenshots) · [Features](#why-openchess) · [Architecture](#privacy--architecture) · [Roadmap](#roadmap) · [Quick Start](#quick-start)

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-blue.svg?style=flat-square" alt="License: GPL-3.0" /></a>
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.9" />
  <img src="https://img.shields.io/badge/Engine-Stockfish%2019%20Lite%20WASM-4e8a38?style=flat-square" alt="Stockfish 19 Lite WASM" />
  <a href="https://github.com/omeshsidda-ui/OpenChess/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/omeshsidda-ui/OpenChess/ci.yml?branch=main&style=flat-square&logo=github&label=CI" alt="CI Status" /></a>
</p>

</div>

---

## Screenshots

### Desktop Workspace

<table>
  <tr>
    <th width="33%">Home</th>
    <th width="33%">Play Online (Lichess)</th>
    <th width="33%">Play vs. Bots</th>
  </tr>
  <tr>
    <td><img src="docs/design/screens/desktop-home.png" alt="OpenChess Desktop Home with quick-action buttons, Puzzles, Game Review, and Openings mini-board cards" /></td>
    <td><img src="docs/design/screens/desktop-play-online.png" alt="OpenChess Desktop Play Online live Lichess match with shared clocks, move list, and Draw/Abort/Resign controls" /></td>
    <td><img src="docs/design/screens/desktop-play-bots.png" alt="OpenChess Desktop Play vs. Bots setup with illustrated bot portraits and 2-step flow" /></td>
  </tr>
</table>

<table>
  <tr>
    <th width="33%">Isometric Puzzle Path</th>
    <th width="33%">Game Review Summary</th>
    <th width="33%">Guided Review &amp; Coach</th>
  </tr>
  <tr>
    <td><img src="docs/design/screens/desktop-puzzle-path.png" alt="OpenChess Desktop Isometric Puzzle Path with wood-ring tiles, cabin scenery, and rating stats" /></td>
    <td><img src="docs/design/screens/desktop.png" alt="OpenChess Desktop Game Review Summary showing evaluation graph, accuracy, skills, and ten move grades" /></td>
    <td><img src="docs/design/screens/desktop-guided.png" alt="OpenChess Desktop Guided Review showing coach feedback, best move arrow, move list, and retry controls" /></td>
  </tr>
</table>

### Mobile &amp; iPhone Web App

<table align="center">
  <tr>
    <th align="center">Home</th>
    <th align="center">Play Online</th>
    <th align="center">Play vs. Bots</th>
    <th align="center">Puzzle Path</th>
    <th align="center">Guided Review</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/design/screens/home.png" alt="OpenChess Mobile Home screen with 5-tab bar, Play CTA, sample games, and imports" width="160" /></td>
    <td align="center"><img src="docs/design/screens/mobile-play-online.png" alt="OpenChess Mobile Play Online live Lichess match with clocks, move strip, and Draw/Abort/Resign controls" width="160" /></td>
    <td align="center"><img src="docs/design/screens/mobile-play-bots.png" alt="OpenChess Mobile Play vs. Bots active game with clocks and controls" width="160" /></td>
    <td align="center"><img src="docs/design/screens/mobile-puzzle-path.png" alt="OpenChess Mobile Isometric Puzzle Path with scenery, Knight marker, and Solve Puzzles CTA" width="160" /></td>
    <td align="center"><img src="docs/design/screens/guided.png" alt="OpenChess Mobile Guided Review showing coach bubble, move badge, best move arrow, and Retry button" width="160" /></td>
  </tr>
</table>

> [!NOTE]
> The guided chessboard keeps a fixed position and size across moves, coach updates, line playback, retry, overlays, board flips, and browser Back. See [docs/design/README.md](docs/design/README.md) (including [Mobile Summary](docs/design/screens/summary.png)) for all screens.

---

## Why OpenChess

No subscription, no login wall, and no daily review or puzzle quota. OpenChess brings a complete chess training and analysis suite to any desktop or mobile browser.

| Capability | What You Get |
| --- | --- |
| **Game Review &amp; Stockfish 19 Lite WASM** | Lazy-loaded single-threaded Web Worker (`$0` server cost, no COOP/COEP headers required); Home skips engine downloads, with built-in WASM/TS fallbacks and **Quick / Deep / Maximum** presets |
| **10 Move Grades &amp; Reports** | `Brilliant`, `Great`, `Best`, `Excellent`, `Good`, `Book`, `Inaccuracy`, `Mistake`, `Miss`, and `Blunder`, plus evaluation graph, phase accuracy, and experimental game ratings |
| **Coach, Retry &amp; Explore** | Human-style coaching (**Leo** or **Pip**, **Direct** or **Encouraging**, optional local speech), **Show** consequence &amp; **Best** line replay, interactive square chips, **Retry** with hints/reveal, and **Explore / Practice** against the engine |
| **Skills &amp; Takeaways** | Recognizes 6 chess skills from verified mainline moves, tracks points locally on your device, and links end-of-review **Takeaways** straight back to the board |
| **Unlimited Puzzles (Puzzle Path)** | Lazy-loaded 476-puzzle Lichess CC0 pack (`621–2197` Elo) with an 8-tier (`Wood`–`Legend`) isometric Puzzle Path, quick mode drawer (**Daily Puzzle**, **Healthy Mix**, **Streak**, **Storm**, **Themes**, **History**), hints, and 1-tap Explore handoff |
| **Play Online (Lichess)** | Optional zero-dependency OAuth 2.0 PKCE login (`board:play`) for Rapid/Classical public seeks, **Play a Friend** Blitz/Rapid challenge links, server-synced clocks, Draw/Resign/Abort, strict anti-cheat engine lockout, home rating/W-D-L stats, auto-synced recent games, and one-tap **Game Review** handoff |
| **Play vs. Bots** | 10 unlocked bots (`600–2200` Elo) across `Beginner`–`Master` with original SVG portraits, 2-step setup, non-drifting clocks (`10 min`, `5 min`, `3 \| 2`, `Untimed`), `Friendly` / `Challenge` modes, and one-tap **Game Review** handoff |
| **CC0 Openings Explorer** | Tabular CC0 ECO book move explorer and searchable/filterable Openings directory (`1. e4`, `1. d4`, `Flank`) with direct **Explore with Engine** handoff |
| **Imports, Navigation &amp; Audio** | Desktop `Play / Puzzles / Learn` sidebar &amp; 5-tab Mobile shell, **Chess.com** / **Lichess** / **PGN / FEN** imports, share links, Spatial pieces, dark &amp; light themes, and opt-in **CC0** wood-board sounds |

---

## Privacy &amp; Architecture

**100% local by default.** Games, reviews, saved history, puzzle progress, skill points, and preferences stay in your browser's **IndexedDB** (`Dexie`) and `localStorage`. PGN, FEN, puzzle, and bot play run locally on your device without an account; username imports only query public APIs, and **Play Online** uses optional Lichess OAuth 2.0 PKCE (`board:play`).

| Package | Responsibility |
| --- | --- |
| [`apps/web`](apps/web) | Responsive React UI (`Home`, `Play Online`, `Play Bots`, `Isometric Puzzle Path`, `Openings`, `Game Review`), Lichess PKCE + Board API client, fixed-frame board, imports, share links, and IndexedDB storage |
| [`packages/core`](packages/core) | Chess rules, PGN parsing with variations, custom FEN positions, and immutable move trees |
| [`packages/engine-uci`](packages/engine-uci) | Cancellable browser-worker engine adapter (Stockfish 19 Lite WASM + built-in fallback evaluators) |
| [`packages/review-engine`](packages/review-engine) | Win-percentage deltas, 10 move grades, phase accuracy, tactical coaching, turning points, Skills, and retry comparison |

---

## Roadmap

Game Review, Play Online (Lichess), Play vs. Bots, CC0 Openings Explorer, and Unlimited CC0 Puzzles are live on `main` ([PROGRESS.md](PROGRESS.md) · [Game Review Roadmap](docs/game-review/ROADMAP.md)). Next up:

- **Pass &amp; Play** — Face-to-face two-player chess on one device with clocks and Game Review handoff
- **Held-out Grading &amp; Skills Calibration** — Validate move classifications and Skills recognition against held-out games

---

## Quick Start

Requires **Node.js 24** ([`.nvmrc`](.nvmrc)) and **pnpm 11.25.0** ([`package.json`](package.json)).

```sh
git clone https://github.com/omeshsidda-ui/OpenChess.git
cd OpenChess
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:3000` to explore Home, Play Bots, Puzzle Path, Openings, or Game Review.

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

## Creator &amp; Maintainer

**Omesh Sidda**

18-year-old Computer Science &amp; Engineering (CSE) student creating and maintaining OpenChess.

[GitHub profile](https://github.com/omeshsidda-ui) · [Source code](https://github.com/omeshsidda-ui/OpenChess) · [Report an issue](https://github.com/omeshsidda-ui/OpenChess/issues)

## License &amp; Credits

OpenChess is distributed under [**GPL-3.0-only**](LICENSE); earlier pre-Stockfish contributions retain their [**MIT notice**](LICENSE-MIT). Production builds bundle a source archive and upstream build instructions ([SOURCE.txt](SOURCE.txt)).

- **Engine:** [Stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js/tree/6ab3d63f7fe06d609b113f1caff2eac039542843) Lite single-threaded (`GPL-3.0`)
- **Chess Data, Artwork &amp; Audio:** [Spatial pieces](apps/web/public/pieces/spatial/LICENSE) by Maurizio Monge (`MIT`), [Lichess openings](apps/web/public/openings/CC0.txt) &amp; puzzles (`CC0-1.0`), and [Chess Puzzle Blitz SFX](apps/web/public/sounds/ATTRIBUTION.txt) by el_boss (`CC0-1.0`)
- Full dependency list in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

*OpenChess is independent and unaffiliated with Chess.com or Lichess.*
