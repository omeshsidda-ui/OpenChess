# Current Game Review status

## Shipped baseline

Source inspection at [4df64e1](https://github.com/omeshsidda-ui/OpenChess/tree/4df64e12fc3e0de8ff859d62190e306dcf0146d0). The demo uses recorded results. Imported games receive a bounded browser search and selected turning points receive more time. The UI supports replay, retry, sharing and local saves. Retry checks the recommended move. Lichess imports can reuse provider evaluations. [App overview](../../README.md)

The original TypeScript evaluator returns a single line. The reviewer ranks qualifying moves by estimated loss and can describe a mating line, a fork or an immediate capture of the moved piece. Shallow search can change the verdict. Retry can reject an equally good move. [Engine contract](../../packages/engine-uci/README.md) · [Review code](../../packages/review-engine/src/index.ts)

Match Report is the adopted interface. On phones the coach appears before the board and retry is the primary action on mistakes. Desktop, mobile and promotion use locally bundled Spatial artwork. [Design rules and reference](../design/README.md)

## Verification

The previously recorded Chromium run under `/OpenChess/` reached its first evaluation in about 0.31 seconds and finished a 16-ply fixture in about 3.66 seconds on the development machine. The recorded mobile check used a 390 × 844 viewport. Neither result establishes real-phone performance. The [Match Report CI run](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48564742300) passed typechecking, unit tests, production build, and desktop and mobile Chromium smoke checks, including font loading and decoding all twelve Spatial pieces. Physical iPhone Safari remains unverified.

## Research handoff

The [Luna research snapshot](parity/README.md) contains six work packages, a source ledger, actual OpenChess walkthrough and independent ground truth. The [pilot](parity/pilot.md) confirmed the opening trap omission and pinned two valid drawing moves in a Black-to-move endgame. Public iOS/Android descriptions were verified. Current competitor tiers, exact screens and alternate retry behavior still need direct walkthroughs; record them using [the ledger](parity/sources.md).

## Next engineering task

Reproduce the all-book Fool’s Mate case through PGN import. Retain the opening name while surfacing 2.g4, showing the legal mate and taking the player to the losing decision. Ensure the companion position allows Ke2 and is never reported as terminal mate. Verify ordinary opening moves, empty accuracy and mobile navigation. Afterward use the pinned five-move fixture for equivalent retry acceptance. Real iPhone Safari validation of Match Report remains open. [Implementation order](parity/implementation-map.md)
