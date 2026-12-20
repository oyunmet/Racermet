# Stage 83 — Detailed Street Furniture

## Changes
- Reworked `_buildStreetFurniture()` in `src/game/Environment.js`.
- Added three individually instanced timber slats to each bench seat and three to each backrest.
- Added paired metal armrest uprights and rails.
- Kept the existing benches, support legs, planters, shrubs, placement checks, and quality-tier counts.
- Uses instanced batches for the new parts, so added detail is grouped into a fixed number of draw calls rather than one mesh per bench component.

## Validation
- JavaScript syntax check passed after stripping module import/export declarations.
- No browser render, visual placement inspection, or mobile performance test was run.
