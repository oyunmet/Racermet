# Stage 11 — Environment Quality Tiers

This stage makes environment particle and fallback-foliage density follow the same resolved `qualityTier` used by the environment shadow budget.

## Changes

- Sky stars: 420 (low), 850 (medium), 1,400 (high).
- Clouds: 10 (low), 16 (medium), 22 (high).
- Rain particles: 700 (low), 1,300 (medium), 2,200 (high).
- Procedural fallback trees: 90 (low), 140 (medium), 190 (high).
- Fallback tree leaf meshes cast shadows only on the high tier.

## Why

Previously, stars, clouds and rain used a mixture of the raw settings value and viewport width. A tablet in landscape could therefore receive desktop-sized effect counts even though the environment had already resolved to the low-power tier based on its device class. The fallback tree path also used a fixed count and always cast leaf shadows.

Using one resolved tier makes these costs predictable and avoids unnecessary particle and shadow work on mobile devices.

## Validation

- `Environment.js` parsed successfully after removing its ES module import/export syntax for a static syntax check.
- Source checks confirmed all five tier-dependent settings.
- No Vite production build, browser runtime, GPU profiling, or Android tablet FPS test was run as part of this stage.
