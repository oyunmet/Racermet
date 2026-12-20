# Stage 71 — Brake rotor and tire sidewall detail

- Added instanced ventilation holes to both visible faces of each fallback brake rotor.
- Added a subtle molded sidewall ring around each tire.
- Reused wheel-local geometry/materials across the four wheel faces where practical; no new package or external asset was introduced.
- Existing steering, suspension, and wheel-spin pivots are preserved.

Validation: `AssetManager.js` passed a JavaScript syntax check after stripping its ES module import/export wrappers. No browser render, device test, production build, or Vercel deployment was performed.
