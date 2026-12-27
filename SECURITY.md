# Security Policy

## Scope

OpenChess is a static, local-first web application. Games, reviews, puzzle progress, and preferences are stored locally in your browser (`IndexedDB` and `localStorage`).

The primary security-sensitive areas are:

- Client-side OAuth 2.0 PKCE authentication and token handling for Lichess (`apps/web/src/features/play-online/lichess/`).
- Input parsing and sanitization for PGN, FEN, share links (`#g=...`), and public API responses (`apps/web/src/shared/data/`, `packages/core/`).
- Static subpath deployment and third-party dependency / GPL-3.0-only license compliance (`scripts/licenses.mjs`).

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Use GitHub's **Private Vulnerability Reporting** feature on the repository's **Security** tab (`Report a vulnerability`). Please include:

1. A clear description of the issue and affected files or flows.
2. Step-by-step reproduction instructions or a minimal proof of concept.
3. Any browser, viewport, or deployment subpath details if relevant.

You should expect an initial acknowledgment within 72 hours and status updates as a fix is verified.
