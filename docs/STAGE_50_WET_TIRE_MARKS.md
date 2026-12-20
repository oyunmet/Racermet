# Stage 50 — Wet-Surface Tire Mark Response

## Applied
- Added an Effects.setWetSurface method to tune tire-mark color and opacity for wet asphalt.
- RaceEngine initializes the mark appearance from the starting rain setting.
- Runtime rain setting changes update tire marks together with the existing wet-road material and rain effects.
- No extra geometry, frame-loop work, or dependencies were added.

## Validation
- src/game/Effects.js JavaScript syntax: passed
- src/game/Engine.js JavaScript syntax: passed
- src/game/Environment.js JavaScript syntax: passed
- src/game/Track.js JavaScript syntax: passed
- No live gameplay check, browser rendering, production build, or mobile profiling was run.
