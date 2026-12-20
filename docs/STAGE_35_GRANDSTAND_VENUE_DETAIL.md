# Stage 35 — Grandstand venue detail

## Changes
- `src/game/Environment.js`
  - Grandstand seating now uses alternating blocks of APEX blue, teal, red, gold and graphite rather than a single uniform seat color.
  - Seat backs share their row's color for a coherent stadium section treatment.
  - Added instanced side/perimeter rails and vertical support posts to improve the venue silhouette and make the spectator area feel enclosed.
  - Crowd body/head instancing remains unchanged.

## Performance
- Seats, seat backs, rails and posts use InstancedMesh; no per-seat or per-post scene objects were added.
- No dependencies, external models, or network assets added.

## Validation
- JavaScript syntax check passed for `Environment.js`.
- Source assertions confirmed per-seat color assignment, seat-back colors, instanced rail geometry, and bounded instance counts.
- Browser rendering, Vite production build, and device FPS checks were not run in this session.
