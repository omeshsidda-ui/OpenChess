---
name: ship
description: Merge an explicitly user-approved OpenChess PR, sync release docs, verify post-merge CI and https://playopenchess.app, tag + publish GitHub Release, and clean up branches. Manual /ship only.
disable-model-invocation: true
argument-hint: "[vX.Y.Z]"
---

# Zero-Miss Release Pipeline (`/ship`)

> Only run when the user explicitly invoked `/ship` or explicitly authorized merging the exact tested preview. Never infer merge authorization from green tests.

## Steps (Execute in Exact Order)

1. **Preflight:** Verify current branch is the approved feature branch (not `main`), working tree is clean (ignoring gitignored `previews/`), and inspect open PR via `gh pr view --json number,headRefName,headRefOid,url,state`. Confirm `git fetch origin main` shows `main` has not diverged; if `main` moved, merge `origin/main` in and re-verify with `node scripts/agent/verify.mjs --browser` first.
2. **Sync minimal release docs (2 files + optional roadmap):**
   - Add the new version section to [CHANGELOG.md](../../../CHANGELOG.md).
   - Add 1 concise bullet (`<= 350` chars) under `## Done` in [PROGRESS.md](../../../PROGRESS.md), archiving any entry beyond the latest 3 releases into [docs/archive/PROGRESS-v1.md](../../../docs/archive/PROGRESS-v1.md).
   - Update [docs/ROADMAP.md](../../../docs/ROADMAP.md) **only** if a roadmap milestone completed; update [docs/architecture/web-map.md](../../../docs/architecture/web-map.md) only if new routes/features were added.
3. **Final pre-merge check:** If Step 2 touched only docs (`CHANGELOG.md`, `PROGRESS.md`, `docs/`), run `node scripts/agent/verify.mjs --fast` (validates `PROGRESS.md` caps + lint + tests; CI still runs the full 3-browser matrix on push). If any code changed, run `node scripts/agent/verify.mjs --browser`. Commit `docs(release): sync vX.Y.Z changelog and progress`, push, and wait:
   `node scripts/agent/deployment-status.mjs --wait <branch> "$(git rev-parse HEAD)"`.
4. **Merge preserving ancestry:** Run `gh pr merge <PR_NUM> --merge` (never force push).
5. **Post-merge CI + production wait:**
   `git switch main && git pull --ff-only origin main`
   `MAIN_SHA=$(git rev-parse HEAD)`
   `node scripts/agent/deployment-status.mjs --wait main "$MAIN_SHA"`
6. **Live canonical domain smoke check (MANDATORY):**
   `node scripts/agent/smoke-live.mjs https://playopenchess.app`
   Always verify **`https://playopenchess.app`** (never only a `.vercel.app` alias). Confirm `0` page/console/HTTP errors, `0` broken images, `0` horizontal overflow, and live hydration click across Desktop `1280×720` and Mobile `390×844` Dark/Light.
7. **Annotated Git tag AND GitHub Release (BOTH required):**
   - `git tag -a vX.Y.Z "$MAIN_SHA" -m "OpenChess vX.Y.Z"`
   - `git push origin vX.Y.Z`
   - `gh release create vX.Y.Z --title "OpenChess vX.Y.Z" --notes "<concise bullet highlights from CHANGELOG.md>" --latest`
8. **Branch cleanup:** Delete the merged feature branch locally (`git branch -d <branch>`) and remotely (`git push origin --delete <branch>` if still present). Confirm `git status -sb` is clean on `main`.
9. **Final report:** Share live URL (`https://playopenchess.app`), GitHub Release URL, merged PR link, and smoke-check results.
