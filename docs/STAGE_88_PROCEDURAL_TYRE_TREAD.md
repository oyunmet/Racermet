# Stage 88 — Procedural tyre tread detailing

## Changes
- Added 48 shallow tread blocks around the crown of every detected tyre.
- Uses one shared tread geometry/material and one instanced batch per wheel.
- Each batch is parented to its wheel pivot, so tread follows steering/rotation rather than remaining fixed in vehicle space.
- The tread is intentionally shallow to avoid large silhouette changes or excessive geometry.

## Validation
- JavaScript source passed syntax parsing after module imports/exports were removed.
- No in-game render, visual fit check, full build or mobile device test was available.
- Existing dependency installation/lockfile issue remains outside this stage.
