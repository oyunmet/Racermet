# Stage 86 — GLB wheel hardware refinement

## Changes
- Expanded each detected GLB wheel's runtime hardware from five to ten alloy spokes per face.
- Added a 32-segment ventilated brake rotor, twelve visible cooling perforations, five fasteners, metallic hub and red performance caliper.
- Kept the details attached to the model's wheel coordinate frame and scaled them against the normalized vehicle root.
- Reused shared geometries and materials within each wheel-detail pass to limit allocation overhead.

## Validation
- JavaScript source passed a syntax parse after removing module import/export declarations.
- This is a source-level validation only. No browser render, device test, full production build or visual fit check was available in this stage.
- Existing dependency-lock inconsistency remains a separate CI blocker; this stage does not modify dependencies.
