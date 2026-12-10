# Match Report

[The approved iPhone study](iphone-studies/match-report.png) establishes the visual direction for OpenChess. Lead with the move verdict and a sentence explaining its consequence. Place the board immediately after the evaluation and player label. Keep retry and move navigation within thumb reach.

## Palette and type

Warm paper `#faf6ef`, dark ink `#271f1a`, rust `#a03922`, and thin taupe rules define the light theme. First visits open in light mode. A saved dark preference uses brown-black paper with a lighter rust accent. Use [semantic tokens](../../apps/web/src/ui/design-tokens.css) for all new surfaces. Use IBM Plex Sans for reading and headings and Plex Mono for the compact guided header, notation, coordinates and scores. All font files ship locally.

Keep one filled action per group. On a reviewable mistake it is **Retry mistake**. During retry it is **Reveal move**. Use dividers and spacing to group the explanation, board and controls. Use text and shape as well as color for move verdicts and board states.

## Board artwork

Use the shared [Piece renderer](../../apps/web/src/ui/Piece.tsx) for the board, demo thumbnail and promotion picker. The twelve Spatial SVGs by Maurizio Monge are independently replaceable artwork. Square buttons own input and accessible names. The board uses parchment and walnut squares, amber for the last move, an inset outline for selection, dots for legal moves, and rings for captures. Keep arrow overlays transparent to pointer input. Keep asset paths relative to the deployment base and include licenses when changing artwork.

## Verification

Check the same position on desktop, 390 × 844 and a short phone, including both themes, keyboard focus, long commentary, retry, capture, promotion, overlays and browser Back. Run desktop and mobile browser suites. Distinguish Chromium viewport checks from physical iPhone Safari testing.

For requests for visual alternatives use the repository's [designs skill](../../.agents/skills/designs/SKILL.md). It renders the actual app. For mobile decisions, also inspect the actual phone viewport. The skill and its MIT license are copied from [David Ondrej’s pinned revision](https://github.com/davidondrej/skills/tree/e358988f76eb6b257efdcad51409e6003189383e/skills/designs).

Use the project-local [Impeccable skill](../../.agents/skills/impeccable/SKILL.md) for design critique and audits. Installed from [upstream revision ea6c3684](https://github.com/pbakaus/impeccable/tree/ea6c368455ab63a77ae59aabe933fa560691c019) using its manual Codex installation.
