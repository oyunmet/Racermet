# Stage 33 — In-game vehicle, circuit and city visual upgrade

## Implemented in the game source
- `src/game/AssetManager.js`
  - Loaded GLB vehicles now receive a restrained shared aero-detail group: front splitter, side skirts, rear diffuser fins, wing supports/wing and hood vents.
  - The fallback GT vehicle no longer uses a large rectangular body and roof block. It uses beveled extruded body and sloped glasshouse profiles.
  - Existing GLB source materials, paint selection, wheel discovery, lights and high/low LOD switching are preserved.
- `src/game/Track.js`
  - Added blue/white diagonal painted runoff bands on both concrete shoulders, inside the existing shoulder width.
  - The bands use one small repeating canvas texture and two existing ribbon meshes; no external textures or packages.
- `src/game/Environment.js`
  - Replaced the toy-like cone roof on procedural neighborhood houses with a low flat rooftop slab.
  - Added instanced track-facing balcony slabs and metal rails, batched by city cell to keep draw-call growth bounded.
  - Balcony transforms follow each building's road-facing rotation.

## Performance / compatibility
- No new dependency, remote asset, or network request was added.
- Vehicle details are static geometry; no per-frame update loop was added.
- Apartment balconies are instanced per city cell, not separate scene objects per component.
- Existing quality-tier house counts, GLB building placements, touch input, race systems and music remain unchanged.

## Validation
- JavaScript syntax checks and targeted source assertions passed for all three changed modules.
- Full Vite/browser build and real-device visual/FPS tests were not available in this session and are not claimed as passed.
- The repository's existing GLB assets are retained. This stage improves their in-game presentation and the procedural fallback; it does not claim to replace them with newly authored high-poly binary GLB files.
