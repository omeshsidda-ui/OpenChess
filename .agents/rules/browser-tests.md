---
trigger: glob
globs: "tests/browser/**"
description: "Playwright browser-test standards for OpenChess desktop, mobile, and WebKit suites."
---

# Browser Test Invariants

- Never use `page.waitForTimeout(...)` (mechanically banned by `harness.test.mjs`). Wait on real DOM state, locators, or `waitForSettledAnimations`.
- Use the `tracedBrowser` fixture from `playwright-test.cjs` and `attachPageErrorGuard` from `page-errors.cjs` in every spec.
- Run `assertUiHygiene(page, { mobile })` from `ui-hygiene.cjs` on visited views to mechanically check `0` horizontal overflow, `0` broken visible images, and mobile `>= 16px` text/select inputs plus `>= 44×44px` primary navigation/action targets (`oc-mobile-tabbar`, `.mobile-home-play-cta`, `.guided-controls`, `.review-game`).
- Preserve all existing `0 px` `.guided-board` bounding-box assertions at `375×667` and `390×844` — never weaken assertions to get a pass.
- Test against the `/OpenChess/` subpath build via `node scripts/agent/verify.mjs --mobile` / `--desktop` / `--browser` (auto-tuned `PW_WORKERS` for host CPUs).
