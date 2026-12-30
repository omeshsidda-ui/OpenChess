---
name: chesscom-ui-parity
description: Measurement-driven Chess.com visual parity rules and bundled HMR capture/diff scripts for Mobile iOS (<= 680px) and Desktop (1280x720). Do NOT use for non-visual logic, engine work, or releases.
disable-slash-command: true
---

# Chess.com Visual Parity System

Align OpenChess UI/UX with Chess.com's layout, palette, typography, and ergonomics while preserving 100% OpenChess branding (Leo/Pip, OpenChess wordmark/knight), free local **GPL-3.0-only** scope, and zero commercial/social bloat (`Free Trial`, `Ads`, `Shop`, `Forums`, `Clubs`, `News`). Read [apps/web/AGENTS.md](../../../apps/web/AGENTS.md) and [apps/web/DESIGN.md](../../../apps/web/DESIGN.md) before editing.

## Dual Targets

- **Track A — Mobile iOS (`<= 680px`, `390×844` & `375×667`):**
  - Match native **Chess.com iOS** screenshots only (never mobile-web Chess.com).
  - Persistent 5-tab bottom bar: `Home · Puzzles · Train · Watch · More` at a steady footer height on root tabs (`hidesBottomBarWhenPushed` on drill-downs; `Game History` and `Game Review` are pushed routes).
  - Honor the [fixed board contract](../../../docs/design/README.md#fixed-board-contract): **0 px** `.guided-board` movement or resize across moves, coach updates, retry, replay, overlays, flipping, and Back.
  - Enforce `>= 16px` input/select font-size, `>= 44×44px` tap targets, safe-area spacing, and `0` horizontal overflow.
- **Track B — Desktop Web (`> 680px`, `1280×720` Dark & Light + `1024×720`):**
  - `170px` left sidebar (OpenChess logo = Home, `24px` 3D icons on 4 groups, `20px` 3D flyout icons, quiet monochrome `20px` bottom utilities).
  - Unified `5px`-radius workspace panels (`350px` Play/Watch/Openings/Puzzles, `376px` max Review), `1084px`–`1092px` hub shells, zero clipped controls, zero broken `<img>` elements.

## Bundled Capture & Diff Scripts (Zero Scratch Script Rewrites)

Store all Chess.com references and scratch captures inside gitignored `previews/chesscom-ref/` and `previews/parity-runs/`.

1. **Desktop reference capture (`browser-box`):**
   - Only start `browser-box` when `previews/chesscom-ref/` lacks the target screen's PNG/spec.
   - Capture `1280×720` PNGs and `getBoundingClientRect()`/`getComputedStyle()` JSON via `playwright` MCP. Pause for `noVNC` if a login/anti-bot check appears.
   - **Always run `browser-box stop` immediately after reference capture** — `pre-command-guard.mjs` blocks builds and Playwright suites while `:9222` is open.
2. **Fast OpenChess capture (HMR `--mode=dev` for inner passes, `--mode=prod` for final pass):**
   ```sh
   node .agents/skills/chesscom-ui-parity/scripts/capture.mjs \
     --mode=dev --viewport=desktop --routes=home,watch --out=previews/parity-runs/pass-1
   ```
   Outputs Dark + Light PNGs and `metrics.json` (bounding boxes, overflow, broken images, computed styles).
3. **Numeric + pixel diff report:**
   ```sh
   python3 .agents/skills/chesscom-ui-parity/scripts/diff.py \
     --ref previews/chesscom-ref/<ref>.png \
     --actual previews/parity-runs/pass-1/<actual>.png \
     --out previews/parity-runs/pass-1/diff.png
   ```
4. **Budgeted iteration cap:** Run via `scripts/agent/workflows/visual_parity_loop.py` (`<= 3` passes, isolated `visual-critic` on `flash`). Stop early once `p0 == []` and `p1 == []`.
