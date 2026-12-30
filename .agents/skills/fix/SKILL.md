---
name: fix
description: Reproduce an OpenChess bug with a failing test, apply a minimal root-cause fix on fix/<slug>, and deliver a verified Vercel preview. Do NOT use for new features (/mobile) or releases (/ship).
argument-hint: "<symptom or bug>"
---

# TDD Bugfix Pipeline (`/fix`)

Follow [AGENTS.md](../../../AGENTS.md). Use **Helium Medium** for routine bugs; reserve **Neon High + `/boost`** for gnarly race conditions, engine bugs, or WebKit edge cases.

## Steps

1. Inspect `git status -sb` and confirm clean `main`. Create `git switch -c fix/<slug> main`.
2. **Reproduce first (Red):** Write or extend a deterministic Vitest or Playwright test that reproduces the exact failure. Never weaken existing assertions.
3. **Minimal root-cause fix (Green):** Fix the underlying cause (check [apps/web/AGENTS.md](../../../apps/web/AGENTS.md) and [packages/engine-uci/README.md](../../../packages/engine-uci/README.md) for invariants). Keep unrelated code untouched.
4. **Verify inner → outer:**
   - Run `node scripts/agent/verify.mjs --fast` + the reproducing test until green.
   - Run `node scripts/agent/verify.mjs --browser` before pushing (for any UI, routing, or WebKit change; `--fast` + `build` + `check:licenses` + `check:bundles` for pure package-only fixes if UI is untouched).
5. **Preview gate:** Commit, push `fix/<slug>`, open PR (`gh pr create`), wait with:
   `node scripts/agent/deployment-status.mjs --wait fix/<slug> "$(git rev-parse HEAD)"`,
   and resolve the clickable preview link via `vercel-plugin_vercel/get_access_to_vercel_url`.
6. Report the root cause, regression test added, verification results, and preview link. **Wait for `/ship` before merging.**
