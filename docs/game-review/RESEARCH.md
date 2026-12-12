# Open resources for Game Review

Use the [feature comparison](reference/comparison.md) to identify current gaps and the [engineering handoff](NEXT-SESSION.md) for the next benchmark.

Keep the complete paid-equivalent review free and OpenChess MIT-licensed. Distinguish benchmark tools from distributed dependencies. Check redistribution terms and attribution for each shipped asset, engine and dataset.

The existing notices record shipped dependencies. The candidates below can be evaluated independently. Record the upstream revision, license for the exact artifact, fixture provenance, and benchmark result when adopting one. [OpenChess notices](../../THIRD_PARTY_NOTICES.md)

| Resource and current use | Application and limits |
| --- | --- |
| [Stockfish](https://github.com/official-stockfish/Stockfish), reference candidate | Pin the binary, network, settings and node budget for reference lines. Compare tactical agreement, latency and memory with the local engine. Stockfish is GPLv3. Browser distribution requires evaluating the exact build and corresponding-source and notice obligations. The repo also calls for benchmarking a permissive WASM candidate. |
| [Lichess open database](https://database.lichess.org/), benchmark candidate | CC0 exports include full games, tactical puzzles with ratings and themes, and cached evaluations with depth, node counts and sometimes multiple lines. Sample by rating and time control. Keep quiet games and false-positive positions alongside puzzles. Record source IDs and sample dates. Cached lines vary in search effort. Existing provider imports are separate from adopting these bulk exports. |
| [Lichess accuracy methodology](https://lichess.org/page/accuracy), scoring reference | OpenChess uses the same logistic coefficient for centipawns. Lichess also documents a distinct per-move curve and volatility-weighted and harmonic aggregation. Compare effects on equal, lopsided and volatile games before changing the OpenChess formula. Neither score alone establishes human difficulty. |
| [Lichess openings](https://github.com/lichess-org/chess-openings/tree/48a8c0e733facfdc9a3723fe882e51ec28014074), integrated | OpenChess already pins this CC0 opening dataset. Preserve the recorded revision and attribution when updating it. |
| [Syzygy tables](https://syzygy-tables.info/) and [Lichess tablebase server](https://github.com/lichess-org/lila-tablebase), fixture references | The [expanded pilot](parity/pilot.md#expanded-drawing-defense-check) verifies three positions locally. Use supported positions to verify win/draw/loss for every candidate. Record side to move, castling rights, halfmove clock, and fifty-move-rule assumptions. Child-position outcomes must be interpreted from the correct side. Check licenses separately for probing code, server and any table files before redistribution. |
| [Maia research](https://www.maiachess.com/) and [Maia-2](https://github.com/CSSLab/maia2), personalization candidates | A skill-conditioned human move model can suggest the tempting defense a player might try. Verify its consequence independently with the engine. Evaluate rating-pool fit and check the selected model weights and code licenses before integration. |

## Product comparison

Chess.com’s public [move classification guide](https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-etc) is a starting point for studying expected-points loss and contextual labels. The [ledger](parity/sources.md) distinguishes the initial blocked retrieval from later help articles and supplied screen references. Its private coach logic and production thresholds are unverified. Compare the products on the same held-out games using lesson correctness, understandable explanations, and whether players can solve a related position afterward.
