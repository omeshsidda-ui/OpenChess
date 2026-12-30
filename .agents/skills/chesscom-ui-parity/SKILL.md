---
name: chesscom-ui-parity
description: Measurement-driven Chess.com visual parity rules and bundled HMR capture script for Mobile iOS (<= 680px) and Desktop (1280x720). Do NOT use for non-visual logic, engine work, or releases.
disable-slash-command: true
---

# Chess.com Visual Parity System

Align OpenChess UI/UX with Chess.com's layout, palette, typography, and ergonomics while preserving 100% OpenChess branding (Leo/Pip, OpenChess wordmark/knight), free local **GPL-3.0-only** scope, and zero commercial/social bloat (`Free Trial`, `Ads`, `Shop`, `Forums`, `Clubs`, `News`). Read [apps/web/AGENTS.md](../../../apps/web/AGENTS.md) and [apps/web/DESIGN.md](../../../apps/web/DESIGN.md) before editing.

## Dual Targets

- **Track A — Mobile iOS (`<= 680px`, `390×844` & `375×667`):**
  - Match native **Chess.com iOS** screenshots only (never mobile-web Chess.com).
  - Persistent 5-tab bottom bar: `Home · Puzzles · Train · Watch · More` at a steady footer height on root tabs (`hidesBottomBarWhenPushed` on drill-downs; `Game History` and `Game Review` are pushed routes).
  - Honor the [fixed board contract](../../../docs/design/README.md#fixed-board-contract): **0 px** `.guided-board` movement or resize across moves, coach updates, retry, replay, overlays, flipping, and Back.
  - Enforce `>= 16px` input/select font-size, `>= 44×44px` primary tap targets, safe-area spacing, and `0` horizontal overflow.
- **Track B — Desktop Web (`> 680px`, `1280×720` Dark & Light + `1024×720`):**
  - `170px` left sidebar (OpenChess logo = Home, `24px` 3D icons on 4 groups, `20px` 3D flyout icons, quiet monochrome `20px` bottom utilities).
  - Unified `5px`-radius workspace panels (`350px` Play/Watch/Openings/Puzzles, `376px` max Review), `1084px`–`1092px` hub shells, zero clipped controls, zero broken `<img>` elements.

## Bundled HMR Capture Script (Zero Scratch Script Rewrites)

Store all Chess.com references and scratch captures inside gitignored `previews/chesscom-ref/` and `previews/parity-runs/`.

1. **Desktop reference capture (`browser-box`):**
   - Only start `browser-box` when `previews/chesscom-ref/` lacks the target screen's PNG/spec.
   - Capture `1280×720` PNGs and `getBoundingClientRect()`/`getComputedStyle()` JSON via `playwright` MCP. Pause for `noVNC` if a login/anti-bot check appears.
   - **Always run `browser-box stop` immediately after reference capture** — `pre-command-guard.mjs` and `capture.mjs` block builds, captures, and Playwright suites while `:9222` is open.
2. **Fast OpenChess capture (HMR `--mode=dev` for inner passes, `--mode=prod` for final spot-check):**
   ```sh
   node .agents/skills/chesscom-ui-parity/scripts/capture.mjs \
     --mode=dev --viewport=desktop --routes=home,watch --out=previews/parity-runs/pass-1
   ```
   - Supported Desktop routes: `home,puzzles,watch,bots,review,train,settings`
   - Supported Mobile routes: `home,puzzles,watch,train,more,bots,review,settings`
   - Outputs settled Dark + Light PNGs (with reduced motion and image decode waits) plus `metrics.json` (active heading, bounding boxes, overflow, broken images, mobile `< 16px` inputs and `< 44×44px` primary targets). Throws loudly if a route fails to load.
3. **Bounded iteration cap (`<= 3` passes):** After each capture, pass the **exact** capture PNGs, `metrics.json`, and matching `previews/chesscom-ref/` file paths to `visual-critic` (`invoke_subagent`, `Model: "flash"`). Stop early once zero P0/P1 issues remain.
