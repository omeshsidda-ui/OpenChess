# Local chess evaluation

`createEngine()` runs evaluations in dedicated browser workers, reusing an idle worker for sequential requests. The worker uses chess.js for root legality and history. An original WebAssembly kernel searches child positions with iterative deepening, alpha-beta pruning, capture extensions and a soft search deadline. If the browser blocks compilation the original TypeScript search takes over. It is substantially weaker and slower than a compiled chess engine; depth and centipawns are approximate and should not be compared directly with Stockfish. The deadline is checked periodically and can be exceeded by a move-generation operation. A result at depth 0 means no full iteration finished.

Scores are from White's perspective: positive centipawns favor White; a positive mate means White can force mate and a negative mate means Black can. `mate` counts moves, `cp` is null for mate, and `pv` consists of UCI coordinate moves. A terminal checkmate is reported as mate 0. Draws score 0. Pass UCI `moves` and optionally `startFen` to retain repetition history when the reconstructed position exactly matches `fen`; otherwise evaluation uses the FEN alone. Abort signals cancel a search; `dispose()` cancels active work and prevents new work. Vite bundles the worker from its module URL.

For the legal root and TypeScript fallback the worker uses chess.js 1.4.0's internal legal move generator and make/undo operations to avoid computing SAN for every candidate. The dependency is pinned because these internals are not a public API. Capture extensions are bounded. The worker checks terminal positions before static cutoffs, resolves check evasions and includes immediate quiet mates following an evasion. Other quiet tactics beyond the horizon can still be missed. This evaluator is intended for interactive guidance, not adjudication.

For critical decisions, pass the actual UCI move as `compareMove`. The worker scores that root branch with a full alpha-beta window during the same iteration as its preferred line. An optional `comparison` starts with the played move and uses the same White perspective, depth and mate distance origin as the main result. Illegal or unavailable candidates have no comparison. A timeout discards both unfinished lines. The previous completed principal variation orders the next iteration.

### Distinct alternatives

A legal `compareMove` also requests `candidates`. This optional local record includes the source, budget, legal root count, best, played and (for two or more legal moves) runner-up. Each PV begins at the requested parent. Its second move is the opponent's searched reply. At depth one only tactical extensions may supply a reply. Require at least two completed plies for a normal reply search and check for terminal lines. Missing evidence, including a depth-zero timeout, says nothing about uniqueness.

The [root search](src/root.ts) orders the last completed leaders first. In mover-relative units let S be the current second score, initially negative infinity. Search the opponent with window (−∞, −S). A return at or above −S gives only an upper bound for the candidate. Discard it. A lower return proves a strict improvement at this search depth. Always search the played branch with a full window, even below S. Stable ties preserve distinct moves, including two equal best moves. The sweep tracks only the best threshold.

Scores are exact within this bounded tree and approximate for chess. Never combine a provider score with the local runner-up. A completed iteration cannot establish a unique defense at greater depth. See the [benchmark](../../docs/game-review/STATUS.md#distinct-candidates--12-december-2026).

### WebAssembly search

The [adapter](src/native.ts) feeds normalized positions and up to 100 prior plies to the [search](wasm/search.c). It packs moves as two seven-bit board indices plus a promotion code. The kernel uses 0x88 coordinates from a1. It checks king safety after moves, including en passant and castling. It orders branches using captures, promotions, previous best moves and quiet moves that caused cutoffs at the same ply. The hash table only affects move order. Evaluations include pawn structure, mobility, bishop pairs, development and a material-dependent blend of king shelter and activity. These are OpenChess heuristics.

The kernel polls the deadline every 128 nodes and unwinds its stack before reporting an incomplete iteration. A 96-ply safety limit also discards the iteration. The worker keeps the last completed depth. Candidate records identify the backend when available. No extra runtime download or server is required.

The MIT source and compiled module are committed together so normal builds need no C toolchain. To regenerate on Ubuntu 24.04 with clang-18 and lld-18 (18.1.3), run `sh packages/engine-uci/wasm/build.sh` at the repository root. Check the binary diff and run `pnpm exec vitest run packages/engine-uci` before shipping. The [differential tests](src/native.test.ts) compare legal subtree counts against chess.js. The [browser measurements](../../docs/game-review/STATUS.md#browser-engine-upgrade--12-december-2026) compare recommendations with a separate reference.

### Special judgment evidence

The optional `previous` ranking stores the preceding completed depth with its own scores. For a unique played leader at depth four, the worker audits possible piece offers with a full window for every legal response. It retains each piece capture and the strongest remaining check, capture or promotion, and quiet reply. Defense lines start at the original parent, including its move in their four-ply depth and mate distance. Incomplete audits are discarded. A proven win by mate against a runner-up losing by mate can trigger this audit earlier.

For mating leaders, `alternativeMate` gives another root move proved to mate within seven plies, null for a completed probe without a hit, or absent if unavailable. After an unrestricted first move, the attacker tries checks and check evasions. The defender can play every legal move. This is a sufficient test for another forced win. A negative result leaves longer mates and other quiet wins unresolved. The extra search uses the worker deadline, position history, legal moves and draw rules. It never replaces the root scores.

### Retry comparison

With a legal `compareMove` (the attempt), optional `recommendation` requests another full-window root score. The worker includes a legal recommendation as `reference` in the current and preceding candidate records, even when it ranks below second place. Both branches use the same parent, history and completed depth. Retry searches are temporary and never replace the saved review.
