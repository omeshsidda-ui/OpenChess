# Coach and grading benchmark

[Read the seven-game report with all 359 move grades and coach lines.](BENCHMARK-RESULTS.md)

From the root, run `pnpm dlx tsx packages/review-engine/benchmark.mts` after installing workspace dependencies. The default is depth 8 with a five-ply extension for checks, mate scores and large score differences. Set DEPTH=10 for a slower second pass or TRACE=1 to print the raw lines to stderr. These public game scores emphasize tactics and cannot establish accuracy on a typical player’s games. The benchmark deliberately leaves book recognition off and searches every decision, including positions the browser might skip under its time budget.

## Sources and gaps identified before tuning

- [Chess-Review](https://github.com/T-Julsgaard/Chess-Review/tree/6f52778a35891adc5ca94867611e9d9738555de8) (GPL-3.0) checks voluntary material investment and short recoveries. [Open Brilly Finder](https://github.com/Dash1971/open-brilly-finder/tree/3cd6ac20a1d79de5aaf4b48fd96f7bb94e6bfdba) (AGPL-3.0) screens legal exchange gains of at least two points. Its model was evaluated on one held-out player. Use the exchange principle alongside OpenChess's independent two-depth and defense checks. A deficit in just one PV can hide a straightforward recapture.
- [WintrChess](https://github.com/WintrCat/wintrchess/tree/d145b20968955ca955cafe3fc3b51305f3bf41f9) (GPL-3.0) checks runner-up loss and excludes free captures. Require outcome separation as well. A small gap near a boundary or a win that already existed should not manufacture a turnaround.
- Keep the [Lichess win curve](https://lichess.org/page/accuracy) and [published loss bands](https://support.chess.com/en/articles/8572705) already in OpenChess. Win percentage is a proxy for rating-dependent expected points. Lichess's move accuracy and volatility-weighted game aggregation measure a separate quantity. Keep existing OpenChess accuracy and retry compatibility.
- [chonse2](https://github.com/ICARUS-2/chonse2/tree/cf5be9f6ecc8c7f8c8ec6b3c11cde1f41b076b23) (AGPL-3.0) compares board facts on played and alternative lines. Prefer one verifiable idea over stacked verdicts and generic praise. Check the move and board before naming targets, and distinguish an engine possibility from the actual game.

These are independent implementations with chess.js and the existing Stockfish installation. No source code, trained weights, text templates or datasets from the reference projects are incorporated.

## What to look for

- Réti–Tartakower, Vienna 1910. At depth 7 the main search missed the queen sacrifice. The deeper pass should see 9.Qd8+ Kxd8 10.Bg5+ and mate. Either legal king retreat can appear in the engine line.
- [Carlsen–Anand, Sochi 2014, game 6](https://john1hsu.github.io/chess-graph/articles/carlsen-versus-anand-sochi-2014-game-6.html). Compare 26.Kd2 with 26...a4. The first move allows 26...Nxe5 and the second misses it. Look for 27.Rxg8 Nxc4+ in the explanation.
- Use the unit suite for fixed evidence. It covers stale lines, ties, mate zero, a legal recapture outside the chosen line, pinned defenders, and first-move claims in the 24 Lichess puzzles. A puzzle theme may describe a later move.
