# Web app guide

Follow the [root guide](../../AGENTS.md). For UI changes, use the [web design system](DESIGN.md) and the relevant [approved screen](../../docs/design/README.md). Look up [matching evidence](../../docs/game-review/parity/screens.md) as needed. Run the project launcher with `impeccable context --target apps/web` from the repository root for design work.

For chess data, analysis, coaching and assets, use the [open resource guide](../../docs/game-review/RESEARCH.md#what-to-use) before adding a dependency or external request. Reuse existing packages and keep offline benchmarks out of the app bundle.

## Find the right component

Paths below are relative to `apps/web/src`. Update the affected surface and preserve shared behavior.

| Work | Entry points | Contract |
| --- | --- | --- |
| Game, route and history | `App.tsx`, `useMobileFlow.ts`, `safeStorage.ts`, `useOpeningHistoryNarrative.ts` | Share the game, selected move, analysis, theme and retry state. Mobile applies through 680 CSS px. Guard localStorage access via `safeStorage.ts`. Use the existing route and overlay history for Back. |
| Home, history, settings, resume | `ui/MobileGames.tsx`, `ui/DesktopHome.tsx`, `ui/gameLibraryShared.tsx`, `ui/mobile-games.css` | Preserve library tabs, source shortcuts, game options and board preferences. Keep the final row reachable above the footer. |
| Recent games | `useRecentGames.ts`, `ui/RecentGames.tsx` | Keep remembered usernames optional, cached feeds separate from history and PGN recovery available. |
| Analysis | `useAnalysis.ts` | Preserve cancellation and provider scores. See the [engine contract](../../packages/engine-uci/README.md) for played lines. |
| Phase accuracy | `ui/PhaseAccuracy.tsx` | Share counts and missing values across layouts. |
| Import | `ImportDialog.tsx`, `import.css` | Keep validation, provider errors and return navigation usable with touch and keyboard. |
| Summary | `ui/MobileSummary.tsx`, `ui/mobile-summary.css` | Distinguish severity-ranked moments from chronological review. Preserve missing values, chart gaps, exact-ply selection and the fixed Start review button. |
| Guided review and retry | `ui/MobileGuided.tsx`, `ui/mobile-guided.css` | Keep score, explanation, board, strip and actions in separate tracks. Keep the board fixed through both hints and Reveal. Bind Show and Best by coaching action kind. |
| Moves, Skills and More | `ui/MobileSheet.tsx`, `ui/mobile-sheet.css` | Use dialog semantics and the existing history overlay. Skills displays existing review data. Flip board changes orientation only. |
| Board in both layouts | `ui/ReviewBoard.tsx`, `ui/BoardArrow.tsx`, `ui/Piece.tsx`, `ui/PromotionOverlay.tsx`, `ui/base-board.css` | Keep react-chessboard as the renderer. Preserve legal drag, tap, keyboard, promotion, arrow alignment and motion preferences. |
| Play vs. Bots & Shared Clocks | `bots.ts`, `useBotGame.ts`, `playGameShared.ts`, `ui/playBoardShared.tsx`, `ui/PlayBotsSetup.tsx`, `ui/MobilePlay.tsx` | Share `playGameShared.ts` clock/PGN/move helpers and `ui/playBoardShared.tsx` board/clock UI across local bots and online play. Keep hints blocked when `onlineGameLock` is active. |
| Unlimited Puzzles | `puzzles.ts`, `usePuzzles.ts`, `ui/PuzzlesPanel.tsx`, `ui/PuzzlePath.tsx`, `ui/PuzzleBrowse.tsx`, `ui/MobilePuzzleHub.tsx`, `ui/puzzles.css`, `data/puzzles.json` | Lazy-load the CC0 puzzle pack on demand (never on Home). Preserve Puzzle Path tiers/points, Streak/Storm timer cleanup, setup-move animation, rating/streak/history persistence, alternative checkmate acceptance, 1-tap Explore handoff and fixed Mobile `.guided-board` geometry. |
| Lichess online play | `lichess/index.ts`, `lichess/lichessAuth.ts`, `lichess/lichessClient.ts`, `lichess/onlineGameLock.ts`, `useLichessAccount.ts`, `useLichessGame.ts`, `ui/LichessAccountUI.tsx`, `ui/PlayOnlinePanel.tsx`, `ui/MobilePlayOnline.tsx`, `ui/playOnlineShared.tsx`, `ui/lichess-online.css` | Keep OAuth 2.0 PKCE zero-dependency (`S256`, dynamic `redirect_uri`). Keep ND-JSON streams in `lichessClient.ts` separated from `providerFetch`'s serial queue (sharing `429` cooldowns only) so long-lived streams never block moves. Keep `onlineGameActive` in `onlineGameLock.ts` (wired into `useAnalysis.ts`, `useBotGame.ts`, `exploration.ts`, and `App.tsx`) strictly locking out all Stockfish eval/hint/arrow/retry/rail UI during live games. Keep signed-out Home unchanged and preserve Mobile fixed `.guided-board` geometry + `>= 16px` inputs. |
| Desktop | `ui/ReviewWorkspace.tsx`, `ui/DesktopHubViews.tsx`, `ui/review.css` | Keep the board, analysis and review usable together. Exercise desktop after shared component changes. |

## Fixed reviewer board

**Zero movement at the same viewport.** Compare the entire `.guided-board` rectangle before and after each transition. Reserve the board track even when the move strip disappears. Long feedback scrolls inside the bubble. Keep the full width at 375 × 667 and 390 × 844. Preserve the short landscape arrangement and safe areas. Flipping must update ranks, files, piece travel and arrows without changing score perspective.

Run [mobile tests](../../tests/browser/mobile.cjs) and [desktop tests](../../tests/browser/smoke.cjs) for UI or navigation work. Extend the existing geometry assertions for new states. Verify the same ply through retry, replay, reveal, Skills, Moves, Back and shared links. A temporary line must never overwrite the saved mainline ply. Check the [coaching](../../tests/browser/coaching-lines.cjs) and [drawing defense](../../tests/browser/drawing-retry.cjs) fixtures before changing actions.

## Shared contracts

- `ui/design-tokens.css` owns theme variables. Preserve saved light mode, board preferences, focus, reduced motion, accessible labels and deployment-relative assets. Update the [web token snapshot](DESIGN.md) and [Impeccable examples](.impeccable/design.json) when those primitives change.
- `useAnalysis.ts` coordinates sweep and follow-up searches. Cancel superseded work and guard against stale results. Leave scoring and retry grading in the review package.
- `data/db.ts` defines IndexedDB storage. Use Dexie migrations for schema changes. Preserve the versioned payload and size checks in `data/share.ts`.
- `public/openings/positions.json` is generated. From the repository root run `node apps/web/src/data/compile-opening-positions.mjs /path/to/chess-openings` with the pinned revision in the script. Keep attribution.
