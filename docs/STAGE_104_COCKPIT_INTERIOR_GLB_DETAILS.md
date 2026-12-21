# Stage 104 — Cockpit and cabin interior GLB detailing

## Updated vehicle assets
Added authored cockpit/cabin geometry to the three production car assets:
- `public/models/cars/sedan-sports.glb` — GT dashboard fascia, instrument binnacle, three display elements, centre tunnel, two bucket seats with backrests/headrests, steering column and steering wheel.
- `public/models/cars/sedan.glb` — matching executive-sedan cockpit treatment, positioned for its longer cabin and front dashboard.
- `public/models/cars/van.glb` — cab-forward dashboard, instrument binnacle, centre tunnel, two front seats, steering column and steering wheel.

## Compatibility and validation
- Kept all existing body, glass, wheel, brake, lighting and aerodynamic geometry.
- Preserved the four named wheel-pivot nodes in each model.
- Re-fetched all three committed GLBs from GitHub and checked GLB v2 magic, declared total byte length, JSON parsing, BIN chunk length, buffer byte length, mesh/node references and newly added interior nodes.
- All three files passed structural validation. No browser render, in-game visual fit, mobile performance or production deployment test was available; the interior appearance still needs runtime visual review.
