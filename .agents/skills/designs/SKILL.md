---
name: designs
description: 'Show 4 better, new design options as separate real image renders of the actual app UI. Use for "designs" or when the user asks for new design ideas.'
---

Use this skill only for explicit requests for visual alternatives. OpenChess prioritizes full parity with paid Chess.com Game Review, free and GPL-3.0-only with prior MIT notices preserved. Keep exploratory options separate from the [project goal](../../../AGENTS.md#game-review-work).

Render four design options.
Each one is a separate real image render.

## Always the actual app UI

- Render the app's own components.
- Use its real icons, fonts, colors, and spacing.
- Never draw a mockup from scratch.
- Never invent icons or UI elements the app doesn't have.
- Change only what the design is about.
- The rest of the page looks exactly like the app today.
- Match the requested viewport. Show phone screens in portrait at 390 × 844 and check 375 × 667 for fit. Use 16:9 for desktop comparisons when appropriate.
- Start from the [approved screens](../../../docs/design/README.md) and [web design system](../../../apps/web/DESIGN.md). Compare the same game, ply, perspective, theme and state for every option.
- Keep the guided board rectangle fixed through moves, coaching, retry and replay. Preserve the actual controls and grade availability. Keep exploratory screenshots separate from approved captures.

## If unsure, look first

- Unsure how a page looks? Take a screenshot of that page in the real app before designing.
- Check every render against it.
- A render that doesn't look like the same app is not ready to show.

## How

- If the project has a skill for rendering the real app, follow it. In Cloudroom that is `ui-change-preview`.
- Otherwise run the app or its component stories, and screenshot the real page.
- Revert temporary code when done.
- Clean screenshots only: no red boxes, numbers, or notes on the images.
