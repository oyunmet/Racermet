# Stage 43 — Directional Rain Streaks

## Applied
- Replaced round rain points with short, slanted LineSegments to read as falling streaks at racing speed.
- Doubled the position buffer to store each drop's head and tail.
- Updated both endpoints in-place each frame and retained DynamicDrawUsage.
- Preserved the existing quality-tier particle counts and camera-following rain volume.

## Validation
- Environment.js JavaScript syntax: passed
- No in-browser weather inspection, production build, or device performance run was available.
