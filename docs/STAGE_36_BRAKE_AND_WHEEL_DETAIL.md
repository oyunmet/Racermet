# Stage 36 — Brake hardware and wheel-face detail

## Changes
- `src/game/AssetManager.js`
  - Added metallic brake rotor discs behind both wheel faces on the procedural fallback car.
  - Added red performance brake calipers.
  - Replaced the simple rim ring as the only visible wheel-face detail with ten radial spokes per side.
  - Spokes are InstancedMesh batches attached to each animated wheel group, so they rotate and steer with the wheel.

## Performance and compatibility
- No external asset or package added.
- Spokes use instancing; wheel groups and existing wheel animation data are preserved.
- Existing GLB cars are not modified by this fallback-only wheel detail pass.

## Validation
- JavaScript syntax checks passed for `AssetManager.js` and `Environment.js`.
- Targeted source checks confirmed rotor, caliper and instanced spoke creation.
- Browser rendering, Vite production build, and physical-device performance tests were not run.
