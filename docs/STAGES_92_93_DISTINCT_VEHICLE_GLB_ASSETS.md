# Stages 92–93 — Distinct original vehicle GLBs

## Stage 92: future hypercar
Replaced `public/models/cars/race-future.glb` with original authored glTF geometry: a low monocoque body, teardrop canopy, carbon splitter and diffuser, aero side blades, active rear wing, cyan LED signatures and four articulated wheel pivots. The wheel assemblies contain slick tyres, alloy barrels, rim lips, brake rotors, split spokes and calipers. Seven PBR materials separate the major surface types.

Code/asset commit: `fa6683f022fde51fb590ad288394c82f82426ab1`.

## Stage 93: sport hatchback
Replaced `public/models/cars/hatchback-sports.glb` with a separate compact five-door sport hatchback shape: shorter roofline, upright rear hatch, distinct front and rear body profiles, roof spoiler, side skirts, wheel-arch accents, front grille and separate LED signatures. Its wheel assemblies have their own pivots, alloy barrels, five-spoke faces and brake hardware. Seven PBR materials separate body paint, carbon, glass, alloy, rubber and lighting.

Code/asset commit: `2c084cf170c0ccc8a8f12d2e80faff7df41adeee`.

## Validation and limits
- Both uploaded files were fetched back from GitHub and their GLB v2 headers and JSON chunks parsed.
- Four wheel pivot names were verified in each asset.
- Mesh/material references were checked.
- No runtime browser screenshot, in-game visual fit, mobile performance test or production build was available in this session. Do not interpret structural validation as proof of final visual quality.
