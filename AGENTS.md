# OpenChess

## Working together

- Explain player-visible outcomes first in everyday English. Match requested depth. Recommend one approach, note meaningful trade-offs, and handle routine engineering internally.
- Questions, research, audits, and `/plan` stay strictly read-only. Pause on "wait". Resolve "go ahead" against the last clear proposal.
- Own implementation end-to-end through a verified live Vercel preview. **Never merge to `main` or publish without explicit user approval** of the exact preview.
- For "continue" or status checks, inspect `git status -sb`, `node scripts/agent/context.mjs`, and [PROGRESS.md](PROGRESS.md) first.

## Slash commands & skills

- `/mobile <feature>` — Mobile-first (`<= 680px`) feature build + shared logic in `apps/web/src/features/` → live preview.
- `/desktop <screen>` — Desktop parity (`> 680px`, `1280×720` Dark/Light) audit + bounded HMR visual loop → live preview.
- `/fix <bug>` — TDD reproduce → minimal fix → full check → live preview.
- `/ship [vX.Y.Z]` — Manual-only release pipeline: sync docs, merge PR, wait CI, smoke-test `https://playopenchess.app`, create annotated tag + GitHub Release, delete branch.
- `/audit [scope]` — Read-only audit writing findings to `previews/handoff/audit.md`.
- Supporting skills: [openchess-dev](.agents/skills/openchess-dev/SKILL.md) and [chesscom-ui-parity](.agents/skills/chesscom-ui-parity/SKILL.md).

## Canonical commands

Run from repo root (CI uses Node 24; VPS runs Node 22.23 + pinned pnpm in `package.json`, with `~/.local/bin` auto-healed by Antigravity hooks):

- Fast inner loop (`< 20s`): `node scripts/agent/verify.mjs --fast` (oxlint, typecheck, Vitest).
- Targeted browser loop: `node scripts/agent/verify.mjs --mobile` or `--desktop` (builds + checks bundles + auto-tunes `PW_WORKERS` for host CPUs).
- Full pre-push gate (CI parity): `node scripts/agent/verify.mjs --browser` (format, lint, typecheck, test, licenses, build, bundle check, all 3 Playwright suites against `/OpenChess/`).
- Zero-turn CI & Vercel waiter: `node scripts/agent/deployment-status.mjs --wait <branch> <sha>`.
- Live smoke check: `node scripts/agent/smoke-live.mjs https://playopenchess.app`.

## Repo map

- `packages/core` — rules, PGN, FEN, immutable move trees.
- `packages/engine-uci` — cancellable browser Stockfish searches ([score contract](packages/engine-uci/README.md)).
- `packages/review-engine` — move grading, accuracy, coaching, turning points, retry.
- `apps/web` — React 19 UI ([web invariants](apps/web/AGENTS.md), [full file map](docs/architecture/web-map.md)).
- `tests/browser` — parallel `@playwright/test` desktop, mobile Chromium, and WebKit suites (`ui-hygiene.cjs` checks overflow, images, inputs, and mobile primary tap targets).
- `scripts/agent` — verification, CI polling, live smoke, and deterministic harness/hook tests. (Antigravity runs `SessionStart` + `PreToolUse` guards via `.agents/hooks.json`; Codex runs `SessionStart` via `.codex/hooks.json`.)

## Hard rules

- **Single-lane branching:** Work on one focused feature branch from clean `main` at a time (`feat/<name>-mobile`, `feat/<name>-desktop`, `fix/<name>`). Never edit tracked files directly on `main`. Never force push.
- **License & product scope:** Keep OpenChess free, unlimited, account-free, local, and **GPL-3.0-only** (preserving prior MIT notices). Reuse open source first ([resource guide](docs/game-review/RESEARCH.md#what-to-use)). Zero Chess.com trademarks, proprietary assets, or commercial bloat (`Free Trial`, `Ads`, `Shop`, `Forums`, `Clubs`, `News`).
- **Engine & data invariants:** Preserve worker cancellation, White-relative scores, mate zero, `onlineGameLock` anti-cheat lockout, saved games, share links, and `/OpenChess/` static subpath compatibility.
- **UI & preview hygiene:** Keep `previews/` gitignored and untouched except scratch captures. Honor the [fixed board contract](docs/design/README.md#fixed-board-contract) (`0 px` board movement/resize at a fixed viewport). Stop `browser-box` before builds, captures, or Playwright suites to protect VPS RAM. Keep `PROGRESS.md` rolling (latest 3 releases, concise bullets).
