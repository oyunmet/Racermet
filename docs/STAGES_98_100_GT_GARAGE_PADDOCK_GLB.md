# Stages 98–100 — GT, pit garage and paddock environment

## Stage 98 — GT race car
Replaced `public/models/cars/sedan-sports.glb` with a new detailed GT body and wheel assembly: wide monocoque, long bonnet, rear haunches, panoramic cabin, carbon splitter, diffuser strakes, rear wing, side skirts, fender accents, vents, LED signatures, and four animated wheel pivots with tyre, barrel, brake rotor, rim lip, split spokes and calipers. Seven PBR materials; explicit position and normal attributes.

Commit: `3a1debb9d5521544eb49c51696da733a13eab0c6`.

## Stage 99 — Pit garage
Replaced `public/models/city/building-garage.glb` with a multi-bay pit garage: six service bays, recessed openings, roller shutter slats, red trim, safety bollards, roof columns, glass control room, roof slab, fascia and floodlight masts. Six PBR materials.

Commit: `b87d0bd14d1dd6346ccfab739c245d9679cbacfe`.

## Stage 100 — Paddock event tents and sponsor stage
Replaced `public/models/racing/track-tents.glb` with four modular event canopies, raised decks, aluminium posts and crossbeams, red fabric valances, counters, illuminated displays and a large LED sponsor stage. Six PBR materials.

Commit: `d8a0cccfec084a4ebbca4a228857fa35bc69f4bc`.

## Track barrier implementation
The existing `Track.js` barrier system was inspected. It already builds instanced concrete wall segments, painted strips, metal rails, support posts, reflectors and panel fasteners along both sides of the circuit. It is runtime geometry, not a GLB asset, so it was retained rather than replacing it with an unreferenced standalone file.

## Verification and limitations
Each updated GLB was fetched back from GitHub and checked for GLB v2 header, declared byte length, JSON parse, normals, and child-node references. No in-game render, browser test, mobile performance test or Vercel deployment was performed.
