# Stage 63 — Cumulative rival traffic distance

## Change
- Rival traffic checks now consistently use cumulative race progress (`totalDist`).
- Removed circular wraparound from blocker detection so a rival that is actually behind the current car cannot be misclassified as a car almost one full race ahead.
- Kept negative relative gaps in lane-change safety scoring, preserving nearby cars behind as hazards when selecting an overtaking lane.

## Validation
- JavaScript syntax check passed after stripping module imports/exports.
- No browser race simulation, mobile-device test, full production build, or Vercel deployment was run as part of this change.
