# OpenChess session log

## 2026-12-11 · Replayable Game Review coaching

- Added played and better continuations to desktop and mobile Game Review, including verified mate and drawing lines. Ordinary retry now leaves differences from the recommended move ungraded.
- Added and independently checked a public game fixture at 43...Rxc2. OpenChess identified the missed 43...Rb5# and replayed 44.Bh3+ from the played move. Recorded current Chess.com web, mobile, and paid capabilities in the [evidence ledger](docs/game-review/parity/sources.md).
- Local checks passed for typechecking, 29 unit tests, production build, licenses, Syzygy, the desktop browser flow, and mobile Chromium at 375 × 667 and 390 × 844. The experimental 280 ms cutoff still falsely rejected one of six exact draws and accepted none of the fourteen losses.
- The browser session for Chess.com could not start, so the paid same-game verdict and blind player comparison remain open. Physical iPhone Safari was unavailable.
- Next, capture the same-game Chess.com review and measure transfer on held-out positions. [Game Review status](docs/game-review/STATUS.md)
