# Stages 94–95 — Sedan and commercial van GLB replacements

## Stage 94 — Executive sport sedan
Replaced `public/models/cars/sedan.glb` with original procedural GLB geometry featuring a longer executive-sedan wheelbase, four-door fastback cabin, front grille, bonnet ridge, trunk lip, full-width rear lighting, side skirts, door handles, fender vents and distinct multi-spoke wheel hardware.

Commit: `e131330e7fca4fbec7807a16f13a1270d4b43c01`.

## Stage 95 — Commercial cab-forward van
Replaced `public/models/cars/van.glb` with a purpose-shaped commercial van: tall cargo body, cab-forward windshield, sliding-door seams, side glazing, rear cargo doors, roof rails/ribs, utility step, bumpers, marker lights and reinforced steel wheel details.

Commit: `959fd0311a38786e07f696074cf79fbe1fed6f83`.

## Validation and limitations
- Both assets were fetched back from GitHub and their GLB v2 headers and JSON chunks parsed.
- Four wheel pivot nodes and material references were checked in each file.
- No in-game/browser visual render, mobile performance check or production build was available. Structural validation does not establish visual fit.
