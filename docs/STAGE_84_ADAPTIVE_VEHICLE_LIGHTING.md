# Stage 84 — Adaptive Vehicle Lighting

## Change
- High-detail GLB bounds are now passed into the shared vehicle-light builder.
- Headlights and taillights use the actual vehicle length, width, and vertical bounds for placement.
- Glow sprite size is scaled within conservative limits based on vehicle width.
- The rear center brake strip follows the computed lamp height and rear boundary.

## Validation
- JavaScript syntax parse passed after stripping module imports/exports.
- No source GLB geometry was replaced; this is a runtime lighting-placement correction.
- Browser rendering and mobile-device appearance have not yet been visually verified.
