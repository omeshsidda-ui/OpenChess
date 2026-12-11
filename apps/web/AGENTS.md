# Web app guide

Follow the [root goal](../../AGENTS.md#game-review-work) and [design guide](../../docs/design/README.md). Match paid Chess.com Game Review screens and interactions as closely as possible in free, MIT-licensed OpenChess. Check the corresponding [screen states](../../docs/game-review/parity/screens.md) before changing the interface. The layout below describes the current build.

- `src/App.tsx` coordinates both layouts. Keep the active game, selected move, theme, analysis session, and retry state shared.
- Desktop uses `src/ui/ReviewWorkspace.tsx`. At 680px and below, `src/useMobileFlow.ts` coordinates Home, My Games, Settings, board preferences, About, Summary and Guided Review. Keep the last mainline position separate from temporary replay and retry trees. Move lists, overflow menus, import, and retry use the existing screen and history state.
- Change the responsive breakpoint consistently wherever it gates layout or navigation. Treat browser Back and in-app Back as part of the flow. Check that a shared game opens its requested move, returning from an overlay preserves the current move, and backing out of retry restores the position the player was reviewing.
- Keep the board and primary review controls usable together on short phones. Where compatible with the reference, reuse the existing piece and board-arrow components. For new controls, provide accessible names, keyboard access, and visible focus in both themes.
- `src/useAnalysis.ts` coordinates the sweep and follow-up searches. When revising async behavior, verify that cancellation or opening a different game prevents stale results from taking over.
- `src/data/db.ts` defines the IndexedDB schema. Use Dexie migrations for schema changes. `src/data/share.ts` owns the versioned URL payload and size checks.
- `src/data/opening-positions.ts` is generated. Regenerate it with `node apps/web/src/data/compile-opening-positions.mjs /path/to/chess-openings` from the root using the revision in that script. Update attribution when changing sources.
