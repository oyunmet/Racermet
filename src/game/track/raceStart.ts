import type { VehicleTuning } from "../vehicleMotion";
import { createVehicleMotion } from "../vehicleMotion";
import type { SplineTrack } from "./splineTrack";
import { sampleTrackAtDistance } from "./splineTrack";

export const RACE_GRID_ROW_SPACING_M = 8;
export const RACE_GRID_COLUMN_OFFSET_M = 2.4;
export const PLAYER_GRID_DISTANCE_M = -32.5;
export const PLAYER_GRID_LATERAL_OFFSET_M = RACE_GRID_COLUMN_OFFSET_M;

export function createInitialTrackMotion(
  tuning: Partial<VehicleTuning>,
  track: SplineTrack,
) {
  const motion = createVehicleMotion(tuning);
  const start = sampleTrackAtDistance(track, PLAYER_GRID_DISTANCE_M);
  motion.distanceAlongTrack = PLAYER_GRID_DISTANCE_M;
  motion.lateralOffset = PLAYER_GRID_LATERAL_OFFSET_M;
  motion.trackProgress =
    ((PLAYER_GRID_DISTANCE_M % track.length) + track.length) % track.length / track.length;
  motion.x = start.x + start.normalX * PLAYER_GRID_LATERAL_OFFSET_M;
  motion.z = start.z + start.normalZ * PLAYER_GRID_LATERAL_OFFSET_M;
  motion.heading = start.heading;
  motion.trackElevation = start.elevation;
  motion.trackPitchRadians = start.slopeRadians;
  return motion;
}
