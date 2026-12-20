# Stage 89 — Remaining vehicle asset audit

## Repository inspection
Five vehicle GLBs remain in their original compact form:
| Asset | File size | glTF meshes | Nodes | Materials |
| --- | ---: | ---: | ---: | ---: |
| race.glb | 29,576 B | 3 | 6 | 1 |
| race-future.glb | 31,364 B | 3 | 6 | 1 |
| hatchback-sports.glb | 33,656 B | 3 | 6 | 1 |
| sedan.glb | 32,732 B | 3 | 6 | 1 |
| van.glb | 33,312 B | 3 | 6 | 1 |

All five are meshopt-compressed and expose four named wheel pivot nodes plus body and library-pivot nodes. They use one material each, so they lack independently authored material separation in their source GLBs.

## Implication
The shared runtime detailing improves appearance, but it does not replace the five underlying low-detail meshes. The next asset work should replace these models with purpose-built geometry while preserving the four wheel pivot names and +Z forward orientation expected by the game.

## Validation
- Read each current GLB from GitHub and parsed its GLB v2 header and JSON chunk.
- Confirmed mesh/node/material counts and wheel pivot names.
- No assets were changed in this audit stage.
