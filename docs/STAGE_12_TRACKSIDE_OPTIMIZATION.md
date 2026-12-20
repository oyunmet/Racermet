# Stage 12 — Trackside Signage Draw-Call Optimization

## Changes

- Reworked `Track._buildSponsors()` to batch sponsor boards by their existing banner texture.
- Replaced individual board meshes with six `THREE.InstancedMesh` batches (one per banner design).
- Preserved the existing banner artwork, spacing, dimensions, side assignment, world positions, and rotations.
- Enabled frustum culling on each batch.

## Expected impact

The track previously created an individual mesh for each roadside sponsor board. The new implementation submits at most six instanced batches for those boards, regardless of how many repeats the track contains. This reduces CPU-side scene traversal and draw-call overhead while retaining the same signage layout.

## Validation

- `Track.js` parsed successfully after removing ES module import/export syntax for a static syntax check.
- Source checks confirmed six texture batches, per-instance transforms, preserved placement offset, and instance matrix uploads.
- No Vite production build, browser visual comparison, GPU draw-call capture, or Android FPS test was run.
