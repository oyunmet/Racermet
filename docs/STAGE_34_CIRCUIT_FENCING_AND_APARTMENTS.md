# Stage 34 — Circuit safety fencing and apartment facade depth

## Changes
- `src/game/Track.js`
  - Added a catch-fence system behind both concrete safety walls.
  - Vertical steel posts and three horizontal cable tiers are built as instanced meshes along the complete circuit.
  - The fence is offset behind the barrier, outside the road and runoff surfaces; no individual post/cable scene objects are created.
  - Shadow casting for fence posts follows the existing low-quality setting.
- `src/game/Environment.js`
  - Taller procedural Istanbul apartments now receive two balcony levels; shorter houses keep one.
  - Balcony slabs and front/side rails remain grouped into per-city-cell instanced batches.

## Performance and compatibility
- No dependency or external asset added.
- Both additions use instancing to keep draw calls bounded.
- Existing track width, collision barriers, road boundaries, city-cell culling, mobile quality tiers, and gameplay systems are unchanged.

## Validation
- JavaScript syntax checks passed for `Track.js` and `Environment.js`.
- Targeted source assertions confirmed the safety-fence build hook, instanced cable mesh, multi-floor balcony selection, and per-cell balcony batching.
- Full Vite build, browser rendering, and physical-device FPS checks were not available and are not claimed as passed.
