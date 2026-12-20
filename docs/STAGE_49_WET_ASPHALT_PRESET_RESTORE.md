# Stage 49 — Wet Asphalt and Dry-Preset Restoration

## Applied
- Increased wet-road reflectivity by lowering asphalt roughness while rain is enabled.
- Reduced bump relief slightly in wet conditions for a smoother water-sheened highlight.
- Restored dry asphalt to its authored roughness and bump scale when rain is disabled.
- Corrected dry road tint restoration so day, sunset, and night presets each recover their own road color instead of mapping sunset to night.
- Kept the existing rain toggle and road material; no new dependencies or per-frame work.

## Validation
- src/game/Track.js JavaScript syntax: passed
- src/game/Environment.js JavaScript syntax: passed
- src/game/AssetManager.js JavaScript syntax: passed
- src/game/AudioEngine.js JavaScript syntax: passed
- src/game/Engine.js JavaScript syntax: passed
- src/game/CarPhysics.js JavaScript syntax: passed
- No live weather/preset switching, browser visual inspection, production build, or mobile performance test was run.
