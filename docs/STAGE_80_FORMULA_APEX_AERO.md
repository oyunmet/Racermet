# Stage 80 — Formula Apex open-wheel aero

## Change
- Added a Formula Apex-only detail pass to the loaded high-detail `race.glb` root.
- Added a three-element front wing with endplates, elevated rear wing with uprights and endplates, cockpit protection hoop and brace, central floor strake, and sidepod accents.
- Dimensions are derived from the Formula model's bounds; the closed-cockpit vehicles and Futurist are not modified by this pass.

## Validation
- `AssetManager.js` passed a JavaScript syntax parse after stripping module imports/exports.
- Code committed to `main`.
- Geometry has not yet been visually checked against the Formula GLB; fit and cockpit alignment remain to be validated in-game.
