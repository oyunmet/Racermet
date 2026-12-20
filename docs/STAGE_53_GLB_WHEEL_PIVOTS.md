# Stage 53 — GLB Wheel Pivot Animation

## Applied
- Changed GLB wheel discovery to select the highest named wheel/tire/tyre pivot in each wheel hierarchy.
- Child tyre, rim, brake, and detail meshes are no longer independently registered when a named wheel parent exists.
- Front/rear classification now checks the selected pivot and its ancestor names before falling back to normalized model position.
- Preserved local-axis steering/spin handling and the existing updateWheels API.

## Validation
- src/game/AssetManager.js JavaScript syntax: passed
- src/game/wheels.js JavaScript syntax: passed
- src/game/Engine.js JavaScript syntax: passed
- src/game/Track.js JavaScript syntax: passed
- src/game/Environment.js JavaScript syntax: passed
- No representative GLB asset hierarchy was loaded in a browser, and no visual steering/spin or production build test was run.
