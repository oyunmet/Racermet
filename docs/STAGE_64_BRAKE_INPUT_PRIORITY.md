# Stage 64 — Brake priority for combined inputs

## Change
- Braking now suppresses throttle when both controls are active.
- Prevents opposing acceleration and braking forces from partially cancelling each other.
- Applies consistently to keyboard and touch input because the rule is enforced in the shared vehicle physics step.

## Validation
- JavaScript syntax check passed after stripping module imports/exports.
- No browser race simulation, real-device input test, full production build, or Vercel deployment was run as part of this change.
