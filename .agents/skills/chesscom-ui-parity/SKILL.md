---
name: chesscom-ui-parity
description: Measurement-driven visual parity workflow for OpenChess UI/UX targeting Chess.com desktop web and mobile iOS. Use when building, redesigning, styling, or visually verifying OpenChess screens, navigation, or layouts.
---

Align OpenChess UI/UX pixel-for-pixel with Chess.com's layout, palette, typography, and ergonomics while preserving OpenChess identity, shared components, and free GPL-3.0 scope. Read [apps/web/AGENTS.md](../../../apps/web/AGENTS.md), [apps/web/DESIGN.md](../../../apps/web/DESIGN.md), and the [fixed board contract](../../../docs/design/README.md#fixed-board-contract) before editing.

## 1. Dual Target Parity

- **Mobile (`<= 680px`):** Match the native Chess.com iOS app:
  - Keep the 5-tab bottom bar (`Home`, `Puzzles`, `Review`, `Games`, `More`) at a steady height across top-level tabs (without stacked sticky footer CTAs) and use single-owner iOS-style grouped lists.
  - Honor the [fixed board contract](../../../docs/design/README.md#fixed-board-contract): 0 px board frame movement or resize across moves, coach updates, retry, replay, overlays, flipping, and Back.
  - Use `>= 16px` font-size on inputs to prevent iOS Safari auto-zoom, and preserve safe-area spacing.
- **Desktop (`> 680px`):** Match Chess.com's web layout:
  - Keep the OpenChess logo at the top of the left sidebar as Home.
  - Fit the 3-column board/panel stage cleanly inside `1280×720` with zero clipped controls.
  - Reuse shared components (`apps/web/src/shared/`) and [design-tokens.css](../../../apps/web/src/shared/styles/design-tokens.css) across viewports and themes.

## 2. Branding & Scope Guardrails

- **Preserve OpenChess identity:** Keep OpenChess branding, Leo/Pip, and the free, unlimited, account-free, local **GPL-3.0-only** scope.
- **No Chess.com trademarks or bloat:** Keep Chess.com trademarks/proprietary assets and commercial/social bloat (`Free Trial`, `Ads`, `Shop`, `Forums`, `Clubs`, `News`) out of OpenChess.

## 3. Measurement & Visual Diff Loop

Use this section for visual parity changes. For navigation logic without layout or styling changes, exercise the affected journeys and existing board geometry tests. No new reference screenshots are needed for those tasks. Preserve existing untracked previews.

1. **Reference storage:** Store Chess.com reference PNGs, extracted specs, and scratch diff images only in `previews/chesscom-ref/` (gitignored/untracked; leave `previews/` out of git).
2. **Desktop (`1280×720`) DOM & CSS extraction:**
   - Start `browser-box` (`browser-box status` / `browser-box start`), capture `1280×720` Chess.com PNGs via `@playwright/mcp`, **and** run `browser_evaluate` to extract exact `getBoundingClientRect()` (column widths, heights, gaps, board/panel ratios) and `getComputedStyle()` (exact surface hexes, `borderRadius`, `padding`, `fontSize`, `fontWeight`, `boxShadow`) into `previews/chesscom-ref/desktop-spec.json`.
   - If a login or human-verification screen appears, pause and ask the user to complete it in `noVNC`.
   - **Always run `browser-box stop` immediately after reference captures/extraction finish**—before any `pnpm build`, Vite, or Playwright suite—so VPS RAM returns to `0 MiB`.
3. **Mobile (`<= 680px`) iOS measurement:**
   - Target only the user's native **iOS Chess.com app** screenshots (never mobile-web Chess.com). If any mobile screen lacks an iOS reference in `previews/chesscom-ref/`, capture Desktop references first, run `browser-box stop`, then pause and ask the user to upload those iOS screenshots.
   - Run a scratch `python3` + `PIL` script on the iOS screenshots (normalized to `390×844` width) to measure exact region heights/ratios (header, player bars, board, clocks, action bar, bottom nav) and sample hex swatches into `previews/chesscom-ref/ios-spec.json`.
4. **Multi-pass visual diff loop (minimum 3 iterations on parity/redesign work):**
   - Capture OpenChess dark & light screenshots (`390×844` and `1280×720`) plus OpenChess DOM bounding boxes/computed styles.
   - Compare OpenChess measurements against `desktop-spec.json` / `ios-spec.json` and generate scratch diff overlays in `previews/` (`python3` `PIL.ImageChops` or temporary `npx pixelmatch`—without adding diff libraries to `package.json`).
   - Inspect OpenChess PNGs, diff overlays, and numeric deltas side-by-side against `previews/chesscom-ref/`, fix every concrete mismatch (palette, surface contrast, button depth, radii, spacing, proportions), and re-capture until parity holds before pushing.
