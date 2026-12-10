# Pilot results and exact fixtures

OpenChess baseline revision [1b84e05](https://github.com/omeshsidda-ui/OpenChess/tree/1b84e05a4e9b3f50a7d0def11b78f86c4185562c). The runner used the checked-in app, Chromium at 390 × 844, English, a new local session and no paid service. [Corrected pilot, rules and tablebase log](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48591659376) · [Reproducible runner and scripts](https://github.com/omeshsidda-ui/OpenChess/tree/55d9fd3099a7b5deef9e146353e25581fc6f37ac/scripts)

## Positive and negative controls

| Movetext from the standard initial position | Final FEN | Independent result |
| --- | --- | --- |
| `1. f3 e5 2. g4 Qh4# 0-1` | `rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3` | White is mated. Zero legal replies. |
| `1. e4 e5 2. f3 Nc6 3. g4 Qh4+ *` | `r1b1kbnr/pppp1ppp/2n5/4p3/4P1Pq/5P2/PPPP3P/RNBQKBNR w KQkq - 1 4` | White is checked. Ke2 is the only legal reply. |

The original planning fixture used the second sequence with a mate suffix. An independent reviewer spotted the escape and python-chess confirmed both legal move sets. The first exploratory UI run used the original annotation, so use the corrected run to characterize mate behavior. A recorded result alone cannot establish mate; resignation while in check is possible.

## OpenChess walkthrough

1. Imported the positive fixture with Pilot White and Pilot Black through Games → Import game → Open game. The summary identified Barnes Opening: Fool’s Mate and started a sweep.
2. After completion the summary showed two book moves per side, zero mistakes/blunders, and a dash for each accuracy. Missing accuracy is consistent with zero non-book scored moves. It should never be rendered as zero percent.
3. Start review opened at `f3` with the opening-book explanation. The move strip contained all four plies. The available forward action was Finish review. There was no retry on this initial screen, so this pilot could not exercise a retry transition.
4. Back returned to the summary. Back to Games and reopening the saved game displayed the same game and opening. This was an immediate snapshot; it does not establish eventual analysis completion after reopening.
5. For the separate demo game, the repository’s mobile browser suite covers start review → retry → exit → reveal → Back → successful move → move list → share → reopen. Keep the pilot and the demo distinct. [Browser test](../../../tests/browser/mobile.cjs)

**What failed for the player:** the short game ends in a teachable mate, yet no decisive mistake is surfaced. Named opening lines include traps. The current sweep filters book positions and the reviewer prioritizes book labels. This also affects turning-point selection. Adding a Retry button to the opening position would not fix lesson selection. [Search scheduler](../../../apps/web/src/useAnalysis.ts) · [Reviewer](../../../packages/review-engine/src/index.ts)

## Exact retry fixture

Black to move: `8/8/6P1/7k/4K3/8/8/8 b - - 0 1`. Fresh position, no castling or en-passant, halfmove clock zero. Five legal moves. Each row starts at this same root. WDL values are from **Black’s** perspective and use the negated child-position result.

| Black move | Root WDL | Retry verdict |
| --- | ---: | --- |
| Kh6 | 0 | Accept — draw |
| Kxg6 | 0 | Accept — draw, bare kings |
| Kg5 | −2 | Reject — loss |
| Kh4 | −2 | Reject — loss |
| Kg4 | −2 | Reject — loss |

Generated and probed with python-chess and the pinned KPvK WDL table. The confirmation applies to outcomes; this probe did not compute a distance-to-mate or unique punishment line. Future UI tests should also cover an illegal move, reveal, Back and app reopening. [Table file](https://github.com/niklasf/python-chess/blob/0ae24c0791c05276a67fa1f54b8170f051168ce3/data/syzygy/regular/KPvK.rtbw) · [Probe script](https://github.com/omeshsidda-ui/OpenChess/blob/55d9fd3099a7b5deef9e146353e25581fc6f37ac/scripts/parity-truth.py)
