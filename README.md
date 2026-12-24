# BubbleCore

An optical bubble CSS UI library and token specification—combining concentric glass geometry, specular rim highlights, and fluid surface-tension motion with zero required JavaScript dependencies.

## Design Principles
- **CSS-first & lightweight:** Explicit `@layer` architecture, zero runtime JS dependencies, and a strict `< 12 KB` gzipped budget for v0.1.
- **Concentric nested geometry:** Outer corner radii follow `r_outer = r_inner + padding` for clean visual alignment inside nested cards and controls.
- **Floating-only optical blur:** `backdrop-filter: blur()` is restricted strictly to elevated floating layers (modal, drawer, toast) and never applied to inline cards, inputs, or table rows.
- **Dual physics profiles:** Choose between crisp critically damped glass (`data-physics="damped"`, default) or expressive surface-tension motion (`data-physics="buoyant"`).
- **Accessible by default:** Light / Dark / Auto semantic themes, crisp `:focus-visible` outlines, and full motion collapse under `@media (prefers-reduced-motion: reduce)` and `[data-reduced-motion="true"]`.

## Quickstart

```bash
pnpm add bubblecore
```

Import the full stylesheet or pick a subpath export:

```css
/* Full library (tokens + core + all v0.1 components) */
@import "bubblecore";

/* Tokens only */
@import "bubblecore/tokens";

/* Core layers, tokens, base reset & utilities (no components) */
@import "bubblecore/core";
```

## Theme, Physics & Motion Controls

Set attributes on `<html>` or any subtree:

```html
<html data-theme="auto" data-physics="damped" data-reduced-motion="false">
```

- `data-theme`: `"auto"` (default) | `"light"` | `"dark"`
- `data-physics`: `"damped"` (default) | `"buoyant"`
- `data-reduced-motion`: `"true"` | `"false"` (mirrors `prefers-reduced-motion: reduce`)
- `data-state`: `"open"` | `"closed"` | `"active"` on stateful components

## Included v0.1 Components
- **Inline surfaces (no blur):** Button (`.bc-btn`), Card (`.bc-card`), Accordion (`.bc-accordion`), Input & Select (`.bc-input`, `.bc-select`), Segmented Control (`.bc-segmented`), Switch (`.bc-switch`), Slider (`.bc-slider`).
- **Floating optical layers (blur enabled):** Modal (`.bc-modal-backdrop`, `.bc-modal`), Meniscus Drawer (`.bc-drawer`), Toast (`.bc-toast`).

## Browser Baseline
Targets evergreen Chromium (111+), Safari (16.4+), and Firefox (113+). Floating blurred surfaces always pair with semi-opaque background fallbacks, `color-mix()` declarations include solid fallbacks, and accordions animate via `grid-template-rows: 0fr -> 1fr`.

## Development

```bash
pnpm install
pnpm dev       # Storybook studio with live HMR
pnpm lint
pnpm build
```

Open `examples/index.html` after building to preview the full `dist/` bundle interactively.

## License
MIT © 2026 Rahul Dhole
