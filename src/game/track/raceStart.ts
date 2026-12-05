import type { VehicleTuning } from "../vehicleMotion";
import { createVehicleMotion } from "../vehicleMotion";
import type { SplineTrack } from "./splineTrack";
import { sampleTrackAtDistance } from "./splineTrack";

export const RACE_GRID_ROW_SPACING_M = 10;
export const RACE_GRID_COLUMN_OFFSET_M = 2.4;
export const PLAYER_GRID_DISTANCE_M = -RACE_GRID_ROW_SPACING_M * 4;
export const PLAYER_GRID_LATERAL_OFFSET_M = RACE_GRID_COLUMN_OFFSET_M;

export function createInitialTrackMotion(
  tuning: Partial<VehicleTuning>,
  track: SplineTrack,
  aiRacerCount = 7,
) {
  const motion = createVehicleMotion(tuning);
  const safeAiRacerCount = Number.isFinite(aiRacerCount)
    ? Math.max(0, Math.floor(aiRacerCount))
    : 0;
  const playerGridRow = Math.floor(safeAiRacerCount / 2);
  const playerGridSide: -1 | 1 = safeAiRacerCount % 2 === 0 ? -1 : 1;
  const gridDistance = -RACE_GRID_ROW_SPACING_M * (playerGridRow + 1);
  const gridOffset = playerGridSide * RACE_GRID_COLUMN_OFFSET_M;
  const start = sampleTrackAtDistance(track, gridDistance);
  motion.distanceAlongTrack = gridDistance;
  motion.lateralOffset = gridOffset;
  motion.trackProgress =
    ((gridDistance % track.length) + track.length) % track.length / track.length;
  motion.x = start.x + start.normalX * gridOffset;
  motion.z = start.z + start.normalZ * gridOffset;
  motion.heading = start.heading;
  motion.trackElevation = start.elevation;
  motion.trackPitchRadians = start.slopeRadians;
  return motion;
}
