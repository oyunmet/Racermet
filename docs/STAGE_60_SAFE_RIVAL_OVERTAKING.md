# Stage 60 — Safer Rival Overtaking

## Changes
- Deduplicated left/right passing lanes when track-edge clamping makes both candidates the same lane.
- Treats a nearby rival in a candidate lane as a hard obstruction, including cars approaching from behind within the defined traffic window.
- When both passing lanes are blocked, the AI holds its current line and reduces its target speed instead of steering into occupied traffic.
- Preserves the existing smooth lane interpolation and overtaking cooldown.

## Validation
- JavaScript syntax compilation check passed for `src/game/Rival.js` after removing module import/export declarations.
- No browser, race simulation, mobile-device, or production build test was performed.
