# Web app invariants

Follow [AGENTS.md](../../AGENTS.md). For file locations and per-feature contracts, read [web-map.md](../../docs/architecture/web-map.md) on demand. For tokens and approved screens, see [DESIGN.md](DESIGN.md) and [docs/design/README.md](../../docs/design/README.md). Check [RESEARCH.md](../../docs/game-review/RESEARCH.md#what-to-use) before adding dependencies, datasets, or external APIs.

## Hard layout & parity invariants

- **Mobile (`<= 680px`):**
  - **0 px fixed board contract:** Compare the entire `.guided-board` bounding box before and after moves, coach updates, replay, retry, reveal, sheets, flipping, and Back. Reserve the board track even when strips disappear. Keep full width at `375×667` and `390×844`.
  - **Persistent 5-tab bar:** `Home · Puzzles · Train · Watch · More` at a steady footer height on root tabs (`hidesBottomBarWhenPushed` on drill-downs; `Game History` and `Game Review` are pushed routes).
  - **Touch & input hygiene:** `>= 16px` font-size on all `<input>`, `<select>`, and `<textarea>` controls (prevents iOS Safari zoom), `>= 44×44px` touch targets, `0` horizontal overflow, safe-area inset respect.
- **Desktop (`> 680px`, `1280×720` anchor):**
  - `170px` left sidebar with `24px` 3D icons (`shared/icons/`), `20px` 3D flyout icons, quiet monochrome `20px` bottom utilities, and OpenChess logo returning Home.
  - Unified `5px`-radius workspace panels (`350px` Play/Watch/Openings/Puzzles, `376px` max Review), `1084px`–`1092px` hub shells, `10px` `#262421` Settings modal, `0` clipped controls at `1280×720` and `1024×720`.
- **Both layouts:** Preserve Dark & Light themes, `0` broken `<img>` elements, reduced-motion / `data-motion="off"`, keyboard/focus accessibility, and zero Chess.com trademarks or commercial bloat.

## Module boundaries & CSS cascade (mechanically enforced)

- **5-tier one-way dependency DAG** (`boundaries.test.ts` + `.oxlintrc.json`):
  `packages/*` ← `shared/*` ← isolated peer features (`bots`, `openings`, `pass-and-play`, `play-online`, `puzzles`, `review`, `watch`, future features) ← `features/home/*` (TS-only from peers, zero cross-feature CSS) ← `app/*`.
  Adding a new `features/<name>/` directory requires a matching `no-restricted-imports` override in `.oxlintrc.json`. Promote shared code/styles to `apps/web/src/shared/`.
- **7-layer CSS cascade** (`cssLayers.test.ts`, declared on line 1 of `shared/styles/design-tokens.css`):
  `@layer tokens, base, layout, shared, feature, shell, overrides;`
  Every stylesheet under `apps/web/src/` must place 100% of rules inside its directory's approved `@layer` (`features/**` → `feature`/`tokens`; `app/**` → `shell`; `shared/components/**` & `shared/coach/**` → `shared`; `shared/styles/**` → `tokens`/`base`/`layout`/`shared`/`overrides`).
- **CSS Modules for new UI:** Author new components/features as `*.module.css` wrapped in their approved `@layer` (typed via `css-modules.d.ts`). Do not rename existing Playwright-tested semantic classes in legacy CSS.

## Shared runtime contracts

- **Anti-cheat lock (`shared/lib/onlineGameLock.ts`):** When `onlineGameActive` is true, lock out all Stockfish eval, hint, arrow, retry, and eval-rail UI across every mode.
- **Lazy assets & bundles (`scripts/check-bundles.mjs`):** Keep `puzzles.json`, `public/openings/positions.json`, Stockfish WASM, and Coach Voice models off Home's initial bundle (zero `.onnx` in `dist/`).
- **Storage, sharing & resilience:** Wrap lazy `<Suspense>` routes in zero-wrapper `ErrorBoundary`; generate IDs via `shared/lib/randomId.ts`; guard `localStorage` via `shared/lib/safeStorage.ts`; use Dexie migrations in `shared/data/db.ts`; preserve versioned payloads in `shared/data/share.ts`.
- **Board renderer:** Keep `react-chessboard` (`React.memo` on `ReviewBoard`, roving `tabIndex`, full piece names in `aria-label`s). Temporary review/explore lines must never overwrite saved mainline plies.

## Verification

- Inner loop: `node scripts/agent/verify.mjs --fast` + targeted `--mobile` or `--desktop` spec.
- Pre-push gate: `node scripts/agent/verify.mjs --browser` (Desktop Chromium, Mobile Chromium `0 px` fixed-board, Mobile WebKit, `ui-hygiene.cjs`, bundle check).
- Keep this file `<= 16 KB` (enforced by `scripts/agent/harness.test.mjs`). Add component details to [web-map.md](../../docs/architecture/web-map.md), not here.
