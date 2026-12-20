# Stage 65 — Surface-aware steering response

## Change
- Updated `src/game/CarPhysics.js` so steering authority reflects the current driving surface.
- Dry asphalt retains the existing steering response.
- Rain reduces steering authority by 10%; off-track surfaces reduce it by 22%.
- The adjustment is applied to yaw authority, while the existing speed-sensitive steering curve and handbrake behavior remain intact.

## Validation
- JavaScript syntax check passed after stripping module import/export declarations.
- No browser gameplay simulation, full production build, or physical-device test was run.
- Deployment status must be checked separately; a Git commit does not imply a successful Vercel deployment.
