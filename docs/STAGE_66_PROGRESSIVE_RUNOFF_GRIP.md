# Stage 66 — Progressive Runoff Tire Grip

## Change
- Calculate how far the car has moved from the asphalt edge into the paved shoulder.
- Blend cornering grip progressively from the current road condition toward the runoff grip value.
- Apply the same progressive transition to braking grip.
- Preserve the existing dry, wet, and fully-off-track grip endpoints while removing the abrupt grip step at the track boundary.

## Validation
- JavaScript syntax check passed after removing the ES module import/export wrapper.
- No browser race simulation, mobile-device test, full production build, or Vercel deployment was run as part of this stage.
