# Stage 47 — Headlight-Readable Barrier Reflectors

## Applied
- Added a dedicated amber retroreflective face to each existing instanced barrier marker.
- Reflector faces sit on the outward face of the marker housing and share the same track-aligned transforms.
- Used one InstancedMesh for all reflector faces to keep draw-call overhead low.
- Existing barrier blocks, rails, marker housings, and fence geometry remain unchanged.

## Validation
- Track.js JavaScript syntax: passed
- Browser lighting inspection, production build, and mobile profiling were not performed.
