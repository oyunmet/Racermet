# Stage 42 — Animated Spectator Gait

## Applied
- Added instanced arm and leg meshes for the roadside crowd.
- Arms and legs swing in opposite phases using the existing per-person gait phase.
- Reused one Object3D transform helper and batched limb geometry with InstancedMesh to avoid per-frame mesh allocation.
- Limb colors inherit each spectator's generated clothing color.

## Validation
- src/game/AssetManager.js JavaScript syntax: passed
- src/game/Environment.js JavaScript syntax: passed
- Browser visual inspection, production build, and device performance were not run.
