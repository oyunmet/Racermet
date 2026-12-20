# Stage 73 — GLB wheel hardware

## Change
- Added a wheel-detail pass to the loaded GLB scene after the four named wheel pivots are discovered.
- The pass attaches brake discs, metallic five-spoke rim hardware, hub caps and red calipers to each model's actual wheel pivot.
- Detail groups inherit each wheel pivot's world orientation and are converted into the normalized car-root coordinate space, so existing wheel steering/rotation animation continues to drive them.
- The geometry is generated per loaded car instance and is part of the visible high-detail GLB scene, not limited to the distant LOD proxy.

## Validation
- AssetManager.js passed a JavaScript syntax parse after stripping module import/export declarations.
- The change was committed to main.
- No browser render, visual screenshot, race simulation, device test, full production build, or successful Vercel deployment is claimed. The new parts still require in-game visual inspection for fit and alignment.
