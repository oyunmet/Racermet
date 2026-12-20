# Stage 32 — Vehicle silhouette refinement

## Changes
- Replaced the distant-car LOD proxy's rectangular body with a beveled extruded side profile.
- Replaced the rectangular cabin with a sloped windshield and fastback roof profile.
- Kept the existing wheels, bumpers, grille, lamps, rear diffuser and wing, so the proxy remains a single low-draw-call group.
- The change affects only the distant proxy representation; the source GLB vehicle meshes and their material/paint handling remain intact.

## Validation
- JavaScript syntax and focused source assertions passed.
- No external model was downloaded or represented as a newly authored GLB.
- Full browser build and device visual/FPS testing were not available in this session.
