# APEX Stage 9 — mobile environment quality

## Quality-tier consistency
The environment now uses the same resolved quality tier for its directional shadow map and static environment shadow flags.

| Tier | Directional shadow map | Building/tree shadow casting | Street-light shadow casting | Pedestrian shadow casting |
| --- | ---: | --- | --- | --- |
| Low | 512 × 512 | Disabled | Disabled | Disabled |
| Medium | 1024 × 1024 | Enabled | Disabled | Disabled |
| High | 2048 × 2048 | Enabled | Enabled | Enabled |

This avoids a wide Android tablet accidentally receiving a 2048 shadow map merely because its landscape viewport exceeds a desktop-width threshold.

## Preserved rendering
- GLB architecture, tree assets, material maps, and city-cell distance culling remain unchanged.
- Pedestrian counts continue to scale by quality tier (48 low, 72 medium, 96 high).
- Road geometry, collision barriers, track clearances, and vehicle physics are untouched.

## Verification
- Source-level JavaScript syntax parsing passed for Environment.js after the update.
- The selected tier is used consistently for shadow map size and static shadow flags.
- No Vite build, GPU frame capture, browser visual review, or Android FPS measurement was run in this environment.
