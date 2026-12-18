# Web app guide

Follow the [root guide](../../AGENTS.md). For UI changes, use the [web design system](DESIGN.md) and the relevant [approved screen](../../docs/design/README.md). Look up [matching evidence](../../docs/game-review/parity/screens.md) as needed. Run the project launcher with `impeccable context --target apps/web` from the repository root for design work.

For chess data, analysis, coaching and assets, use the [open resource guide](../../docs/game-review/RESEARCH.md#what-to-use) before adding a dependency or external request. Reuse existing packages and keep offline benchmarks out of the app bundle.

## Find the right component

Paths below are relative to `apps/web/src`. Update the affected surface and preserve shared behavior.

| Work | Entry points | Contract |
| --- | --- | --- |
| Game, route and history | `app/App.tsx`, `app/DesktopShell.tsx`, `app/useDesktopFlow.ts`, `app/useMobileFlow.ts`, `features/review/useReviewController.ts`, `shared/lib/safeStorage.ts`, `features/openings/useOpeningHistoryNarrative.ts` | Share the game, selected move, analysis, theme and retry state. Mobile applies through 680 CSS px. Guard localStorage access via `shared/lib/safeStorage.ts`. Use the existing route and overlay history for Back. |
| Home, history, settings, resume | `features/home/MobileGames.tsx`, `features/home/DesktopHome.tsx`, `features/home/gameLibraryShared.tsx`, `features/home/mobile-games.css` | Preserve library tabs, source shortcuts, game options and board preferences. Keep the final row reachable above the footer. |
| Profile & Stats | `features/home/ProfileStats.tsx`, `features/home/TrainingProgress.tsx`, `features/play-online/lichessStats.ts`, `features/play-online/onlineEntry.ts` | Keep local progress available without an account. Use the public stats cache and shared provider cooldown. Open Profile & Stats from Home and restore Play Online after a matching sign-in callback. |
| Recent games | `features/home/useRecentGames.ts`, `features/home/RecentGames.tsx` | Keep remembered usernames optional, cached feeds separate from history and PGN recovery available. |
| Analysis | `features/review/useAnalysis.ts` | Preserve cancellation and provider scores. See the [engine contract](../../packages/engine-uci/README.md) for played lines. |
| Phase accuracy | `features/review/PhaseAccuracy.tsx` | Share counts and missing values across layouts. |
| Import | `app/ImportDialog.tsx`, `app/import.css` | Keep validation, provider errors and return navigation usable with touch and keyboard. |
| Summary | `features/review/MobileSummary.tsx`, `features/review/mobile-summary.css` | Distinguish severity-ranked moments from chronological review. Preserve missing values, chart gaps, exact-ply selection and the fixed Start review button. |
| Guided review and retry | `features/review/MobileGuided.tsx`, `features/review/mobile-guided.css` | Keep score, explanation, board, strip and actions in separate tracks. Keep the board fixed through both hints and Reveal. Bind Show and Best by coaching action kind. |
| Moves, Skills and More | `features/review/MobileSheet.tsx`, `features/review/mobile-sheet.css` | Use dialog semantics and the existing history overlay. Skills displays existing review data. Flip board changes orientation only. |
| Board in both layouts | `shared/board/ReviewBoard.tsx`, `shared/board/BoardArrow.tsx`, `shared/board/Piece.tsx`, `shared/board/PromotionOverlay.tsx`, `shared/styles/base-board.css` | Keep react-chessboard as the renderer. Preserve legal drag, tap, keyboard, promotion, arrow alignment and motion preferences. |
| Play vs. Bots & Shared Clocks | `features/bots/bots.ts`, `features/bots/useBotGame.ts`, `shared/board/playGameShared.ts`, `shared/board/playBoardShared.tsx`, `features/bots/PlayBotsSetup.tsx`, `features/bots/DesktopPlayBots.tsx`, `features/bots/MobilePlay.tsx` | Share `shared/board/playGameShared.ts` clock/PGN/move helpers and `shared/board/playBoardShared.tsx` board/clock UI across local bots and online play. Keep hints blocked when `onlineGameLock` is active. |
| Unlimited Puzzles | `features/puzzles/puzzles.ts`, `features/puzzles/usePuzzles.ts`, `features/puzzles/PuzzlesPanel.tsx`, `features/puzzles/PuzzlePath.tsx`, `features/puzzles/PuzzleBrowse.tsx`, `features/puzzles/MobilePuzzleHub.tsx`, `features/puzzles/DesktopPuzzlesRouter.tsx`, `features/puzzles/puzzles.css`, `features/puzzles/puzzles.json` | Lazy-load the CC0 puzzle pack on demand (never on Home). Preserve Puzzle Path tiers/points, Streak/Storm timer cleanup, setup-move animation, rating/streak/history persistence, alternative checkmate acceptance, 1-tap Explore handoff and fixed Mobile `.guided-board` geometry. |
| Pass & Play | `features/pass-and-play/`, `shared/board/ReviewBoard.tsx` | Keep local two-player clocks frozen when paused. Take back one ply, rotate the top side without moving the board, save completed games as `pass-and-play`, and block optional engine hints during online play. |
| Lichess online play | `features/play-online/lichess/index.ts`, `features/play-online/lichess/lichessAuth.ts`, `features/play-online/lichess/lichessClient.ts`, `features/play-online/lichess/onlineGameLock.ts`, `features/play-online/useLichessAccount.ts`, `features/play-online/useLichessGame.ts`, `features/play-online/LichessAccountUI.tsx`, `features/play-online/PlayOnlinePanel.tsx`, `features/play-online/MobilePlayOnline.tsx`, `features/play-online/playOnlineShared.tsx`, `features/play-online/lichess-online.css` | Keep OAuth 2.0 PKCE zero-dependency (`S256`, dynamic `redirect_uri`). Keep ND-JSON streams in `lichessClient.ts` separated from `providerFetch`'s serial queue (sharing `429` cooldowns only) so long-lived streams never block moves. Keep `onlineGameActive` in `onlineGameLock.ts` (wired into `useAnalysis.ts`, `useBotGame.ts`, `exploration.ts`, and `useReviewController.ts`) strictly locking out all Stockfish eval/hint/arrow/retry/rail UI during live games. Route signed-out Play Online to Connect Lichess and preserve Mobile fixed `.guided-board` geometry + `>= 16px` inputs. |
| Openings | `features/openings/openings.ts`, `features/openings/OpeningsExplorer.tsx`, `features/openings/DesktopOpeningsView.tsx`, `features/openings/openingHistory.ts`, `features/openings/compile-opening-positions.mjs` | Lazy-load `public/openings/positions.json` on demand. Preserve CC0 opening book lookup and off-thread opening history narrative. |
| Desktop | `app/DesktopShell.tsx`, `app/DesktopHubViews.tsx`, `features/review/ReviewWorkspace.tsx`, `features/review/review.css` | Keep the board, analysis and review usable together. Exercise desktop after shared component changes. |

Local match recovery uses `shared/board/localMatchRecovery.ts` to replay the move log and restore remaining times. Home can resume one Bot game and one Pass & Play game per browser. Completed local games use the same IndexedDB library as imports.

On mobile, `app/useMobilePuzzles.ts` keeps the hub view in browser history and opens each solver session in a separate entry. Explore Position keeps the solver entry underneath its overlay.

## Fixed reviewer board

**Zero movement at the same viewport.** Compare the entire `.guided-board` rectangle before and after each transition. Reserve the board track even when the move strip disappears. Long feedback scrolls inside the bubble. Keep the full width at 375 × 667 and 390 × 844. Preserve the short landscape arrangement and safe areas. Flipping must update ranks, files, piece travel and arrows without changing score perspective.

Run [mobile tests](../../tests/browser/mobile.cjs) and [desktop tests](../../tests/browser/smoke.cjs) for UI or navigation work. Extend the existing geometry assertions for new states. Verify the same ply through retry, replay, reveal, Skills, Moves, Back and shared links. A temporary line must never overwrite the saved mainline ply. Check the [coaching](../../tests/browser/coaching-lines.cjs) and [drawing defense](../../tests/browser/drawing-retry.cjs) fixtures before changing actions.

## Shared contracts

- `shared/styles/design-tokens.css` owns theme variables. Preserve saved light mode, board preferences, focus, reduced motion, accessible labels and deployment-relative assets. Update the [web token snapshot](DESIGN.md) and [Impeccable examples](.impeccable/design.json) when those primitives change.
- `features/review/useAnalysis.ts` coordinates sweep and follow-up searches. Cancel superseded work and guard against stale results. Leave scoring and retry grading in the review package.
- `shared/data/db.ts` defines IndexedDB storage. Use Dexie migrations for schema changes. Preserve the versioned payload and size checks in `shared/data/share.ts`.
- `public/openings/positions.json` is generated. From the repository root run `node apps/web/src/features/openings/compile-opening-positions.mjs /path/to/chess-openings` with the pinned revision in the script. Keep attribution.
