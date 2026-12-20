# Stage 72 — GLB body paint clearcoat upgrade

## Audit
- Audited all six files in `public/models/cars/` by reading their GLB JSON chunks.
- The models contain approximately 1,288–1,424 triangles each, 3–4 meshes, 3–4 primitives, and one shared `colormap` material; wheel pivots are named consistently.
- This confirms that the existing assets are very lightweight and have limited material separation. They need a future geometry/material authoring pass rather than cosmetic-only claims.

## Change
- In `AssetManager.tuneGlbCarMaterial`, explicitly body-labelled GLB materials are upgraded from `MeshStandardMaterial` to `MeshPhysicalMaterial`.
- `copy()` preserves the source material's base color, texture maps, UV-related settings, and PBR values; clearcoat is then enabled for a more convincing automotive paint response.
- The change is restricted to body-labelled materials, leaving separately labelled rubber, glass, metal, and light materials on their specialized paths.

## Validation
- `AssetManager.js` passed a JavaScript syntax check after stripping ES module wrappers.
- No browser render, device test, full production build, or Vercel deployment was performed.
