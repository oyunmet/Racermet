# Stage 74 — Adaptive GLB cabin glazing

## Change
- Added a dedicated 3D glazing shell to the actual loaded GLB scene for the closed-cockpit models: GT Race Pro, Hatch Sport, Sedan LX, Van Custom and Fütürist.
- The Formula Apex open-wheel model is intentionally excluded so it does not receive an incorrect enclosed cabin.
- The shell dimensions are derived from each normalized model's own bounds, with curved front/rear transitions, a separate physical glass material, clearcoat and controlled transparency.
- The geometry is attached to the high-detail GLB root, not the distant LOD proxy.

## Validation
- AssetManager.js passed a JavaScript syntax parse after removing module imports/exports.
- Code committed to main.
- Visual fit, browser render, race simulation, mobile device test, full production build and Vercel deployment have not been verified. Check the glass shell against each model in-game; its adaptive bounds may need model-specific tuning.
