# Stage 85 — Roadside LED Instance Count Fix

## Changes
- Fixed the roadside lamp LED emitter batch in `src/game/Environment.js`.
- Each lamp creates twelve diode instances, but the shared mesh setup loop previously overwrote the diode count with the number of lamps.
- The diode batch now retains `lampCount * 12` instances and is explicitly configured without shadows, which is appropriate for the small emissive lens details.
- Pole, arm, housing, and lens instance counts remain one per lamp.

## Validation
- JavaScript syntax check passed after stripping module import/export declarations.
- This corrects an instance-count bug found during source inspection; actual night-scene appearance has not been visually verified.
