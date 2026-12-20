# Stage 87 — Wheel hardware follows steering/rotation pivots

## Change
The wheel-detail group is now parented directly to the detected GLB wheel pivot, at the pivot's local origin. Previously the hardware was placed in the vehicle root coordinate frame, which could leave the added spokes, brake rotors and calipers visually stationary when the wheel pivot rotated.

## Validation
- JavaScript source passed syntax parsing after module declarations were removed.
- No runtime/browser render or mobile device test was performed, so exact fit and animation appearance still require visual verification.
- No dependency files were changed.
