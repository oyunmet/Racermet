# Stage 82 — Curvature-Aware Rubber Racing Groove

## Changes
- Added a single continuous racing-groove ribbon to `src/game/Track.js`.
- Samples signed track curvature and shifts the groove gently toward the inside of each bend.
- Clamps lateral movement to keep the dark rubber line within the asphalt width.
- Uses one mesh and a low-opacity rough material to suggest accumulated tyre rubber without adding per-segment draw calls.
- Leaves road width, kerbs, shoulders, barriers, collision geometry, and lap/checkpoint logic unchanged.

## Validation
- JavaScript syntax check passed after stripping module import/export declarations.
- No browser render, visual placement inspection, or mobile performance test was run.
