# Stages 96–97 — High-detail vehicle and environment GLBs

## Stage 96 — City architecture and vegetation
Three production-path environment assets were replaced with original glTF 2.0 geometry:
- `public/models/city/building-small-a.glb`: limestone residential mid-rise, recessed window bays, bronze mullions, balcony slabs/guards, entry canopy and roof penthouse. 149 mesh parts, 5 PBR materials.
- `public/models/city/building-small-b.glb`: blue-glass office tower with curtain-wall ribbons, repeated aluminium mullions, structural corners, podium, lobby and rooftop mechanical crown. 207 mesh parts, 5 PBR materials.
- `public/models/city/grass-trees-tall.glb`: trunk, branches and layered canopy clusters with differentiated foliage materials. 10 mesh parts, 4 PBR materials.

Commits: `e36e7ec6213fb5352da0d44fb745467773eedefc`, `7b6a005d9005919b43ee0ba1c5a4a4639831f038`, `cecca2e23e6bd02cf6812f5dc655bbf1b2918611`.

## Stage 97 — Formula Apex native GLB
Replaced `public/models/cars/race.glb` with an original Formula chassis: tapered nose, carbon monocoque, sidepods, cockpit/halo, front and rear wings, diffuser strakes, suspension pieces, slick tyres, rotors, split spokes and calipers. Mesh geometry includes explicit position and normal attributes and PBR material separation.

Asset commit: `831daedf8c5c9cb680d7f2750b3259ab2a645562`.
Wheel child-node hierarchy correction: `a2ab104c4dada94cf50cca96f9dbc10dd6697997`. Four named wheel pivots each own 27 child parts.

## Verification and limitations
All four final assets were fetched back from GitHub. GLB v2 headers, declared byte lengths, JSON chunks, normal attributes and wheel-node references were inspected. No browser/in-game render or mobile performance run was performed; no visual claim is made from structural checks alone.
