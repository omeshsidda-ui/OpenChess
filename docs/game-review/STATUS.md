# Current Game Review status

## Shipped baseline

Source inspection at [4df64e1](https://github.com/omeshsidda-ui/OpenChess/tree/4df64e12fc3e0de8ff859d62190e306dcf0146d0). The demo uses recorded results. Imported games receive a bounded browser search and selected turning points receive more time. The UI supports replay, retry, sharing and local saves. Retry checks the recommended move. Lichess imports can reuse provider evaluations. [App overview](../../README.md)

The original TypeScript evaluator returns a single line. The reviewer ranks qualifying moves by estimated loss and can describe a mating line, a fork or an immediate capture of the moved piece. Shallow search can change the verdict. Retry can reject an equally good move. [Engine contract](../../packages/engine-uci/README.md) · [Review code](../../packages/review-engine/src/index.ts)

Match Report is the adopted interface. On phones the coach appears before the board and retry is the primary action on mistakes. Desktop, mobile and promotion use locally bundled Spatial artwork. [Design rules and reference](../design/README.md)

## Verification

The previously recorded Chromium run under `/OpenChess/` reached its first evaluation in about 0.31 seconds and finished a 16-ply fixture in about 3.66 seconds on the development machine. The recorded mobile check used a 390 × 844 viewport. Neither result establishes real-phone performance. The [Match Report CI run](https://github.com/omeshsidda-ui/OpenChess/actions/runs/48564742300) passed typechecking, unit tests, production build, and desktop and mobile Chromium smoke checks, including font loading and decoding all twelve Spatial pieces. Physical iPhone Safari remains unverified.

## Research handoff

Three GPT-6 Luna planning agents contributed scope, screen documentation and benchmark work packages. The [parity research plan](PARITY-RESEARCH-PLAN.md) is ready. The feature inventory and platform walkthroughs are pending. The next research task is the pilot game with dated source records and a screen-by-screen trace.

## Next engineering task

Confirm Match Report and the new Spatial pieces on iPhone Safari, including a short viewport, both themes, and a long explanation. Then create a reproducible endgame retry fixture with two drawing moves and a plausible losing move. Record the FEN including the halfmove clock, move history if relevant, all three moves, and tablebase outcomes from the mover’s perspective. Exercise the current retry flow and capture the observed verdicts before changing it. The next implementation should credit both draws and show how the losing move is punished. [Acceptance criteria](ROADMAP.md)
