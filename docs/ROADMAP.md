# OpenChess roadmap

The maintainer chooses scope. These milestones guide recommendations and do not authorize implementation or publication.

- **v1.0.0** launched with connected Home, online play, Profile & Stats, Pass & Play, bots, puzzles, and local Game Review. See [archived progress](archive/PROGRESS-v1.md).
- **Developer Experience v2 / 2.1** shipped private checkpoint handoffs, completion criteria, bounded repairs, and Context7 lookup. See [workflow decisions](decisions/developer-experience.md).
- **v1.1.0 – v1.1.2** shipped local match resume, finished-game handoffs, multi-premove queue, Back/Explore continuity, Desktop/Mobile feature parity, and unified Dark/Light design tokens. See [archived progress](archive/PROGRESS-v1.md#v11-history).
- **v1.2.0** shipped UI/UX unification and declutter across Mobile and Desktop: single-owner Mobile 5-tab layout with steady footer height, flattened `More` (`Accounts & Sync`, `Board & Gameplay`, `Review & Coach`, `About OpenChess`), deduplicated `UnifiedGameList`, decluttered `DesktopHome`, and live `[Online | Bots | Pass & Play]` Desktop Play mode switcher.
- **v1.2.1** shipped Mobile Game Review Summary and focused 8-row Review Settings bottom-sheet parity.
- **v1.3.0** shipped Mobile live gameplay UX parity across **Online Play**, **Play vs. Bots**, and **Pass & Play** (wordmark headers, captured pieces + `+N` badges, figurine move strips, live move browser, Options popovers, and modal-free king end badges).
- **v1.4.0** shipped native iOS-style mobile navigation, push/pop transitions, persistent 5-tab bar with scroll memory, interruptible Puzzle Path arrival glide, animated native `<dialog>` sheets, and 120 Hz WebKit smoothness polish.
- **v1.4.1** shipped stability, crash-recovery (`ErrorBoundary`, stale-chunk reload, Lichess online race/deadlock fixes, retryable lazy openings/puzzles, Stockfish `multipv 1` fallback), UI/a11y/120 Hz perf fixes, and hardened browser-test guards (`page-errors.cjs`).
- **v1.4.2** shipped the Phases 1–4 engineering, CI, and `@playwright/test` foundation (pnpm `catalog:`, strict per-package TypeScript boundaries, 6-job parallel CI with WebKit and blame-safe Prettier, 5-tier one-way module DAG + 7-layer CSS cascade + CSS Modules convention, React 19 strict hooks with 0 disabled rules + monolith decomposition + scoped `ReviewWorkspaceContext`, parallel `@playwright/test` with failure traces, and OSS docs/hygiene) alongside stability fixes for Puzzles CSS scoping, mid-Retry keyboard guards, and WebKit mobile pane transitions.
- **v1.4.3** fixed the iOS standalone PWA bottom navigation bar gap (`viewport-fit=cover` + `black-translucent`) by running standalone/fullscreen mobile shells in document flow at `100vh` with `.oc-mobile-tabbar` anchored to `.oc-mobile-shell`.
- **v1.5.0** redesigned Mobile Home (`<= 680px`) for Chess.com iOS visual & UX parity, added the dedicated full-screen `Play` page (`MobilePlayHub` → `Choose Time` sheet), introduced the reusable 3D SVG icon pack (`apps/web/src/shared/icons/`), and expanded Lichess OAuth to `board:play follow:read` with `accuracy=true` imports and Friends/Ratings carousels.
- **v1.5.1** shipped the 4-phase post-release stabilization: single-owner mobile `Play` flow (retiring duplicate mobile seek setup, fixing `View in Games → Back`, direct `Daily Puzzle` launch), axis-locked & `<dialog>`-aware `usePreventTopPull`, `.is-fixed-pane` lock on Home, `>= 44×44px` tap targets & landscape safe areas, streamed Lichess following + live `/api/users/status` friend presence + unified `Friends` sheet + pre-filled `Challenge`, 6-pool `Profile & Stats` (`Bullet`/`Daily`), per-side accuracy merge, and Light-mode icon polish.
- **Next proposals:**
  - **Connected learning:** interactive Stockfish 19 Lite **Endgames** trainer, personal mistake drills, and linked opening/position practice.
  - **Mobile native gestures & offline shell (PR 2):** left-edge swipe-back (excluding board drags), drag-to-dismiss sheet detents, pull-to-refresh on synced feeds, and production-only offline app-shell Service Worker.
  - **Desktop live gameplay parity:** Desktop live move browsing, captured pieces, and king badges.
  - **Personalized local training plans.**

Use patch releases for compatible fixes. Agree on migrations before incompatible changes to saves or links.
