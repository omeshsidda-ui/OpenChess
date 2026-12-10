# OpenChess interface design

The review board is the reference surface. A player should see the position, understand the current decision, and reach the next action with one hand.

## Shared styles

Use [design-tokens.css](../../apps/web/src/ui/design-tokens.css) for canvas, raised surfaces, dividing lines, text, emphasis, focus and action fills. Use ink on surfaces, accent ink for emphasized text and on-action for text on action fills. Keep verdicts readable as text in both themes. Pair color with a label or shape for selection, destination and last move.

Use the system sans for controls and coaching text and the display serif for titles. Group related content with space and a divider. Use one filled primary action per action group. Keep auxiliary actions in the move list or overflow sheet when they are outside the current task.

## Components and mobile flow

Reuse [Piece](../../apps/web/src/ui/Piece.tsx), [BoardArrow](../../apps/web/src/ui/BoardArrow.tsx) and [MobileSheet](../../apps/web/src/ui/MobileSheet.tsx). Games opens a summary, then guided review. On the guided screen keep player names beside the board, coaching immediately below it, and review actions in the bottom navigation. Preserve focus, legal move hints, promotion and Back behavior. Use 44px touch targets for navigation and retain a scrollable content region on short phones.

## Review a UI change

Use the same game and move when comparing screenshots. Check desktop, 390 × 844 and a shorter phone in both themes. Inspect long coach text, legal destinations, retry, promotion, move lists and keyboard focus. Run the desktop and mobile browser suites. Record real iPhone Safari separately from desktop Chromium viewport checks.

For requests for visual alternatives use the repository's [designs skill](../../.agents/skills/designs/SKILL.md). It renders the actual app. For mobile decisions, also inspect the actual phone viewport. The skill and its MIT license are copied from [David Ondrej’s pinned revision](https://github.com/davidondrej/skills/tree/e358988f76eb6b257efdcad51409e6003189383e/skills/designs).

Use the project-local [Impeccable skill](../../.agents/skills/impeccable/SKILL.md) for design critique and audits. Installed from [upstream revision ea6c3684](https://github.com/pbakaus/impeccable/tree/ea6c368455ab63a77ae59aabe933fa560691c019) using its manual Codex installation.
