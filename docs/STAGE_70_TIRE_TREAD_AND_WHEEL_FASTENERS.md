# Stage 70 — Tire tread and wheel fasteners

- Added 28 instanced tread blocks to each fallback tire for a more legible rubber contact surface.
- Added five metallic wheel fasteners on each wheel face.
- Used instancing for both additions to keep the visual detail grouped into low draw-call overhead.
- Existing wheel pivots and spin animation remain unchanged.

Validation: `AssetManager.js` passed a JavaScript syntax check after stripping its ES module import/export wrappers. No browser render, device test, production build, or Vercel deployment was performed.
