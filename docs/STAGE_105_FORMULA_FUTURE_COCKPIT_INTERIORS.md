# Stage 105 — Formula and futuristic hypercar cockpit interiors

## GLB assets updated
- `public/models/cars/race.glb` — Formula Apex: carbon bucket seat cushion, sculpted backrest, head restraint, steering wheel and column, telemetry dashboard, centre display, harness detail and side bolsters.
- `public/models/cars/race-future.glb` — Fütürist: floating seat cushion, sculpted backrest, integrated headrest, steer-by-wire yoke and column, panoramic dashboard, three cyan driver displays, centre console and side bolsters.

## Runtime glass integration
Updated `src/game/AssetManager.js` so the smoked cabin glazing becomes partially transparent only on models with authored interior geometry (`sedan-sports`, `sedan`, `van`, `race-future`). The hatchback keeps its opaque glass treatment until its own cabin interior is authored. This is intended to make the new seats and dashboard visible through the canopy.

## Validation
- Re-fetched both GLBs from GitHub and checked GLB v2 magic, declared file length, JSON parsing, buffer chunk length, buffer byte length and mesh/node counts.
- Confirmed four named wheel pivots remain in both models.
- Confirmed ten Formula interior components and twelve futuristic-hypercar interior components are present in the committed scene graphs.
- Confirmed the runtime glazing patch is present in the latest `AssetManager.js`.
- A full browser render and live Vercel deployment were not verified in this environment. The latest Vercel check was still pending at the time of this report; visual fit and cabin transparency should be checked in the live garage and race scene.
