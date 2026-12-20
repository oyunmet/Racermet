# Stage 61 — Surface-aware braking grip

## Changes
- Updated `src/game/CarPhysics.js` so braking force reflects available tire grip.
- Dry track retains the existing full braking force.
- Rain applies a restrained 14% braking-force reduction.
- Off-track runoff applies a stronger 36% reduction, matching its already-reduced lateral grip.
- Reverse acceleration remains unchanged; only forward service braking is affected.

## Validation
- JavaScript syntax compilation check passed after stripping module imports/exports.
- No browser session, race simulation, mobile-device test, full production build, or Vercel deployment was run as part of this change.
