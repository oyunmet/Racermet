# Stage 31 — Road, city and driving feel pass

## Scope
This stage makes a focused visual and handling pass without adding dependencies or introducing external assets.

## Changes
- `src/game/utils.js`: asphalt canvas texture now has clearer paired racing-line rubber deposits, varied braking streaks, patch repairs and fine crack detail.
- `src/game/utils.js`: building window texture now includes subtle concrete surrounds, mullions, sills and floor-joint detail, improving the existing instanced neighborhood buildings at every quality tier.
- `src/game/Track.js`: increased asphalt bump relief slightly so the existing aggregate texture catches light more clearly.
- `src/game/CarPhysics.js`: raised the handbrake lateral-grip factor from 0.17 to 0.20, making the rear slide less abrupt and easier to catch while preserving a clear drift response.

## Performance and compatibility
- No new packages, network assets, extra scene objects, or per-frame allocations were added.
- Texture work is generated once by the existing canvas texture helpers.
- Existing GLB car loading, paint preservation, wheel animation, rival LOD and touch controls remain unchanged.

## Validation
- JavaScript syntax checks were run for the changed non-JSX modules.
- Source assertions checked that the new road/facade details and handbrake tuning are present.
- A browser/Vite build and real-device visual/FPS test were not available through the GitHub connector in this session; these are not claimed as passed.
