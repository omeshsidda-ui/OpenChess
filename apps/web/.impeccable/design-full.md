---
name: OpenChess
description: Mobile Game Review and desktop chess analysis
colors:
  canvas: "#201f1d"
  surface: "#302f2c"
  ink: "#faf9f5"
  ink-muted: "#bcbab4"
  action: "#699b3f"
  action-edge: "#4c732d"
  focus-ring: "#bfed87"
  board-light: "#eeeed2"
  board-dark: "#769655"
  board-last: "#ecef6955"
  board-outline: "#355923"
  board-selected: "color-mix(in srgb, var(--board-dark) 36%, transparent)"
  board-dest: "color-mix(in srgb, var(--board-outline) 52%, transparent)"
  board-dest-ring: "color-mix(in srgb, var(--board-outline) 65%, transparent)"
typography:
  title:
    fontFamily: "Nunito Sans, IBM Plex Sans, system-ui, sans-serif"
    fontWeight: 920
    letterSpacing: "-0.45px"
  notation:
    fontFamily: "IBM Plex Mono, monospace"
rounded:
  control: "8px"
  action: "13px"
  sheet: "22px"
spacing:
  small: "8px"
  medium: "12px"
  large: "16px"
components:
  button-primary:
    textColor: "#ffffff"
    rounded: "{rounded.action}"
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
---

# OpenChess web design system

## Overview

**Classic Refined + Modern Native** is the approved direction. Retain the familiar chess review sequence, warm charcoal surfaces, bright green actions and illustrated coach. Make the current decision easy to see. Give the board the largest uninterrupted space.

Use the [screen guide](../../../docs/design/README.md) for approved examples and [product overview](../../../README.md) for scope. This file summarizes the shipped web app. When changing the visual system, update [design-tokens.css](../src/shared/styles/design-tokens.css) and the affected documentation together.

## Colors

The token snapshot above describes dark mode and the green board. Dark is the first-visit default. Respect the saved light theme and independent green, blue or wood board preferences. Use semantic variables such as `--screen-background`, `--surface`, `--ink`, `--ink-muted`, `--primary` and `--focus-ring`. In dark mode the primary gradient runs from #95c65a to #74a746. Pair grade colors with symbols and text.

## Typography

Use bundled Nunito Sans for mobile headings, labels and the move strip. The strip pairs SAN with piece artwork. Keep IBM Plex Mono for notation fields and existing desktop notation. Use tabular figures for score comparisons. Allow long coach text to wrap.

## Layout

Keep the library and summary scrollable above safe-area-aware footers. Use 16px side gutters for those screens. At 680px and below, [guided review](../src/features/review/mobile-guided.css) reserves separate tracks for the header, evaluation, coach, board, notation and controls. **Never move or resize the board during a review at the same viewport.** See the [geometry checks](../../../docs/design/README.md#fixed-board-contract).

## Elevation & Depth

Use inset separators within grouped rows. Give the primary action a 3px lower edge and a subtle top highlight. A dim backdrop and a raised sheet distinguish temporary tasks. Keep move notation directly on the canvas.

## Shapes

Use square board corners, circular move badges, softly rounded controls and grouped list ends. The coach speaks in a white bubble with a small tail. Reserve illustrations for the review entry and coach.

## Components

- **Mobile 5-Tab Shell (`<= 680px`)** uses `Home` (ratings, active resume banners, 1-tap inline Quick Play modes, and 4-row `UnifiedGameList` preview), `Puzzles` (isometric Puzzle Path & modes), `Review` (illustrated Game Review spotlight, Import sources, Learn & Analyze tools, and Sample Games), `Games` (header Refresh/Import/Search tools + full deduplicated `UnifiedGameList`), and `More` (flattened `Profile & Stats`, `Accounts & Sync`, `Dark mode`, `Board & Gameplay`, `Review & Coach`, and `About OpenChess`). Keep `.library-footer` height identical across top-level tabs without stacked sticky CTAs, and keep base resets inside `:where(.library) :where(button, a)` at `(0, 0, 0)` specificity so lazy-chunk component styles never lose padding or backgrounds.
- **Desktop Workspace (`> 680px`)** pairs a persistent left sidebar with a `1280×720`-fitting `DesktopHome` (Hero + 6-column `UnifiedGameList` + `TrainingSummary`) and a live `[Online | Bots | Pass & Play]` `DesktopPlaySwitcher` beside a stationary `.chessboard`.
- **Summary** uses a filled chart, aligned player columns, colored move counts and a fixed Start review action. Keep phase accuracy aligned with its sample count.
- **Reviewer** keeps the evaluation above the coach. Show individual moves in the strip and learning actions below. Keep the board mounted and fixed through both hints, Reveal and replay.
- **Sheets** use a clear title, close control and keyboard-accessible actions. Return to the underlying position on dismissal.

## Do's and Don'ts

Preserve visible focus, accessible names, 44px primary touch targets, 16px mobile inputs and selects (preventing iOS Safari auto-zoom), crisp un-desaturated piece rendering, reduced motion and local artwork licensing. Keep scores in White’s perspective even when the board flips. Avoid duplicate player panels above and below the guided board, floating dashboard cards around every section, fabricated ratings and subscription gates.

The native Review strength selector lives under Mobile `More -> Review & Coach` and inside Guided/Summary `More options` before a rerun. Desktop groups it in `Settings` and alongside `Analyze game`. Keep all three strengths free. The active run retains its starting budget.
