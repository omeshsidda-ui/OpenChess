<div align="center">

<img src="apps/web/public/icon-192.png" alt="OpenChess knight logo" width="96" height="96" />

# OpenChess

**Free, unlimited, local-first Chess.com-style Game Review in your browser, with online play via Lichess, live Watch (Events, TV &amp; Streamers), bots, Pass &amp; Play, puzzles, and an openings explorer.**

[**Try OpenChess**](https://open-chess-blue.vercel.app) · [Features](#why-openchess) · [Screenshots](#screenshots) · [Privacy](#privacy--architecture) · [Roadmap](#roadmap) · [Changelog](CHANGELOG.md) · [Quick Start](#quick-start)

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0--only-blue?style=flat-square" alt="GPL-3.0-only license" /></a>
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&amp;logo=typescript&amp;logoColor=white" alt="TypeScript 5.9" />
  <img src="https://img.shields.io/badge/Engine-Stockfish%2019%20Lite%20WASM-4e8a38?style=flat-square" alt="Stockfish 19 Lite WASM" />
  <a href="https://github.com/omeshsidda-ui/OpenChess/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/omeshsidda-ui/OpenChess/ci.yml?branch=main&amp;style=flat-square&amp;label=CI" alt="CI status on main" /></a>
</p>

</div>

Open a sample game or paste a PGN to try guided Game Review without an account. If you’d like to follow development, [star the repository](https://github.com/omeshsidda-ui/OpenChess).

## Why OpenChess

| Feature | What you can do |
| --- | --- |
| **Game Review with Stockfish 19 Lite WASM** | Review as many games as you like without an account. Get ten move grades, including verified Brilliant sacrifices, Misses and Blunders, plus accuracy calibrated against Lichess. Follow the Move Coach, replay better lines, and retry critical moves on the board. |
| **Play Online and Profile & Stats** | Connect your Lichess account with OAuth 2.0 PKCE. Join public Rapid or Classical seeks (including 10+0, 15+10, and 30+0) or send a Play a Friend link. See synced ratings, rating history, per-speed records, and recent games alongside local training progress. |
| **Pass & Play** | Share one screen over the board with optional clocks, one-ply takeback, and four flip modes, including `rotate-top` for players sitting opposite each other. Resume an unfinished match from Home and open finished games in Games or Game Review. |
| **Play vs. Bots** | Choose from ten illustrated personalities across Beginner to Master, practice with hints or play a challenge, resume from Home, and find finished games in Games for review. |
| **Unlimited puzzle practice and Openings** | Climb the isometric Wood-to-Legend Puzzle Path or choose Daily Puzzle, Streak, Storm, or themed practice. Explore a searchable ECO book. The bundled puzzle pack and opening data come from Lichess under CC0. |
| **Live Watch (Events, TV & Streamers)** | Follow live FIDE/OTB broadcasts, stream Lichess TV & Playing Now grandmaster games with ticking clocks and optional local Stockfish eval, browse a 3-day tournament schedule, discover live Twitch/YouTube chess streamers from Lichess and Chess.com, and jump into Game Review in one tap. |

## Screenshots

### Desktop

<table>
  <tr><th width="25%">Home</th><th width="25%">Play Online</th><th width="25%">Profile &amp; Stats</th><th width="25%">Play vs. Bots</th></tr>
  <tr>
    <td><img src="docs/design/screens/desktop-home.png" alt="Connected desktop Home with Play Online first, Lichess ratings, and a recent game" /></td>
    <td><img src="docs/design/screens/desktop-play-online.png" alt="Desktop Play Online setup with a starting board, Rapid time control, and Play a Friend" /></td>
    <td><img src="docs/design/screens/desktop-profile-stats.png" alt="Desktop Profile and Stats with a Rapid rating chart and per-speed records" /></td>
    <td><img src="docs/design/screens/desktop-play-bots.png" alt="Desktop bot picker with illustrated opponents grouped by difficulty" /></td>
  </tr>
</table>

<table>
  <tr><th width="25%">Pass &amp; Play</th><th width="25%">Isometric Puzzle Path</th><th width="25%">Game Review Summary</th><th width="25%">Guided Review &amp; Coach</th></tr>
  <tr>
    <td><img src="docs/design/screens/desktop-pass-and-play.png" alt="Desktop Pass and Play midgame with clocks, move list, and takeback" /></td>
    <td><img src="docs/design/screens/desktop-puzzle-path.png" alt="Desktop Wood Puzzle Path with isometric stepping stones, cabin, and progress panel" /></td>
    <td><img src="docs/design/screens/desktop.png" alt="Desktop review summary with a board, evaluation chart, and player accuracy" /></td>
    <td><img src="docs/design/screens/desktop-guided.png" alt="Desktop guided review with a coach explanation, best-move arrow, and retry control" /></td>
  </tr>
</table>

### Mobile

<table align="center">
  <tr><th>Home</th><th>Play Online</th><th>Profile &amp; Stats</th><th>Play vs. Bots</th></tr>
  <tr>
    <td><img src="docs/design/screens/home.png" alt="Connected mobile Home with Lichess ratings and 1-tap Play modes" width="170" /></td>
    <td><img src="docs/design/screens/mobile-play-online.png" alt="Mobile Lichess game with clocks and live game controls" width="170" /></td>
    <td><img src="docs/design/screens/mobile-profile-stats.png" alt="Mobile Profile and Stats with a Rapid rating chart and per-speed records" width="170" /></td>
    <td><img src="docs/design/screens/mobile-play-bots.png" alt="Mobile bot game with two clocks and move controls" width="170" /></td>
  </tr>
</table>

<table align="center">
  <tr><th>Pass &amp; Play</th><th>Isometric Puzzle Path</th><th>Game Review Summary</th><th>Guided Review &amp; Coach</th></tr>
  <tr>
    <td><img src="docs/design/screens/mobile-pass-and-play.png" alt="Mobile Pass and Play midgame with the top pieces rotated for the second player" width="170" /></td>
    <td><img src="docs/design/screens/mobile-puzzle-path.png" alt="Mobile Wood Puzzle Path with a knight marker and Solve Puzzles button" width="170" /></td>
    <td><img src="docs/design/screens/summary.png" alt="Mobile Game Review Summary with coach recap, evaluation chart, and accuracy comparison" width="170" /></td>
    <td><img src="docs/design/screens/guided.png" alt="Mobile Guided Review with a coach explanation, best-move arrow, and Retry button" width="170" /></td>
  </tr>
</table>

Connected screens use fictional Lichess data. See the [interface guide](docs/design/README.md) for the fixed-board behavior during guided review.

## Privacy &amp; Architecture

OpenChess is a static React and TypeScript app. It loads Stockfish on demand in a browser Web Worker. Pasted PGN and FEN stay on your device during analysis. IndexedDB stores saved games, reviews, and training progress, and browser storage holds preferences and one unfinished match per local play mode. Local clocks pause while the match is closed and continue when you resume.

- Public game imports and the **Watch** tab contact public read-only endpoints on `lichess.org` (broadcasts, Live TV, live streamers) or `api.chess.com` (public game archives, live streamers) only when you open them. If you choose to remember a public username, OpenChess refreshes that feed. Reviews of games imported from Lichess may also send a position (FEN) to Lichess’s cloud evaluation API.
- **Connect Lichess** starts OAuth 2.0 PKCE. After you connect, the browser talks directly to Lichess for play, ratings, and recent games. Engine analysis and hints are disabled during an active online game.
- A game share link contains game data in its URL fragment. Anyone you send the link to can open the game.

| Workspace | Role |
| --- | --- |
| [Web app](apps/web) | UI, provider integrations, and local storage |
| [Chess core](packages/core) | Rules, PGN and FEN, and immutable move trees |
| [Engine adapter](packages/engine-uci) | Cancellable Stockfish worker with local fallbacks |
| [Review engine](packages/review-engine) | Move grading, accuracy, coaching, turning points, and retry |

## Roadmap

- **Endgames** · A dedicated practice mode.
- **Game Review calibration** · Test exchange sacrifices, missed wins, and time-sensitive positions on fresh games and physical phones.

See the [changelog](CHANGELOG.md), [project progress](PROGRESS.md), and the [Game Review roadmap](docs/game-review/ROADMAP.md).

## Quick Start

Use Node.js 24 ([`.nvmrc`](.nvmrc)) and pnpm 11.25.0 ([`package.json`](package.json)).

```sh
git clone https://github.com/omeshsidda-ui/OpenChess.git
cd OpenChess
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Run `pnpm build` for the static bundle and source archive in `apps/web/dist`.

## Contributing

Read the [contributor guide](CONTRIBUTING.md) for local checks, browser tests, and the preview workflow. Follow the [Code of Conduct](CODE_OF_CONDUCT.md). Use [GitHub Issues](https://github.com/omeshsidda-ui/OpenChess/issues) for bugs and feedback, and see the [Security Policy](SECURITY.md) to report a vulnerability privately.

## Creator &amp; Maintainer

**Omesh Sidda**, an 18-year-old Computer Science & Engineering student. [GitHub profile](https://github.com/omeshsidda-ui) · [OpenChess repository](https://github.com/omeshsidda-ui/OpenChess)

## License &amp; Credits

OpenChess is [GPL-3.0-only](LICENSE). Earlier contributions retain their [MIT notice](LICENSE-MIT). Production builds ship a source archive and upstream build instructions. See [SOURCE.txt](SOURCE.txt).

- **Engine** · [Stockfish.js 19.0.2 Lite, single-threaded](https://github.com/nmrugg/stockfish.js/tree/6ab3d63f7fe06d609b113f1caff2eac039542843) (GPLv3).
- **Chess data** · [Lichess openings](apps/web/public/openings/CC0.txt) and [puzzles](https://database.lichess.org/#puzzles) (CC0).
- **Art and sound** · [Spatial pieces](apps/web/src/shared/assets/pieces/spatial/LICENSE) by Maurizio Monge (MIT) and [Chess Puzzle Blitz SFX](apps/web/public/sounds/ATTRIBUTION.txt) by el_boss (CC0).

See [Third-Party Notices](THIRD_PARTY_NOTICES.md) for the complete credits. OpenChess is independent of Chess.com and Lichess.
