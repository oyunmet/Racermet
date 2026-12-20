# Stage 76 — Hatch Sport model-specific accents

## Change
- Added a dedicated detail pass to the loaded `hatchback-sports` high-detail GLB root.
- Added a compact roof spoiler with supports, measured-width side sill accents, a rear lower valance with four diffuser strakes, a hatch wiper and a high-mounted brake-light strip.
- All placements and dimensions are derived from that model's bounding box; other models do not receive this hatchback-specific pass.

## Validation
- `AssetManager.js` passed a JavaScript syntax parse after stripping module imports/exports.
- Code committed to `main`.
- No visual render or model-intersection inspection has been performed; fit must be checked in-game.
