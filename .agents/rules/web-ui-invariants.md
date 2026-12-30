---
trigger: glob
globs: "apps/web/src/**/*.{ts,tsx,css}"
description: "Hard UI, CSS cascade, mobile touch, and module-boundary invariants for apps/web/src."
---

# Web UI & CSS Invariants

- Wrap 100% of CSS rules in the directory's approved `@layer` (`features/` → `feature`/`tokens`; `app/` → `shell`; `shared/components/` & `shared/coach/` → `shared`; `shared/styles/` → `tokens`/`base`/`layout`/`shared`/`overrides`). Author new UI styles as `*.module.css`.
- Respect the 5-tier DAG (`packages` ← `shared` ← peer `features/*` ← `features/home` ← `app`). Never import across peer features.
- Mobile (`<= 680px`): preserve `0 px` `.guided-board` movement/resize, `>= 16px` font-size on `<input>`/`<select>`/`<textarea>`, `>= 44×44px` tap targets, and `0` horizontal overflow.
- Desktop (`> 680px`): verify `1280×720` Dark & Light plus `1024×720` with `0` clipped controls and `0` broken `<img>` elements.
- Never leak Chess.com trademarks or commercial bloat (`Free Trial`, `Diamond`, `Platinum`, `Ads`, `Shop`, `Forums`, `Clubs`, `News`).
- Keep `onlineGameLock` enforced on all Stockfish eval/hint/arrow features and never bundle `.onnx`, `puzzles.json`, or `positions.json` into the Home entry chunk.
