---
name: chesscom-ui-parity
description: Rules and visual diff loop for OpenChess UI/UX targeting Chess.com parity on mobile (< 768px iOS ergonomics) and desktop (>= 768px web layout). Use when building, redesigning, styling, or verifying OpenChess screens, navigation, or layouts.
---

Align OpenChess UI/UX with Chess.com's layout and ergonomics while preserving OpenChess's identity, shared components, and free GPL-3.0 scope. Read the [web guide](../../../apps/web/AGENTS.md), [design system](../../../apps/web/DESIGN.md), and [fixed board contract](../../../docs/design/README.md#fixed-board-contract) before editing.

## 1. Dual Target Parity

- **Mobile (`< 768px`):** Match the Chess.com iOS native app's ergonomics:
  - Keep the 5-tab bottom navigation bar (`Home`, `Puzzles`, `Review`, `Games`, `More`) and iOS-style grouped native lists.
  - Honor the [fixed board contract](../../../docs/design/README.md#fixed-board-contract): 0 px board frame movement or resize across moves, coach updates, retry, replay, overlays, flipping, and Back.
  - Use `>= 16px` font-size on inputs to prevent iOS Safari auto-zoom, and preserve safe-area spacing.
- **Desktop (`>= 768px`):** Match Chess.com's web layout:
  - Keep the OpenChess logo at the top of the left sidebar as Home.
  - Use the 3-column board/panel stage fitting cleanly inside `1280x720` with no clipped primary controls.
  - Reuse OpenChess's shared components (`apps/web/src/ui/`) and CSS tokens in [design-tokens.css](../../../apps/web/src/ui/design-tokens.css) across both viewports and themes.

## 2. Branding & Scope Guardrails

- **Preserve OpenChess identity:** Keep OpenChess branding, Leo/Pip, and the free, unlimited, account-free, local **GPL-3.0-only** open-source scope.
- **No Chess.com trademarks or bloat:** Never copy Chess.com trademarks or proprietary assets, and never add commercial or social bloat (`Free Trial`, `Ads`, `Shop`, `Forums`, `Clubs`, `News`).

## 3. Reference Capture & Visual Diff Loop

1. **Reference storage:** Store any Chess.com reference PNGs only in `previews/chesscom-ref/` (gitignored/untracked; never commit `previews/`).
2. **Desktop vs. Mobile references:**
   - **Desktop (`1280x720`):** When you need Chess.com web reference screenshots, check `browser-box status` (or run `browser-box start`) and capture **Desktop (`1280x720`)** PNGs into `previews/chesscom-ref/` via `@playwright/mcp`. Use `browser-box` + `@playwright/mcp` only for Desktop web references.
   - **Mobile (`< 768px`):** Use only the user's native **iOS Chess.com app** screenshots as the mobile target—never capture or target mobile-web Chess.com. If the task changes mobile UI and the user has not yet uploaded iOS Chess.com app screenshots for those screens (and none are saved in `previews/chesscom-ref/`), capture any needed Desktop references first, run `browser-box stop`, then pause and ask the user to upload the iOS Chess.com app screenshots before redesigning mobile.
3. **Auth & anti-bot boundary:** If a login or human-verification screen appears, stop and ask the user to complete it in `noVNC`—never bypass auth or anti-bot gates.
4. **Stop `browser-box` immediately:** Always run `browser-box stop` as soon as reference screenshots finish—before running `pnpm build`, Vite, or Playwright test suites—so RAM returns to `0 MiB` on the low-RAM VPS.
5. **Required pre-push visual check:** Always capture and visually inspect OpenChess dark and light screenshots at both `390x844` and `1280x720` side-by-side against their respective targets before pushing. Fix layout, contrast, clipping, or geometry regressions before shipping.
