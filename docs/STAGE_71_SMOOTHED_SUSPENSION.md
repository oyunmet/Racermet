# Stage 71 — Smoothed Suspension Travel and GLB Wheel Side Metadata

## Change
- Imported GLB wheel pivots now retain their left/right side from the transformed wheel position; procedural fallback wheels use their authored side.
- Suspension travel uses the explicit side metadata, avoiding reliance on a nested GLB pivot's local X coordinate.
- Wheel compression/extension eases toward its target with a frame-delta-based response instead of snapping instantly.
- The original wheel pivot position remains cached and is restored before each visual offset, preventing cumulative drift.

## Validation
- AssetManager.js, wheels.js, and Engine.js passed JavaScript syntax checks after removing ES module import/export wrappers.
- No full production build, running-scene GLB inspection, browser race simulation, or physical-device test was performed.
