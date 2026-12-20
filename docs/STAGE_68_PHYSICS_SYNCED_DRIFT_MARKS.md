# Stage 68 — Physics-Synchronized Drift Tire Marks

## Change
- Drift tire marks are emitted according to distance travelled rather than a fixed frame-time interval, keeping their spacing more consistent across frame rates and speeds.
- Mark orientation follows the car's actual velocity vector, so the visible rubber trail reflects slip direction instead of always following chassis heading.
- Mark width and smoke spread respond progressively to drift amount.
- The distance accumulator resets when the car leaves a qualifying drift, preventing stale distance from creating a burst of marks on the next drift.

## Validation
- Engine.js passed a JavaScript syntax check after removing its ES module import/export wrappers.
- This check does not replace a full application build or in-game visual/physics test.
