## Summary

<!-- Describe what changed and why. Link any related issue. -->

## Verification Checklist

- [ ] `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm check:licenses`, and `pnpm build` pass
- [ ] Desktop, mobile, and WebKit `@playwright/test` suites pass (`pnpm test:browser:all` or `node scripts/run-browser-tests.mjs test:browser test:browser:mobile test:browser:webkit`) for UI, routing, or asset changes
- [ ] Guided board geometry remains fixed (`0 px` shift) across moves, overlays, retry, replay, flip, and Back
- [ ] **GPL-3.0-only** compliance preserved (prior MIT notices intact; `THIRD_PARTY_NOTICES.md` and `scripts/licenses.mjs` updated if deps/configs changed)
- [ ] Static `/OpenChess/` subpath assets use `import.meta.env.BASE_URL` or `./`
- [ ] `PROGRESS.md` (and `apps/web/AGENTS.md` if entry points changed) updated on the same branch
- [ ] `previews/` and unrelated files untouched
