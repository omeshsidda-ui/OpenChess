# Changelog

All notable changes to OpenChess are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.7.11] - 2027-01-01

### Fixed

- **Mobile haptics:** Keep board vibration on when move animation is off. Control Haptic feedback separately in Board & Gameplay.

## [1.7.10] - 2027-01-01

### Added

- **Mobile Stats:** Open rating history, game results by color, and career highlights from your mobile profile. See puzzle activity separately from game outcomes.

## [1.7.9] - 2027-01-01

### Added

- **Dedicated Mobile Profile Screen (`MobileProfile.tsx`, `MobileProfile.module.css`, `profileMilestones.ts`, `MobileRouteRenderer.tsx`, `mobilePrefetch.ts`, `navigationTypes.ts`):** Split **Profile** from **Stats** on Mobile (`<= 680px`) with a full-screen `profile` route (tab bar hidden, left-edge swipe back to `games`, `X` close, gear → `accounts`), original repeating SVG chess-silhouette banner with smooth Dark/Light fade, overlapping `PlayerAvatar` with green online dot, real-data meta row (`Joined` · `Friends` · `Reviewed`), `Add Friends` + `Share` (copies `https://lichess.org/@/<username>`), 3 tinted highlight tiles (`Streak`, `Puzzles`, `Skills → Review`), deterministic local **Milestones** rail derived strictly from real `TrainingProgress` data (zero invented dates), and a clean signed-out `Your profile` layout with `Connect Lichess`.
- **Backwards-Compatible Lichess Account Metadata (`lichessAuth.ts`, `lichessAuth.test.ts`):** Added optional `createdAt`, `country` (ISO-2 sanitized from `profile.flag` / `profile.country`), `firstName`, and `lastName` fields on `LichessAccountProfile`, normalizing both raw `/api/account` responses and flat cached `localStorage` profiles cleanly.

### Changed

- **Home Component Reuse & Live Friend Sync (`MobileHomeHeader.tsx`, `MobileGames.tsx`, `MobileHomeFriends.tsx`, `MobileHomeFriends.module.css`, `useLocalFriends.ts`):** Routed Mobile Home's top-left avatar and signed-out **`Profile`** button to `profile`, renamed the `More` tab row to **`Stats`** (still routed to `stats`), reused `MobileHomeRatings` and `UnifiedGameList` (`compactHome`, omitting `FeedFilterBar`) directly, added `showActionCards?: boolean` with an honest empty state and `useId()` DOM IDs to `MobileHomeFriends`, and added a module-level subscriber to `useLocalFriends` so Home and Profile stay synced immediately while both are mounted (`MobileProfile` lazy chunk `4.56 kB gzip`, `initialTotalGzipKb: 253.4 / 280`, Desktop & `ProfileStats.tsx` untouched).

## [1.7.8] - 2026-12-31

### Added

- **Native Bottom-Sheet Swipe-to-Dismiss (`useDialogMotion.ts`, `mobile-sheet.css`, `app-settings.css`, `sheet-motion.css`):** Added 120 Hz vertical pointer-drag dismissal on `.mobile-sheet`, `.oc-settings-sheet`, and `.mobile-online-time-sheet` (grabber pill with expanded `>= 44px` hit target + non-interactive header zones), upward rubber-band damping, distance/velocity dismiss thresholds, spring snap-back, light haptic on dismiss, and reduced-motion fallbacks.
- **Interactive Left-Edge Swipe-Back & Safe Fallback (`MobileNavShell.tsx`, `useMobileFlow.ts`, `mobile-nav.css`, `App.tsx`):** Added left-edge (`<= 28 px`) interactive pane drag and scrim dimming gated strictly to non-board pushed screens (`canEdgeSwipeBack`) so chessboards, open dialogs, and horizontal scrollers are never interrupted, plus a `400 ms` fallback in `useMobileFlow.back()` when `popstate` does not fire.
- **Curated Local Odds / Handicap Presets (`oddsPresets.ts`, `botGameModel.ts`, `useBotGame.ts`, `PlayBotsSetup.tsx`, `MobilePlay.tsx`, `DesktopPlayBots.tsx`, `PassAndPlaySetup.tsx`):** Added `Standard`, `Pawn` (f-pawn), `Knight`, `Bishop`, `Rook`, and `Queen` presets with symmetric giver toggles (`Bot` / `You` in Play Bots; `White` / `Black` in Pass & Play alongside `Custom FEN`), stripped Rook-odds castling rights for `chess.js` validity, and propagated `startFen` through bot search, hints, captured-pieces diffing, match recovery, PGN `[SetUp "1"]` / `[FEN]` export, and 1-tap Game Review.
- **Watch Live Move Sounds & Pulsing `LIVE` Dot (`useLiveWatchGame.ts`, `MobileWatchBoard.tsx`, `DesktopWatchWorkspace.tsx`, `WatchShared.module.css`, `MobileWatchBoard.module.css`):** Added a GPU-composited `2s` pulse ring on `.liveDot::after` (disabled under reduced motion / `data-motion="off"`), including the Mobile Watch Board `LIVE` badge, and wired optional live move sounds via the lazy-loaded `boardSounds` engine (`shouldPlayLiveWatchMoveSound`, defaults OFF, `0` initial fetches, 1-tap `BoardSoundsButton` toggle).

### Changed

- **Unified Tactile 3D CTA Tokens (`design-tokens.css` & CTA stylesheets):** Centralized `--cta-primary-*`, `--cta-secondary-*`, `--cta-press-y`, and `--cta-press-y-soft` tokens for Dark & Light themes (flattened under reduced motion) and adopted them across Home, Play, Game Over, Summary, Pass & Play, and Watch CTAs while tightening Home Play dock bottom clearance (`entryGzipKb: 126.9 / 150`, `initialTotalGzipKb: 253 / 280`).

### Fixed

- **Play Bots Sticky Footer Cascade (`mobile-nav.css`):** Changed `.play-bots-sticky-footer` from `margin: 0 -16px ...` to `margin: auto -16px ...` so `Choose` remains docked at the bottom even while lazy chunks hydrate.

## [1.7.7] - 2026-12-31

### Added

- **Puzzle Path Arrival Motion Choreography (`PuzzlePath.tsx`, `PuzzlePathMobile.module.css`, `pathMotion.ts`, `puzzleSessionModel.ts`, `usePuzzles.ts`):** Added GPU-composited (`transform`/`opacity`) return-to-path choreography when returning after solving puzzles: `420 ms` radial node-clear burst + shockwave ring, `520 ms` parabolic knight hop along `ISO_STEP_X=52, ISO_STEP_Y=44` with launch stretch, landing squash, dust ring, `hop-land` audio, and `move` haptic, plus an eased XP bar fill & rolling points counter (`coin-hit` audio) with `+N` delta pill and full reduced-motion fallbacks.
- **Intro → Idle-Loop Milestone Celebration Modals (`PuzzleCelebrationModal.tsx`, `PuzzleCelebrationModal.module.css`, `sheet-motion.css`):** Added accessible native `<dialog>` celebrations for Level-Up, Tier Promotion, and Prestige milestones with a `0–650 ms` spring burst intro transitioning seamlessly into a low-power `2.4 s` infinite float/shimmer idle loop (`level-up` audio variants + `celebrate` haptic) and static reduced-motion fallbacks.
- **8-Tier Puzzle Roadmap Sheet (`PuzzleTierRoadmapSheet.tsx`, `PuzzleTierRoadmapSheet.module.css`):** Added an accessible bottom sheet (centered dialog on Desktop) triggered from the Puzzle Path tier badges showing all 8 `PUZZLE_TIERS` (`Wood` → `Legend`), Elo bands, tier progress bars, and the endless Prestige cycle.
- **Interactive Scenery Tap Reactions (`PuzzlePathScenery.tsx`, `CabinAndBench.tsx`, `PondTreeAndClouds.tsx`):** Added tappable, keyboard-accessible `>= 64×64px` hotspots (`z-index: 2` under stones, `touch-action: pan-y`, `700 ms` per-prop cooldown) with unique animations, `scenery-tap` audio variants, and `light` haptics for the cottage (chimney smoke + bird hop), park bench (bounce + oak leaves), lily pond (concentric ripples + frog hop), and apple tree (canopy shake + falling apple).

### Changed

- **Evolving 5-Tier `StreakFlameIcon` & Shared Live `PuzzleTierBadge` (`apps/web/src/shared/icons/socialIcons.tsx`, `shared/styles/icon-motion.css`, `MobileHomeHero.tsx`, `MobileHomeHeader.tsx`, `DesktopHome.tsx`, `PuzzleSolverChrome.tsx`, `PuzzlesPanel.tsx`, `TilesAndBadges.tsx`):** Upgraded `StreakFlameIcon` across 5 streak tiers (`0` dormant silver, `1–2` ember, `3–6` blaze orange, `7–13` radiant gold with sparks, `14+` blue-white master flame) with subtle GPU flicker across Home, Puzzle Path, and active Puzzle Streak runs, and replaced hardcoded Home Hero wood badges with live 8-tier `PuzzleTierBadge` palettes while keeping `puzzles.json` lazy-loaded off Home (`entryGzipKb: 125 / 150`, `initialTotalGzipKb: 251 / 280`).

## [1.7.6] - 2026-12-31

### Added

- **Unified Mobile Game Over Modal & Local Summary (`apps/web/src/shared/components/MobileGameOverModal.tsx`, `MobileGameOverModal.module.css`, `gameOverSummary.ts`):** Added a shared, native `<dialog>` Game Over modal (`@layer shared`, Dark & Light parity, `0 px` `.guided-board` shift) with 3D player/bot avatars, `#81b64c` winner frame & golden crown, instant local match stats (Moves, lazily-resolved CC0 Opening or Time fallback, Material balance — zero fake accuracy), an outcome-aware Coach Leo teaser, full-width green 3D **Game Review** primary CTA, mode-appropriate secondary actions, and unit tests in `MobileGameOverModal.test.tsx`.
- **Dismiss-to-Inspect, Persistent Back State & Reopen Triggers (`sheet-motion.css`, `BotOptionsPopover.tsx`, `PassOptionsPopover.tsx`, `OnlineOptionsPopover.tsx`):** Added a GPU-composited `260 ms` spring entrance with `prefers-reduced-motion: reduce` / `[data-motion="off"]` fallbacks, persistent dismissed-state tracking (`useGameOverModalState`) so returning via **Back** from Game Review lands cleanly on the finished board, and a top-right Trophy button (`Show game result`) plus `Options → Show Result` menu item.

### Changed

- **Wired All 3 Mobile Live Modes (`MobilePlay.tsx`, `MobilePassAndPlay.tsx`, `MobilePlayOnline.tsx`, `usePassAndPlay.ts`, `lichess-online.css`):** Enabled `MobileGameOverModal` across Play Bots, Pass & Play, and Play Online (removing `-156` lines of bespoke online modal CSS while keeping `onlineGameLock` clearing, `New Game`, `Lichess ↗`, and `View in Games`), upgraded Pass & Play decisive finish audio/haptics (`game-win` + `celebrate`), and expanded Mobile Playwright coverage (`entryGzipKb: 123.7 / 150`, `initialTotalGzipKb: 249.8 / 280`).

### Fixed

- **Stale Lichess Reconnect Overlay After Game Over (`MobilePlayOnline.tsx`):** Suppressed the `"Reconnecting to Lichess…"` banner and status suffix once `game.status !== 'playing'` so it no longer overlaps the finished board or winner king badge.

## [1.7.5] - 2026-12-30

### Added

- **Procedural Web Audio Micro-Sound Engine (`apps/web/src/shared/board/soundSynth.ts`):** Added 14 original zero-asset Web Audio cues covering live gameplay (`premove`, `illegal`, `game-win`, `game-lose`, `draw-offer`, `low-time`), puzzles & progression (`puzzle-correct`, `puzzle-wrong`, `coin-hit`, `hop-land`, `level-up`, `skill-unlock`, `scenery-tap`), and subtle UI confirmation (`ui-click`), with unit coverage in `soundSynth.test.ts` and `0` extra network bytes.
- **Semantic Haptic Feedback System (`apps/web/src/shared/lib/nativeMotion.ts`, `AppSettings.tsx`):** Added 7 semantic `HapticKind` vibration patterns (`light`, `move`, `medium`, `warning`, `success`, `error`, `celebrate`), `hapticForMove()`, and a persisted **Haptic feedback** switch (`openchess-haptics`, default ON, gated by reduced motion) in `Board & Gameplay` settings.
- **Low-Time Guard & Board Interaction Hooks (`playGameShared.ts`, `playBoardShared.tsx`):** Added pure `createLowTimeGuard(10_000, 10_500)` with increment re-arming and optional `onPremoveQueued` / `onIllegalDrop` callbacks on `usePlayBoardInteraction`.

### Changed

- **Polyphonic Board Sounds & App-Wide Cue Wiring (`boardSounds.ts`, `features/{bots,play-online,pass-and-play,puzzles,review,home}/`):** Upgraded `boardSounds.ts` to a 4-voice polyphonic pool with 35 ms same-cue dedupe and pitch-shifted `move-opponent` (`0.88×`) while preserving the lazy 7-MP3 load contract (`Board sounds` defaults OFF). Wired distinct audio + haptic feedback across Play Bots, Play Online (including draw offers and low-time warnings), Pass & Play, Puzzles, Game Review retry/skills, and Home primary CTAs (`entryGzipKb: 123.7 / 150`, `initialTotalGzipKb: 249.7 / 280`).

## [1.7.4] - 2026-12-30

### Added

- **New Original 3D UI Icons (`apps/web/src/shared/icons/`):** Added `OpeningsBookIcon`, `TrainDumbbellIcon` (aliased to `TrainWhistleCoachIcon`), `PuzzleStormIcon`, `PuzzleRatedTargetIcon`, `HandshakeFriendIcon`, and `PlayingNowIcon` — 100% original GPL-3.0-only artwork with unified top-left 3D lighting, icon-scoped `<defs>` IDs, and Dark/Light surface contrast.

### Changed

- **Unified 3D Icon System Across Mobile & Desktop (`navIcons.tsx`, `timeControlIcons.tsx`, `featureIcons.tsx`, `socialIcons.tsx`, `watchIcons.tsx`, `PlayerAvatar.tsx`, `BrandIcons.tsx`):** Upgraded every reusable navigation, flyout, time-control, rating, feature-card, social, watch, and brand icon for crisp legibility at both `20–24px` and `48–72px`, unified Home's `WoodTierPuzzleBadge` and Puzzle Path's `TierBadge` onto one shared isometric 3D wooden puzzle-piece emblem, and replaced monochrome placeholders across Desktop/Mobile Home, Mobile Review & More hubs, full Mobile Game History, Play Online, Pass & Play, Puzzles, Watch, and Coming Soon cards.
- **Redesigned Bot Portraits, Coach Avatars & Review Hero Scene (`apps/web/src/shared/icons/bots/`, `apps/web/src/shared/coach/`, `apps/web/src/shared/assets/`):** Redesigned all 9 bot portraits (`sunny`, `milo`, `clara`, `soren`, `viktor`, `nadia`, `elena`, `kael`, `atlas`), **Pip**, and **Coach Leo** into expressive cel-shaded 3D character busts with distinct silhouettes and eye catchlights, and polished `review-scene.svg` while keeping initial gzip bundles under budget (`120.3 KB` entry / `246.4 KB` total) and `0 px` fixed-board stability intact.

## [1.7.3] - 2026-12-30

### Changed

- **Unified 3D Shaded Player Avatars Across Mobile & Desktop (`apps/web/src/shared/icons/PlayerAvatar.tsx`):** Replaced all flat 2D pawn player avatars (`<Piece type="p" />`) with the canonical 3D shaded pawn avatar (`PlayerAvatar`, keeping `NeutralPawnAvatar` as an alias) across Play Online (`MobilePlayOnline`, `PlayOnlinePanel`, `LichessAccountUI`), Pass & Play (`passAndPlayUI`), Game Review board & Summary comparison cards (`ReviewWorkspace`, `SummaryComparison`), Play Bots human side (`MobilePlay`, `DesktopPlayBots`), Desktop Puzzles (`PuzzlesPanel`), Desktop Openings (`DesktopOpeningsView`), and Profile & Stats (`ProfileStats`). Preserved the `0 px` fixed-board contract and clean single-border framing in Dark & Light themes.
- **Universal Shared Icons & Avatars Source of Truth (`apps/web/src/shared/icons/`):** Centralized `PlayerAvatar.tsx`, `BrandIcons.tsx` (moved from `shared/components/`), `bots/BotAvatar.tsx` + 9 bot SVGs (moved from `features/bots/avatars/`, eliminating `UnifiedGameList`'s cross-feature import), and all 3D UI icons under `apps/web/src/shared/icons/`, updated `docs/architecture/web-map.md`, and added unit tests plus a regression guard in `icons.test.tsx`.

## [1.7.2] - 2026-12-30

### Added

- **Native Antigravity Slash Skills & Custom Subagents (`.agents/skills/`, `.agents/agents/`):** Added 5 one-line slash-command skills (`/mobile`, `/desktop`, `/fix`, `/ship` with `disable-model-invocation: true`, and `/audit`) plus `repo-scout` and `visual-critic` read-only subagents and a bundled Vite HMR visual capture helper (`.agents/skills/chesscom-ui-parity/scripts/capture.mjs`).
- **Deterministic `PreToolUse` Safety Hooks (`.agents/hooks.json`, `.agents/hooks/`):** Added fast Node guards blocking tracked edits on `main` and `> 18 KB` rule writes (`pre-write-guard.mjs`), blocking force-pushes, `git reset --hard`, `previews/` staging, and heavy builds/Playwright while `browser-box` `:9222` is running plus auto-healing `~/.local/bin` in `PATH` (`pre-command-guard.mjs`), and guarding Playwright MCP when `:9222` is closed (`pre-mcp-guard.mjs`).
- **Mechanical Quality Gates & Zero-Turn Automation (`scripts/check-bundles.mjs`, `scripts/agent/`, `tests/browser/ui-hygiene.cjs`):** Added bundle/lazy-load verification in CI (entry + `modulepreload` gzip caps and sentinels for `puzzles.json`, `positions.json`, Stockfish, ONNX, and `phonemizer`), `harness.test.mjs` (rule/skill budgets, zero `waitForTimeout`, zero inline lint disables, `.oxlintrc.json` feature isolation, zero `.pyc`/bloat leaks), Playwright `ui-hygiene.cjs` (`0` overflow, `0` broken images, `>= 16px` mobile inputs, `>= 44×44px` mobile primary tap targets across 5 suites), tiered `verify.mjs`, zero-turn `deployment-status.mjs --wait`, and `smoke-live.mjs`.

### Changed

- **Eliminated 24 KB Rule Truncation & Context Bloat (`AGENTS.md`, `apps/web/AGENTS.md`, `docs/architecture/web-map.md`, `PROGRESS.md`):** Slimmed `apps/web/AGENTS.md` from 52.7 KB to 4.4 KB by moving the component map to on-demand `docs/architecture/web-map.md`, added `glob`-scoped `.agents/rules/browser-tests.md`, compacted `PROGRESS.md` to a rolling 3-release summary, updated stale `v1.5` 5-tab copy in `chesscom-ui-parity` and `docs/design/README.md`, and retired unused `scripts/agent/task.mjs` and stale `.agents/skills/designs/`.
- **Git & Artifact Hygiene (`.gitignore`):** Added `previews/`, `__pycache__/`, and `*.pyc` to `.gitignore` so local Chess.com reference captures and compiled Python bytecode can never be staged.

## [1.7.1] - 2026-12-30

### Added

- **Custom 3D Desktop Navigation Icon Pack (`apps/web/src/shared/icons/navIcons.tsx`):** Added 8 bespoke Tier-2 cel-shaded 3D SVG icons (`LearnGradCapIcon`, `GameReviewMagnifierIcon`, `ExploreBoardCompassIcon`, `ImportPgnTrayIcon`, `GameHistoryArchiveIcon`, `PuzzleThemesGridIcon`, `TrainWhistleCoachIcon`, and `EndgamesKingCrownIcon`) with `useId()`-scoped `<defs>` IDs, Light/Dark edge contrast, exports in `shared/icons/index.ts`, and unit tests in `icons.test.tsx`.

### Changed

- **Desktop Sidebar & Flyout 3D Icons (`navConfig.tsx`, `DesktopShell.tsx`, `review.css`):** Wired `24×24px` 3D icons into all 4 primary Desktop sidebar groups (`Play`, `Puzzles`, `Learn`, `Watch`) and `20×20px` 3D icons into all 18 flyout submenu items while keeping bottom utilities (`Light mode` / `Dark mode`, `Settings`) quiet monochrome `20px` glyphs and leaving `MOBILE_TABS` untouched.
- **Desktop Home Hero & Balanced Play Column (`DesktopHome.tsx`, `DesktopHome.module.css`, `App.tsx`):** Upgraded Desktop Home to exact Chess.com geometry (`1052×408px` outer hero, `248×384px` translucent glass cards, true-square `248×248px` `8×8` boards with cool-slate theme for **`Pip (800)`**, `136px` footers, `40×40px` icons, Puzzles `#fad541` XP progress bar, and `216×48px` `10px`-radius CTAs without chevrons). Always renders the 3 quick-time chips (`10 min`, `10+5`, `15+10`) even when signed out (pre-selecting the chosen pool on `Start Game`), paired with 4 centered `48px` secondary buttons (`Play Online`, `Pass & Play`, `Openings`, `Import Game`).
- **Dark & Light Surface Contrast (`socialIcons.tsx`, `timeControlIcons.tsx`, `DesktopHome.module.css`):** Strengthened Light Mode contrast on `ChallengeHandPawnIcon`, brightened `ClassicalCrownIcon`, removed nested Light Mode boxes around `Ratings` icons, added crisp Light Mode button borders + empty XP track (`#dcd9d1`), and added tactile Dark Mode `2px` bottom bevel lips across hero buttons.

### Fixed

- **Top-Bar Active Streak Flame (`DesktopHome.tsx`):** Passed `active={progress.streak > 0}` to `StreakFlameIcon` and styled the flush-right `17px / 800` `"N Day Streak"` badge.
- **`Recent Games` Header Alignment & Single-Line `★ Review` Pill (`review.css`, `library-shared.css`):** Removed the stale 5-column override on `.desktop-table-head`, locked headers and rows to the identical 6-column grid (`Accuracy` and `Date` right-aligned, `Result` centered), and made `★ Review` strictly single-line (`82×32px`).
- **Right Rail `Training progress` & Narrow Desktop Layout (`DesktopHome.module.css`):** Stacked `Training progress` into clean vertical rows inside the `300px` right rail (eliminating the awkward `Wood · Level / 1` wrap) and spanned the trailing card full-width under `<= 1060px` (`1024×720`) with zero horizontal overflow.

## [1.7.0] - 2026-12-30

### Added

- **Desktop Home Redesign (`apps/web/src/features/home/DesktopHome.module.css`, `DesktopHome.tsx`):** Centered `1084px` layout matching Chess.com Desktop structure with a `248px` quick-links column (valid Lichess Board API quick-seek chips `10 min` / `10+5` / `15+10` when signed in + balanced icon-led `Play Bots`, `Pass & Play`, and `Import Game` buttons), Tier-2 3D icon hero cards (`WoodTierPuzzleBadge`, `DailyPuzzleCalendarIcon`, `OpeningsBoardIcon`), zebra `Recent Games` table rows with 3D speed icons, compact 6-pool `Ratings` card, and live `Friends` presence with 1-click `Challenge`.
- **Desktop Live Gameplay HUD (`apps/web/src/shared/board/playBoardShared.tsx`, `apps/web/src/shared/styles/play-workspace.css`):** Added reusable `DesktopLiveMovePanel` (clickable 2-column zebra figurine SAN move rows, shrink-wrapped selected-ply highlight, `Live` jump-back pill, 4-button transport bar, and keyboard arrow stepping) alongside `BotClock` White/Black side pills (`#FFFFFF`/`#262421` vs `#262421`/`#FFFFFF`) and optional `ariaLabel`. Wired `CapturedPiecesRow`, `DesktopLiveMovePanel`, and `EndGameKingBadges` into Desktop **Play Online**, **Play Bots**, and **Pass & Play**, plus Pip/bot comic speech bubbles in live Play Bots.
- **Desktop Watch Hub Resilient Media & Inline Errors (`DesktopWatchHub.tsx`, `DesktopWatchWorkspace.tsx`, `DesktopWatch.module.css`):** Added layered `onLoad`-gated `EventBannerMedia` (diagonal chess-gradient + `EventsTrophyIcon` fallback) and `StreamerAvatar` monogram fallbacks eliminating broken/CORP-blocked `<img>` states, plus compact inline partial provider notices inside respective cards so working Lichess streamers remain visible when Chess.com fails. Added figurine SAN, keyboard stepping, channel pill-strip right-edge fade mask, and sticky footer divider to Live Watch.
- **Enriched Signed-Out `Profile & Stats`, Empty `Game History` & Puzzles Solver Cards:** Added a 6-pool rating preview grid and `Play Bots` / `Import Game` / `Connect Lichess` actions to signed-out `ProfileStats.tsx`, an illustrated `No games yet` empty state with 1-tap `Play Bots` / `Import Game` / `Review Sample` CTAs in `DesktopHistory`, and a compact **Tactical Checklist & Tier Progress** card on Desktop Puzzles Solver.

### Changed

- **Desktop Navigation, Flyouts & 3D Buttons (`DesktopShell.tsx`, `review.css`, `design-tokens.css`):** Added Watch sky-blue icon tint (`#38bdf8` dark / `#0284c7` light), preserved semantic icon colors when active, scoped `Play` active state off `Game History` and `Profile & Stats`, removed the gray active rectangle behind the OpenChess brand logo on Home, added subtle Light Mode sidebar divider, polished `8px` flyout submenus, upgraded `.desktop-primary` (`48px` / `56px` `.is-xl` at `22px`) and `.desktop-secondary` (`40px` / `5px` radius) 3D depth, and centralized `--cc-*` tokens.
- **Desktop Play Setup Parity:** Signed-out Desktop Play Online header now reads `"Play Online"` (retaining the `Connect Lichess` button), primary setup CTAs scale to `56px`, and Desktop Pass & Play setup enables icon-led selects, White/Black king avatar input cards, `48×24px` `#81B64C` `Allow hints` toggle, and a balanced `2×3` live action bar.
- **Desktop Game Review, Openings & Puzzles Parity:** Removed raw `idle · 0%` debug output from `ReviewWorkspace.tsx` (preserving `Complete · 100%`), unified right-panel geometry (`5px` radius, `376px` max width, borderless dark surface), added figurine SAN + Light Mode active-move contrast fix in Guided Review, matched paired `48px` `10px`-radius buttons, sorted `OpeningsExplorer.tsx` continuations main-lines-first (`e4`, `d4`, `Nf3`, `c4`...) with figurine SAN, eliminated the `+16px` vertical overflow on Desktop Puzzles Solver (`scrollHeight: 720`), and unified solver controls (`Hint · Retry · Solution · Flip` + `48px` `Next Puzzle ›`).
- **Unified Desktop Shell & Settings Modal:** Aligned Home, Game History, and Profile & Stats to `1092px` width and `20px / 800` headings; styled Desktop `Settings` modal (`#262421` dark, `10px` radius, centered board preview, exact `48×24px` `#81B64C` pill switches with `20×20px` `#f1f1f1` thumbs). Preserved all Mobile `<= 680px` layouts, `0 px` fixed-board geometry, 5-tier DAG, and 7-layer `@layer` CSS cascade.

## [1.6.0] - 2026-12-29

### Added

- **Live Watch Tab & Desktop Watch Hub (`apps/web/src/features/watch/`):** Added a zero-backend, unauthenticated live chess spectating experience across Mobile (`<= 680px`) and Desktop (`> 680px`):
  - **Events (FIDE & OTB/Online Broadcasts):** Live, upcoming, and past tournament discovery with search (`/api/broadcast/top`, `/api/broadcast/{tourId}`, `/api/broadcast/-/-/{roundId}`, `/api/broadcast/search`), multi-round/section selectors, live board lists, and real-time multi-game PGN move streaming (`/api/stream/broadcast/round/{roundId}.pgn`).
  - **Playing Now & Live TV:** Ranked live titled-player feed plus channel pills (`Top Rated`, `Blitz`, `Bullet`, `Rapid`, `Classical`, `UltraBullet`, `Bots`) with real-time NDJSON streaming (`/api/tv/{channel}/feed` auto-rolling featured matches and `/api/stream/game/{gameId}` specific-game streams).
  - **Live Streamers Directory:** Combined live creators merged from Lichess (`/api/streamer/live`) and Chess.com (`/pub/streamers`), deduplicated by canonical Twitch/YouTube handle with strict `https:` URL sanitization and 1-tap native app links.
  - **Broadcast Schedule Timeline:** 3-day local-timezone schedule (`WatchScheduleCard`) built from real Lichess broadcast round start times.
  - **Live Watch Board & 1-Tap Game Review:** Fixed-geometry (`0 px` movement on Mobile) live board with 1 Hz ticking clocks, move scrubbing + `Live` snap-back, board flip, optional local Stockfish eval bar (strictly disabled whenever `onlineGameLock` is active), and 1-tap **Review Game** handoff (using live broadcast PGN or `/game/export/{gameId}` for full move history).
- **Rate-Limit & Battery-Safe Streaming Architecture:** In-memory TTL caching (30–120s) + in-flight request coalescing via `providerFetch` for REST calls, plus a singleton single-stream manager (`watchStreams.ts`) that shares Lichess `429` cooldowns without starving `providerFetch`'s serial queue and aborts streams immediately on tab switch, unmount, or `document.hidden`.
- **Chess.com-Style Watch & Binoculars 3D Icon Assets (`apps/web/src/shared/icons/watchIcons.tsx`):** Added `WatchBinocularsGlyph`, `WatchBinocularsIcon`, `EventsTrophyIcon`, `StreamersBroadcastIcon`, `ScheduleTvIcon`, and `LiveSignalIcon`.
- **`Train` Coming Soon Tab:** Added the `Train` placeholder screen (`ComingSoonCard` `featureId="train"`) as Tab 3 on Mobile and under `Learn` on Desktop.

### Changed

- **Mobile 5-Tab Navigation (`Home · Puzzles · Train · Watch · More`):** Replaced the mobile `Review` and `Games` bottom tabs with `Train` and `Watch` while preserving **Game History** and **Game Review** cleanly as pushed drill-down routes reachable from `Home`, `More`, post-game `Review` CTAs, `Import`, share links, and `Watch → Review Game`.
- **Desktop Sidebar Navigation:** Added the top-level **`Watch`** group (`Watch Hub`, `Events`, `Live TV`, `Streamers`) and **`Train (Soon)`** under `Learn`, with `DesktopWatchWorkspace` fitted cleanly inside `1280×720`.

## [1.5.3] - 2026-12-28

### Added

- **Auto-Adaptive Local Coach Voice (`KittenTTS Nano` + `Kokoro-82M` + OS Voice):** Added 100% local, account-free Coach Voice narration (`apps/web/src/shared/coach/`) behind a pluggable lazy worker (`neuralVoice.worker.ts`) with zero `.onnx` weights bundled in `apps/web/public/` or `OpenChess-source.tar.gz` — auto-adapting across Desktop WebGPU (`onnx-community/Kokoro-82M-v1.0-ONNX` `fp32`), CPU/mobile WASM (`KittenML/kitten-tts-nano-0.8-int8`, ~25 MB Apache-2.0, single-threaded with zero-dependency `.npz`/`.npy` voice loading and SHA-256 verification), and ranked on-device `window.speechSynthesis` (`localService === true`) for zero-wait playback on first tap, iOS Safari, low-RAM, Data Saver, or offline use.
- **Chess.com-Parity Voice Controls & Gapless Audio Runtime:** Added an always-visible fixed-size `24×24px` 1-tap speaker/stop button (`CoachVoiceButton` with animated speaking bars and generating/download cues) and tap-avatar quick coach switcher (`CoachQuickMenu`) in Desktop and Mobile Game Review (`ReviewWorkspace.tsx`, `MobileGuided.tsx`, `MobileSheet.tsx`) while preserving `0 px` fixed-board geometry; added spoken-only SAN/evaluation normalization (`chessSpeech.ts`), verdict-first narration cadence, 220 ms rapid-step debounce, gapless `AudioContext.currentTime` chunk scheduling, iOS/Android utterance GC + priming guards, PCM/latency auto-downgrade (`speechRuntime.ts`), Stockfish `engineBusy` coordination, bounded LRU PCM caching (`audioCache.ts`), and 3-minute idle worker teardown.

### Changed

- **Cerulean Sky-Blue Cloud Horizon & Scroll-Adaptive Bottom Scrim:** Upgraded the Puzzle Path upper horizon (`PondTreeAndClouds.tsx`, `PuzzlePath.tsx`, `puzzles.css`) to a misty cerulean sky checkerboard (`#7baed0 → #94b8d0`) with painterly cream-white/sky-blue billowing clouds and gentle cloud drift, paired with a masked bottom scrim (`data-zone="meadow" | "sky"`) that smoothly cross-fades over `300ms` between woodland green (`#2b3626`) and misty sky blue (`#94aec4` dark / `#aecce2` light) as players scroll into the clouds on both Mobile and Desktop.
- **Golden Streak XP Bar, Multi-Layer 3D Buttons & Translucent Glass Chrome:** Added the bright gold streak flame (`#fad541`) beside the XP total and shifted the enlarged `14px`/`16px` XP progress bar into vibrant streak gold when a daily puzzle streak is active; upgraded `Solve Puzzles` to multi-layer beveled green lighting (`#81b64c → #5d9948`), converted `≡` Browse, the floating `↑`/`↓` return button (`46px`/`48px`), and the Quick Mode Drawer to adaptive translucent glass (with desktop `backdrop-filter: blur` and 120 Hz-safe mobile tint), and refined the top coach vignette.
- **Hero Scenery Micro-Animations:** Fixed the cottage chimney smoke puff classes (`puzzle-smoke-puff`) so smoke rises continuously from the stone flue, and added subtle GPU-composited micro-life (sleepy ginger cat eye blink + floating `z`s, roof-bird perch bob, slow cloud drift, and gentle coach idle breath) guarded by `prefers-reduced-motion`, `:root[data-motion='off']`, and glide/pane-transition pause rules.

## [1.5.2] - 2026-12-28

### Changed

- **Mobile Puzzle Path iOS Visual Parity Redesign (`<= 680px`):** Rebuilt the Mobile Puzzle Path world and chrome (`PondTreeAndClouds.tsx`, `TilesAndBadges.tsx`, `CabinAndBench.tsx`, `PuzzlePathScenery.tsx`, `PuzzlePath.tsx`, `PuzzlePathMobile.module.css`, `puzzles.css`, `MobileNavShell.tsx`, `mobile-nav.css`) around a unified `40.24°` (`52×44`) isometric projection calibrated to Chess.com iOS across Dark and Light modes while leaving Desktop Puzzles, puzzle rules/data, Home chunk isolation, and `0 px` fixed-board geometry untouched (PR #42).
- **1:1 OpenChess Logo Knight & Completed Checkmark Tiles:** Replaced the active Tile 1 avatar (`ActivePathKnightSvg`) with a faithful 1:1 cel-shaded vector rendition of the official OpenChess logo Knight (`openchess-knight.webp`) with proper `.puzzle-stone.current` stacking (`z-index`) above adjacent stepping stones, and upgraded completed stepping stones to lush green-wood slabs with centered bold white checkmarks.
- **Handcrafted Isometric Scenery & High-Angle Storybook Cottage:** Re-illustrated the cottage to Chess.com's steep fairytale gable pitch (`44.2°` left / `59.9°` right) with warm sunlit honey clapboards, tall arched door rising into the gable, stepped cream-framed green-pawn stained glass, snug wooden doorstep, walnut corner posts & plinths, 11 staggered rows of scalloped cocoa shingles, stout ashlar stone chimney, sleepy ginger tabby cat in the side window, left-facing roof bird, and scalloped bush — alongside the scrolled walnut park bench (`40.24°` mini chessboard + matte-white propeller-beanie pawn), cerulean lily-pad pond (lotus blossoms + perched frog), 4-tier apple tree, chess-piece boxwood topiaries, and thick-bark scalloped wooden stepping stones with sharp vector-outlined numerals.
- **120 Hz GPU-Composited World & UI Animations:** Added smooth `transform`/`opacity`-only ambient animations (floating Knight + synchronized shadow breath, spinning bench-pawn propeller blades, pond water shimmer & lily-pad drift, rising chimney smoke, hide-on-scroll coach transitions, spring pop-ins for the bidirectional `↑`/`↓` return button and Quick Mode Drawer, and tactile button presses) — all paused during scroll glides/pane transitions and honoring `prefers-reduced-motion` and `:root[data-motion='off']`.

### Fixed

- **Zero Empty Void Below Tile 1 & Seamless iOS Overscroll:** Clamped `CANVAS_HEIGHT` (`1774px`) so Tile 1 sits directly above the bottom XP bar (`0 px` scrollable empty dead zone at rest across `375×667` and `390×844`) while tier-matched woodland green backdrop paint keeps deliberate iOS rubber-band overscroll drags seamless with zero flat-grey void.
- **Wood-Tier XP Badge & Zero-Seam Bottom Chrome:** Fixed the XP bar's right-side next-level badge to show the current tier's next level (`Wood 2` at Lv 1), refined the `12 px` XP pill bar, and fused the `#2b3626` / `#e8f0e4` bottom CTA dock seamlessly into the steady 5-tab bar strictly when `data-puzzle-view="path"`.

## [1.5.1] - 2026-12-28

### Fixed

- **Single-Owner Mobile `Play` Flow & Back-Stack Hardening:** Retired the duplicate legacy signed-in `Play Online` seek screen (`MobilePlayOnlineSetup` `subView: 'seek'`), routed mobile Lichess OAuth callbacks and active-game fallbacks directly to `MobilePlayHub` (`Play`), enabled the Lichess event stream and incoming challenge / resume banners on `Play`, fixed `Online Game Over → View in Games → < Back` so it never returns to an idle `"Preparing match…"` screen, wired the `Daily Puzzle` Home card straight to the Daily Puzzle solver, and popped cleanly from `Coming Soon → Game Review`.
- **iOS Touch/Scroll, Tap Targets & Safe-Area Polish:** Updated `usePreventTopPull` to ignore nested `<dialog>` sheets and axis-lock horizontal carousel swipes, applied `.is-fixed-pane` (`overflow: hidden`) to the Mobile Home root tab pane, raised all Signed-In Home controls (`@username`, friend `Challenge`, `View All Games`) to `>= 44×44px`, restored `12px` horizontal header padding, and added notched landscape safe-area & short-landscape (`max-height: 450px`) adjustments.
- **Lichess Friends, Ratings & History Parity:** Streamed `GET /api/rel/following` with early cancel and `403` scope detection, added debounced/TTL-cached `/api/users/status` presence for both followed and saved friends, listed all friends with 1-tap `Challenge` inside `Friends → View All` (and opened it from the header `Friends` icon), pre-filled friend usernames into `Play a Friend`, extended `Profile & Stats` with `Bullet` and `Daily` (`correspondence`) tabs + consistent `—` display for unplayed (`games === 0`) pools, and merged per-side game accuracy safely across saved and synced feeds.
- **Icons, Light-Mode Contrast & Cleanup:** Eliminated the duplicated puzzle-piece SVG via `shared/icons/types.ts`, improved Light Mode edge contrast on `NeutralPawnAvatar`, `ChallengeHandPawnIcon`, and `BotMonitorIcon`, mapped all 7 compact Home speed icons (`Bullet`, `Blitz`, `Rapid`, `Classical`, `Daily`, `Bot`, `Pass & Play`), and removed dead `MobileLichessHomeHeader` and legacy seek CSS.

## [1.5.0] - 2026-12-28

### Added

- **Chess.com iOS Parity Mobile Home (`<= 680px`):** Redesigned both Signed-Out (`Stats` / `Sign In` header + `2×2` matte feature grid) and Signed-In (`NeutralPawnAvatar` + streak flame + filled `FriendsDuoIcon` header, full-bleed horizontal peek carousels for `Puzzles` woodland diorama, `Ratings`, and `Friends`, plus `54px` `Game History` rows with accuracy / green Review Star and `View All Games`) while leaving Desktop Home, `0 px` fixed-board geometry, and the steady 5-tab bar untouched (PR #40).
- **Dedicated Full-Screen `Play` Page → `Choose Time` Sheet:** Floating 3D green **`Play`** CTA docked above the 5-tab bar pushes the full-screen `Play` screen (`MobilePlayHub`: arched hand-pawn hero, `10 min ⌄` → centered-header `Choose Time` bottom sheet, `Start Game`, `Play a Friend`, `Play Bots`, `Pass & Play`).
- **Reusable OpenChess 3D SVG Icon Pack (`apps/web/src/shared/icons/`):** 18 Tier-2 flat-cel-shaded & 3D SVG icons (`Rapid`, `Bullet`, `Blitz`, `Daily`, `Classical`, `Stats`, `Puzzles`, `Daily Puzzle`, `Play Bots`, `Bot Monitor`, `Openings`, `Pass & Play`, `Friends Duo`, `Find Friends`, `Challenge` hand-pawn, `Share QR`, `NeutralPawnAvatar`, `StreakFlame`, `WoodTierPuzzleBadge`) with `useId()` collision safety and unit coverage.
- **Extended Lichess API Support:** Expanded OAuth scope to `board:play follow:read` (non-fatal fallback for legacy tokens), added public `GET /api/users/status` presence for local saved friends, enabled `accuracy=true` on Lichess game imports, and parsed `correspondence` (`Daily`) ratings.

### Fixed

- **iOS Pull-Down / Rubber-Band Lock:** Switched `.oc-nav-pane` to `overscroll-behavior-y: none` and converted Mobile Home to a rigid 3-band shell (fixed `52px` header + inner `.mobile-home-scroll` with `usePreventTopPull` top-pull guard + fixed `Play` dock) so pulling down hard on iOS Safari never drags the header down.
- **Home Section Spacing & Unplayed Lichess Ratings:** Eliminated `.library h2` margin bleed (`16px` / `9px` / `16px` vertical spacing) and displayed bold pool name + `–` instead of default `1500?` for unplayed (`games === 0`) Lichess rating pools.
- **`Play a Friend` Back Navigation:** Fixed `< Back` from `Play a Friend` to return directly to `Play` (or `Home`) instead of stranding players on the older duplicate `Play Online` setup screen.

## [1.4.3] - 2026-12-27

### Fixed

- Fixed the iOS standalone Home Screen PWA bottom gap (WebKit Bugs #237961 / #254868) that pushed the 5-tab mobile navigation bar upward by `env(safe-area-inset-top)` above the home indicator: standalone/fullscreen mobile views now size `html`/`body` to `100vh`, keep `.oc-mobile-shell` in document flow at `100%` height (and `.oc-nav-pane > .guided` `--room` at `100vh`), and anchor `.oc-mobile-tabbar` with `position: absolute; bottom: 0` inside `.oc-mobile-shell`, with unit and Chromium/WebKit browser regression tests.

## [1.4.2] - 2026-12-27

### Fixed

- Scoped `.puzzle-path-coach` styles in Puzzles against lazy-loaded `mobile-guided.css` (PR #23).
- Guarded `ReviewWorkspace` keyboard navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`) while mid-Retry or mid-Promotion, with unit and browser regression coverage (PR #31).
- Eliminated lazy-loaded route stylesheet collisions across visits with a deterministic 7-layer CSS cascade (`@layer tokens, base, layout, shared, feature, shell, overrides;`) verified on Chromium and WebKit (PR #33).
- Froze outgoing mobile pushed panes in place during WebKit slide transitions to prevent duplicate setup screen flicker on `New Setup` (PR #35).

### Changed

- **Phase 1 — Guardrails & CI Truth:** Aligned shared workspace dependencies via pnpm `catalog:`, enforced strict `ES2022` per-package TypeScript boundaries for `core` and `review-engine`, added a `/OpenChess/` subpath preview runner and WebKit mobile test suite, parallelized CI into 6 jobs (`checks`, `build`, `browser-desktop`, `browser-mobile`, `browser-webkit`, `verify`), enforced `import/no-cycle`, `react-hooks/exhaustive-deps`, and `unicorn/no-useless-spread`, and established a blame-safe Prettier baseline (`.git-blame-ignore-revs`) (PRs #25, #31, #32).
- **Phase 2 — CSS & Module Boundaries:** Established a 5-tier one-way dependency DAG (`packages/*` ← `shared/*` ← 6 isolated peer features ← `features/home/*` ← `app/*`) enforced by `.oxlintrc.json` and `boundaries.test.ts`, promoted shared mobile/play stylesheets to `shared/styles/`, guarded the 7-layer cascade with `cssLayers.test.ts`, and adopted `*.module.css` + `@layer` for new UI (PR #33).
- **Phase 3 — React 19 Strictness & Monolith Decomposition:** Enabled the final two disabled lint rules (`react/refs` and `react/set-state-in-effect`) with 0 disabled rules and 0 inline lint disables across the repo, decomposed feature monoliths (`useLichessGame`, `useReviewController`, `useBotGame`, `usePuzzles`, `App.tsx`), and introduced scoped memoized `ReviewWorkspaceContext` dropping 38 drilled props from `DesktopShell` (PRs #34, #36).
- **Phase 4 — `@playwright/test` Parallel Runner & OSS Polish:** Migrated all 26 desktop, mobile Chromium, and mobile WebKit browser tests to parallel `@playwright/test` with automatic Trace Viewer `.zip` and failure PNG capture in CI, removed vendored third-party skill files and obsolete pre-v1 design studies, added `CHANGELOG.md`, and synced contributor documentation.

## [1.4.1] - 2026-12-26

### Added

- Zero-wrapper `ErrorBoundary` around lazy route/overlay `<Suspense>` boundaries and one-time `vite:preloadError` stale-chunk recovery.
- `page-errors.cjs` browser test guard catching `pageerror`, `console.error`, `requestfailed`, and same-origin HTTP `>=400` responses, plus pre-armed `MutationObserver` transition tests.
- Confirmation dialogs for `Change Bot`, `Disconnect`, `Abort`, and `End Storm`, and native `<dialog>` outcome modal motion via `useDialogMotion`.

### Fixed

- Hardened Lichess online play against rejected-move rollback deadlocks, dead event streams, `429` reconnect locks, challenge cancel / premove rollback races, `401` token expiry, OAuth StrictMode double-runs, and replayed `gameStart` modal loops.
- Made `openings/positions.json` and `puzzles.json` retryably lazy on load failure and added Stockfish `multipv 1` fallback, `onmessageerror` handling, and idle worker disposal.
- Throttled `history.replaceState` with a sliding window (fixing `Moves` → `Skills` snap-back) and hardened `useMobileFlow` reload-vs-resize safety and double-tap `Back` guards.
- Fixed `MobilePlay` Flip swap, wired `Eval Bar Location: Off`, `MobileSummary` sticky spacing, `MobilePuzzles` landscape layout, `MobilePassAndPlay` post-game move strip, and `MobileNavShell` hidden-pane scroll.
- Improved 120 Hz WebKit performance and accessibility (`ReviewBoard` `React.memo`, roving `tabIndex`, full piece names, live blur removal, `PuzzlePath` `IntersectionObserver` + memoized scenery, `44px` touch targets, landscape safe areas, and CC0 attributions).

## [1.4.0] - 2026-12-26

### Added

- Native iOS-style mobile navigation shell (`MobileNavShell`, `mobile-nav.css`, `mobilePrefetch.ts`, `nativeMotion.ts`) with GPU-composited push/pop horizontal slides (`290ms`/`250ms`), a persistent un-remounted 5-tab bar with kept-alive root tabs and scroll memory, and `hidesBottomBarWhenPushed` on drill-downs.
- Interruptible `450ms` `PuzzlePath` arrival glide (`pathArrivalScroll.ts`) clamped to real scroll max while preserving manual scroll, paired with a `160ms` settle on the other root tabs.
- Animated bottom sheets, modals, and popovers (`useDialogMotion.ts`, `sheet-motion.css`), iOS standalone PWA meta tags, and font preloading.

### Changed

- Applied `@media (hover: hover) and (pointer: fine)` guards, global tap/selection/overscroll hygiene, smooth compositor toggle switches, and WebKit blur/shadow/re-render optimizations while preserving `0 px` fixed-board settlement.

## [1.3.0] - 2026-12-25

### Added

- Shared `shared/board/` live gameplay primitives (`capturedPieces.ts`, `CapturedPiecesRow.tsx`, `useLiveMoveBrowser.ts`, `EndGameKingBadges.tsx`, `renderSanFigurine.tsx`) and `base-board.css`.

### Changed

- Redesigned all three mobile live gameplay screens (**Online Play**, **Play vs. Bots**, and **Pass & Play** config + live) for native iOS parity without fake controls: OpenChess wordmark headers, board-diff captured pieces with net `+N` material badges, tappable figurine move strips with `< Back` / `> Forward` browsing and `Live` pills, bottom-left frosted `Options` popovers, modal-free post-game king badges, and green `Review` CTAs while preserving `0 px` fixed-board geometry at `375×667` and `390×844`.

## [1.2.1] - 2026-12-25

### Changed

- Refined Mobile Game Review Summary (`MobileSummary`) with a native 4-column `Skills` row, balanced header, seamless sticky `Start Review` bar, and dark/light avatar borders.
- Focused the Mobile Review Settings bottom sheet (`MobileSheet`) into 8 iOS-parity rows (`Voice`, `Skills`, `Show Coach Avatar`, unified `Arrows`, `Reviewing as`, `Eval Bar Location`, `Chess Engine`, `Strength`).

## [1.2.0] - 2026-12-22

### Added

- Shared UI primitives (`TopHeader`, `SectionHeading`, `GroupedCard`, `UnifiedGameList`) merging synced public/Lichess feeds and saved device games into one deduplicated game list across Mobile and Desktop.
- Live `[Online | Bots | Pass & Play]` Desktop Play mode switcher beside a stationary board.

### Changed

- Unified Mobile and Desktop around single-owner tabs: decluttered Mobile `Home` into a dashboard + 1-tap Quick Play launcher (moving Import tiles and Sample Games to `Review`), flattened `More` (`Accounts & Sync`, `Board & Gameplay`, `Review & Coach`, `About OpenChess`), decluttered `DesktopHome`, and hardened zero-specificity `:where(.library)` base resets.

## [1.1.2] - 2026-12-22

### Fixed

- Resolved 30 Desktop and Mobile unification findings, including Desktop History share links (`#g=...`) and native `<dialog>` options menu, ephemeral Openings Explore → Return with preserved flip orientation, dismissible Pass & Play outcome modal + centered `592×592` Desktop board, Mobile Play Online draw-sent/reconnecting indicators, Desktop seek persistence, post-game `View in Games`/Rematch parity, Mobile Guided Best-move arrow and 1-decimal eval, Mobile Summary inline `Analyze`/`Cancel`, synced `Earn skill points`, Desktop Puzzles browser history + persistent Flip, Mobile Streak `Browse`, `16px` mobile `<select>` anti-zoom, `44×44px` touch targets, and unified Dark/Light theme tokens.

## [1.1.1] - 2026-12-21

### Added

- Desktop/Mobile parity across Game History (`Copy Link`/`PGN`, `Delete`, `Clear filters`), Puzzles (Desktop Explore → Return, History Back, Streak Solution, Mobile Flip/Browse/Level-up/Storm stats), Review (Desktop Key Moments & Game Stats, Mobile Summary Skills, Mobile Guided `"Try X instead."`, shared `PromotionOverlay`), Openings board sounds, and Profile & Stats in Mobile `More`.

## [1.1.0] - 2026-12-21

### Added

- Local match resume from Home for unfinished Bot and Pass & Play matches, plus finished-game handoffs to Review and Games.
- Opt-in Chess.com-style multi-premove queue in Play Online and Play vs. Bots.
- Unified Settings and Board preferences across Desktop and Mobile, with Resign confirmations, inspectable game-over modals, move-1 animation, and honest Rated seeks.

## [1.0.1] - 2026-12-21

### Fixed

- Inlined piece SVGs and fixed position lag so board pieces stay visible and synced across moves, captures, takebacks, and mobile Safari animations.
- Preserved mobile puzzle hub and exploration context on browser Back, and restored the selected Game Review game and move on Back and Forward.

## [1.0.0] - 2026-12-16

### Added

- Initial public release of OpenChess under GPL-3.0-only (preserving prior MIT notices and bundled source archive):
  - Free, unlimited, local-first Chess.com-style **Game Review** powered by on-demand **Stockfish 19 Lite** single-threaded WASM with 10 move grades, Lichess-calibrated accuracy, verified Brilliant sacrifices, Move Coach, line replay, Retry, Skills, Takeaways, and URL fragment sharing.
  - **Play Online** via zero-dependency Lichess OAuth 2.0 PKCE with public seeks, `Play a Friend` links, strict anti-cheat engine lockout during live games, and **Profile & Stats** with rating history and per-speed records.
  - **Play vs. Bots** with 10 illustrated personalities (600–2200 Elo), **Pass & Play** with clocks and 4 flip modes (including `rotate-top`), **Unlimited Puzzles** with isometric Wood-to-Legend Puzzle Path / Daily / Streak / Storm / Themes (Lichess CC0), and a searchable CC0 **Openings Explorer**.
  - Approved Desktop 3-column workspace and Mobile fixed-board (`0 px` shift) layouts with Dark/Light themes and CC0 board sounds.

[Unreleased]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.5.1...HEAD
[1.5.1]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.4.3...v1.5.0
[1.4.3]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.4.2...v1.4.3
[1.4.2]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.4.1...v1.4.2
[1.4.1]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.1.2...v1.2.0
[1.1.2]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/omeshsidda-ui/OpenChess/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/omeshsidda-ui/OpenChess/releases/tag/v1.0.0
