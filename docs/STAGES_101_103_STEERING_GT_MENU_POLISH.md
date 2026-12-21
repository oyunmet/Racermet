# Stage 101–103: Steering, GT bodywork and cinematic front end

## Steering direction and response
- Corrected the steering yaw sign so the input contract is consistent: left input turns left and right input turns right.
- Increased front wheel steering presentation from 0.42 to 0.62 radians at full input.
- Added a low-pass visual lateral-load signal for chassis roll and wheel suspension offsets. The simulation still uses the original physics signal; only visual response is filtered to reduce high-frequency vibration.

## GT Race Pro bodywork
- Added rounded wheel-arch lips derived from the real GLB wheel-pivot positions and wheel bounds.
- Added continuous side-shoulder and hood crease curves to give the bodywork stronger surface definition.
- Kept the original GLB, materials, wheel pivots, and existing aero components.

## Intro and main menu
- Added animated lighting layers and stronger cinematic framing to the intro.
- Extended the intro sequence slightly to allow the new visual beats to finish.
- Added a three-panel racing collection showcase and animated background treatment to the main menu. The panels use differently cropped views of the existing approved hero artwork; they are not separate in-game vehicle renders.

## Verification
- Confirmed the updated source files and commits are present on main.
- GitHub Actions APEX quality checks were triggered for the latest commit; their final result must be read from the workflow run.
- No in-game browser/mobile visual test was performed as part of this change.
