# Stage 84 — Pedestrian Bridge Structural Detail

## Changes
- Added twin longitudinal steel girders and repeated cross members under the pedestrian bridge deck.
- Added regularly spaced vertical balusters and a mid-height rail to both bridge sides.
- Kept the existing deck, outer handrails, support legs, stair access, and lighting.
- Uses instanced geometry for repeated structural members to limit draw-call growth.
- Corrected the shared transform helper initialization order before finalizing the change.

## Validation
- JavaScript syntax check passed after stripping module import/export declarations.
- No browser render, visual collision/clearance inspection, or mobile performance test was run.
