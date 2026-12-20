# Stage 62 — Speed-sensitive chassis load feedback

## Changes
- Added a normalized brake-pedal intensity value to the player physics state.
- Chassis nose-dive now scales with brake input and vehicle speed instead of using a single fixed pitch.
- Acceleration pitch also scales with speed, keeping low-speed body movement restrained.
- Existing steering roll, brake lights, wheel animation, and control inputs remain intact.

## Validation
- JavaScript syntax compilation checks passed for `src/game/CarPhysics.js` and `src/game/Engine.js` after stripping module imports/exports.
- No browser/in-game handling test, mobile-device test, full production build, or Vercel deployment was run for this stage.
