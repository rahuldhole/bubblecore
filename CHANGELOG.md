# Changelog

All notable changes to BubbleCore will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-24

### Added
- Explicit CSS `@layer` cascade (`bubble.reset`, `bubble.tokens`, `bubble.base`, `bubble.components`, `bubble.utilities`).
- Semantic Light, Dark, and Auto theme tokens (`--bc-*`), nested radius math, specular rim highlights, and floating-only blur tiers.
- Dual physics profiles via `data-physics="damped"` (default) and `data-physics="buoyant"`.
- Full reduced-motion support via `@media (prefers-reduced-motion: reduce)` and `[data-reduced-motion="true"]`.
- 10 core CSS components: Button, Card, Accordion, Input/Select, Segmented Control, Switch, Slider, Modal, Meniscus Drawer, and Toast.
- Self-contained interactive playground (`playground/index.html`).
- Automated Lightning CSS build with `< 12 KB` gzipped bundle budget check, Stylelint config, and GitHub Actions workflows for CI and GitHub Pages.
