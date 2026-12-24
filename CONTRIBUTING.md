# Contributing to BubbleCore

Thank you for your interest in contributing to BubbleCore!

## Scope Boundaries (v0.1)
- BubbleCore is a **CSS-first UI library and token specification** with zero required runtime JavaScript dependencies.
- Keep pull requests focused on CSS primitives, tokens, accessibility, documentation, or the self-contained playground.
- Framework adapters (React, Vue, Svelte) and Tailwind plugins are out of scope for v0.1.

## Design & Engineering Rules
1. **Floating-only blur:** Do NOT apply `backdrop-filter: blur()` to inline elements (cards, inputs, selects, accordions, table rows). Restrict blur exclusively to elevated floating layers (modal, drawer, toast, popover, dropdown, header/nav).
2. **Reduced motion:** Every transition or animation must degrade cleanly under both `@media (prefers-reduced-motion: reduce)` and `[data-reduced-motion="true"]`.
3. **Nested radius math:** Preserve concentric corners (`r_outer = r_inner + padding`) using `--bc-radius-inner`, `--bc-pad`, and `--bc-radius-outer`.
4. **Cascade discipline:** Wrap new rules in the appropriate `@layer` (`bubble.reset`, `bubble.tokens`, `bubble.base`, `bubble.components`, `bubble.utilities`). Prefix custom properties with `--bc-` and classes with `.bc-`.
5. **Bundle budget:** Total minified CSS (`dist/bubblecore.css`) must remain strictly under `12 KB` gzipped.

## Local Workflow
```bash
pnpm install
pnpm lint
pnpm build
```

Open `playground/index.html` after running `pnpm build` to verify Light, Dark, Auto, Damped, Buoyant, and Reduced Motion states.
