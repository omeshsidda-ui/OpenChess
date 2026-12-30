---
name: openchess-dev
description: Core OpenChess development, status, resume, and Context7 conventions. Auto-loaded for general repo work; use /mobile, /desktop, /fix, /ship, or /audit for guided pipelines.
disable-slash-command: true
---

# OpenChess Core Development Conventions

Follow [AGENTS.md](../../../AGENTS.md). Start every task by checking `git status -sb`, `node scripts/agent/context.mjs`, and [PROGRESS.md](../../../PROGRESS.md).

## Mode Routing

- **Question, status, or "what next?":** Stay strictly read-only. Answer in everyday English, distinguish building / preview-ready / blocked / live (`https://playopenchess.app`), and recommend one scoped next task from [docs/ROADMAP.md](../../../docs/ROADMAP.md).
- **Resume / "continue":** Reconstruct state directly from `git status -sb`, `git log -n 5 --oneline`, open PRs (`gh pr list`), and `previews/handoff/` if present. Never ask the user to paste old chats or logs when local evidence suffices.
- **Single-lane branch rule:** Work on one focused feature branch in `/home/azureuser/projects/OpenChess` (`feat/<name>-mobile`, `feat/<name>-desktop`, `fix/<name>`). Do not spin up concurrent feature worktrees. Never edit tracked files on `main`.
- **Verification & preview:** Use `node scripts/agent/verify.mjs --fast` during coding, `node scripts/agent/verify.mjs --browser` before pushing, `node scripts/agent/deployment-status.mjs --wait <branch> <sha>` to wait on CI/Vercel with zero polling turns, and `vercel-plugin_vercel/get_access_to_vercel_url` for the clickable preview link. Stop at preview unless the user explicitly invokes `/ship` or authorizes merging that exact build.

## Library & External API Questions (Context7)

Check the installed version in `package.json`, local types, and existing usage first. When a library API is unclear or version-sensitive, query Context7 (`resolve-library-id` → `query-docs`) with only public package names, versions, and generic questions — keep repo code, logs, and credentials local. Verify all retrieved examples against installed code and tests.
