# Stage 85 — Native GT Sports Sedan GLB Replacement

## Why
The original sports-sedan GLB was a very small, low-poly asset with one shared colormap material and compressed geometry. Material-only tuning could not give it a distinct body silhouette or separate glazing and wheel surfaces.

## Replacement
Replaced `public/models/cars/sedan-sports.glb` with a newly authored, self-contained glTF 2.0 binary asset:
- Sculpted multi-station GT body shell and separate fastback glasshouse.
- Separate carbon front splitter and rear diffuser.
- Independent front/rear LED lamp meshes.
- Four named wheel pivot nodes (front/back and left/right) retained for runtime steering/rotation integration.
- Separate tyre, alloy rim, and hub meshes for each wheel.
- Six physically distinct PBR materials, including clearcoat paint.

No third-party model or texture was copied; the geometry is procedurally authored for this project.

## Validation and limits
- GLB header, version, declared byte length, JSON chunk and node/mesh structure were checked after upload.
- The asset is standalone glTF 2.0 and does not rely on meshopt compression.
- This first replacement targets `sedan-sports.glb` only; the other five vehicle assets remain unchanged.
- The new mesh has 20 mesh definitions and approximately 1,500 triangles before runtime wheel and aero details.
- No browser rendering, in-game visual inspection, or mobile-device test has been performed yet.
- Vercel currently reports a build-rate-limit failure; GitHub Actions was queued at the time of the commit.
