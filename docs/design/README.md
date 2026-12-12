# Game Review design guide

Our first priority is full parity with Chess.com’s paid Game Review, screen by screen and action by action, under the OpenChess name. Make the entire experience free to everyone, open source and MIT-licensed, with no subscription, account requirement or review quota.

## Reference and acceptance

Use [screen IDs and comparisons](../game-review/parity/screens.md) to trace each change to the corresponding paid experience. Record platform, version, viewport, theme, game, ply and action. Keep native iOS, Android, narrow web and desktop observations separate. Where references are missing, preserve working behavior and record the gap.

Compare screen order, board size and position, spacing, typography, colors, icons, controls and overlays at matching states. Check gestures, transitions, timing, press feedback, recovery and Back with recordings or hands-on tests. Keep accessible names, focus, keyboard support and reduced motion. Use original or suitably licensed artwork, fonts and text. Retain required notices. Use semantic tokens and deployment-relative asset paths.

## Current mobile interface

OpenChess defaults to dark mode and honors a saved light preference. Use the [shared tokens](../../apps/web/src/ui/design-tokens.css) for the charcoal canvas, green actions, selection, focus, and green, blue or wood boards. Headings and controls use locally bundled Nunito Sans. Keep IBM Plex Mono for notation.

The approved mobile design combines Classic Refined and Modern Native. Use the warm charcoal background, grouped game rows with inset dividers and raised green primary actions. At phone widths, center the title, give the library 16px side margins and keep primary actions above the bottom safe area. Let content scroll clear of the fixed controls. Use Home, My Games and Settings for the library. During review, replace those tabs with move and retry controls. Use the illustrated coach, an edge-to-edge square board where height allows, and coordinates inside the squares. Keep the board at identical coordinates and dimensions throughout each review on a fixed viewport. Reserve space above for the evaluation and coach, and below for notation and actions. Long feedback scrolls within the bubble. Player names and opening details are available in Skills. Flip board in the options sheet changes perspective without moving the frame. See the [book move](screens/guided-book.png) and [retry](screens/guided-retry.png) examples.

The [Home](screens/home.png), [summary](screens/summary.png) and [guided review](screens/guided.png) captures show the implementation at 390 × 844. The summary leads with the illustrated coach and evaluation chart. Keep player names, accuracy and colored move counts aligned in two columns. The [expanded view](screens/summary-expanded.png) adds the remaining grades above key moments and game stats. See the [screen evidence](../game-review/parity/screens.md) before claiming a match.

## Historical baseline · Match Report

The following study and styling describe the previous direction. They no longer govern new designs.

The [iPhone study](iphone-studies/match-report.png) placed the verdict and consequence above the board, with retry and navigation within thumb reach.

### Palette and type

Warm paper `#faf6ef`, dark ink `#271f1a`, rust `#a03922`, and thin taupe rules define the light theme. First visits open in light mode. A saved dark preference uses brown-black paper with a lighter rust accent. The [baseline tokens](../../apps/web/src/ui/design-tokens.css) specify IBM Plex Sans for reading and headings and Plex Mono for the compact guided header, notation, coordinates and scores. All font files ship locally.

The study uses one filled action per group. On a reviewable mistake it is **Retry mistake**. During retry it is **Reveal move**. It uses dividers and spacing to group the explanation, board and controls. Use text and shape as well as color for move verdicts and board states.

### Board artwork

The baseline uses the shared [Piece renderer](../../apps/web/src/ui/Piece.tsx) for the board, demo thumbnail and promotion picker. The twelve Spatial SVGs by Maurizio Monge are independently replaceable artwork. Square buttons own input and accessible names. The board uses parchment and walnut squares, amber for the last move, an inset outline for selection, dots for legal moves, and rings for captures. Keep arrow overlays transparent to pointer input. Keep asset paths relative to the deployment base and include licenses when changing artwork.

## Verification

Check the same position on desktop, 390 × 844 and a short phone, including both themes, keyboard focus, long commentary, retry, capture, promotion, overlays and browser Back. Run desktop and mobile browser suites. Distinguish Chromium viewport checks from physical iPhone Safari testing.

Use the repository's [designs skill](../../.agents/skills/designs/SKILL.md) only when the user requests visual alternatives. It renders the actual app. For mobile decisions, also inspect the actual phone viewport. The skill is adapted under the MIT license from [David Ondrej’s pinned revision](https://github.com/davidondrej/skills/tree/e358988f76eb6b257efdcad51409e6003189383e/skills/designs).

Use the project-local [Impeccable skill](../../.agents/skills/impeccable/SKILL.md) for design critique and audits. Installed from [upstream revision ea6c3684](https://github.com/pbakaus/impeccable/tree/ea6c368455ab63a77ae59aabe933fa560691c019) using its manual Codex installation.
