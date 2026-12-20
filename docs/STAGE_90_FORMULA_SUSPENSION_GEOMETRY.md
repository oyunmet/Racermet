# Stage 90 — Formula open-wheel suspension geometry

## Changes
- Added three visible suspension links for each detected Formula wheel pivot.
- Links are dimensioned from the loaded model's bounds and wheel positions instead of fixed world coordinates.
- Uses metallic wishbone rods plus darker pushrod-style links, with geometry aligned between chassis anchors and wheel hubs.
- The Formula-only guard keeps the suspension overlay off the closed-wheel cars.

## Validation
- JavaScript source passed syntax parsing after removing module imports/exports.
- Formula wheel pivots were confirmed in the GLB asset audit (front-left, front-right, back-left, back-right).
- No browser render or device test was performed; suspension placement still requires visual inspection in-game.
