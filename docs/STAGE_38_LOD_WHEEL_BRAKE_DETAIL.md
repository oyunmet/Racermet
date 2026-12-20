# Stage 38 — Distant Vehicle Wheel Detail

## Applied
- Improved the distant-car LOD wheels from plain low-sided cylinders to a more readable wheel assembly.
- Added instanced brake rotors, five-spoke faces, and red calipers on both sides of all four wheels.
- Kept the added detail in three instanced batches per LOD vehicle to limit draw-call growth.
- Increased tire cylinder radial segments modestly while retaining a low-poly LOD.

## Validation
- JavaScript syntax check: passed
- Browser rendering, Vite production build, and real-device FPS were not available in this GitHub-only session.
- Vercel status is checked separately and is not implied by this commit.

## Files
- `src/game/AssetManager.js`
