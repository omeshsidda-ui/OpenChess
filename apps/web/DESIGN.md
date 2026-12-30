---
name: OpenChess
description: Free local chess platform (Mobile iOS <= 680px & Desktop Web > 680px)
colors:
  canvas: '#201f1d'
  surface: '#302f2c'
  ink: '#faf9f5'
  ink-muted: '#bcbab4'
  action: '#699b3f'
  action-edge: '#4c732d'
  focus-ring: '#bfed87'
  board-light: '#eeeed2'
  board-dark: '#769655'
  board-last: '#ecef6955'
  board-outline: '#355923'
  board-selected: 'color-mix(in srgb, var(--board-dark) 36%, transparent)'
  board-dest: 'color-mix(in srgb, var(--board-outline) 52%, transparent)'
  board-dest-ring: 'color-mix(in srgb, var(--board-outline) 65%, transparent)'
typography:
  title:
    fontFamily: 'Nunito Sans, IBM Plex Sans, system-ui, sans-serif'
    fontWeight: 920
    letterSpacing: '-0.45px'
  notation:
    fontFamily: 'IBM Plex Mono, monospace'
rounded:
  control: '8px'
  action: '13px'
  sheet: '22px'
spacing:
  small: '8px'
  medium: '12px'
  large: '16px'
components:
  button-primary:
    textColor: '#ffffff'
    rounded: '{rounded.action}'
  sheet:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    rounded: '{rounded.sheet}'
---

# OpenChess web design system

<!-- impeccable:design-map -->

Name: OpenChess
Colors: canvas #201f1d, surface #302f2c, ink #faf9f5, ink-muted #bcbab4, action #699b3f, action-edge #4c732d, focus-ring #bfed87, board-light #eeeed2, board-dark #769655
Fonts: Nunito Sans (title); IBM Plex Mono (notation)
Spacing: small 8px, medium 12px, large 16px
Radius: control 8px, action 13px, sheet 22px
Map: src/shared/styles/design-tokens.css
Map: src/shared/styles/mobile-guided.css
Full: .impeccable/design-full.md (read a section when you need its detail)

## Cascade layers & CSS Modules

- `src/shared/styles/design-tokens.css` declares the deterministic 7-layer cascade order on line 1:
  `@layer tokens, base, layout, shared, feature, shell, overrides;`
- Every `.css` and `*.module.css` file under `apps/web/src/` must place all rules inside its directory's approved named `@layer` block (`shared/styles/` → `tokens`/`base`/`layout`/`shared`/`overrides`; `shared/components/` & `shared/coach/` → `shared`; `features/` → `feature`/`tokens`; `app/` → `shell`), verified by `src/shared/styles/cssLayers.test.ts`.
- New components and features (such as Endgames) must author styles as `*.module.css` wrapped in their approved `@layer` block (reference: `src/shared/components/ComingSoonCard.module.css`, typed via `src/css-modules.d.ts`).

[Read the full design guide](.impeccable/design-full.md).
