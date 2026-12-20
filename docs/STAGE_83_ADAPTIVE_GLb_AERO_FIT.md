# Stage 83 — Adaptive GLB Aero Fit

## Change
The shared aero-detail group is now fitted to the actual loaded GLB bounds instead of assuming every vehicle has identical width, height, and length.

- `prepareCar` passes the normalized high-detail GLB root into `addCarAeroDetails`.
- The helper measures the model with `THREE.Box3`.
- The detail group is scaled independently on X/Y/Z and positioned at the model bounds center and ground plane.
- Fit ratios are clamped to avoid extreme geometry scaling on unusual source models.
- Existing aero meshes, materials, and detail construction are retained.

## Validation
- JavaScript syntax parse passed after stripping module imports/exports.
- This is a geometry-placement correction, not a replacement of the source GLB meshes.
- In-game visual alignment has not yet been verified in a browser or on a mobile device.
- CI and deployment status must be checked against the resulting commit.
