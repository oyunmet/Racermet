# Stage 70 — Load-Responsive Wheel Suspension

## Change
- Wheel pivots now receive a bounded visual suspension offset based on braking, throttle, and lateral acceleration.
- Braking compresses the front and unloads the rear; acceleration reverses that tendency.
- Cornering load compresses the outside wheel side to reinforce chassis weight transfer.
- Authored wheel pivot positions are cached once so offsets do not accumulate across frames.
- Existing wheel steering and rotation animation remain in place.

## Validation
- wheels.js and Engine.js passed JavaScript syntax checks after removing ES module import/export wrappers.
- No full production build, browser race simulation, GLB asset inspection in a running scene, or device test was performed.
