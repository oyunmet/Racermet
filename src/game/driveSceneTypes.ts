import type { MutableRefObject } from "react";
import type { SplineTrack } from "./track/splineTrack";
import type { RaceFieldState } from "./ai/raceField";
import type { DriveControls, DriveCameraMode, VehicleMotionState } from "./vehicleMotion";
import type { VehicleProfile } from "../data/vehicles";
import type { RegionEnvironmentProfile, TrackConditions } from "./track/environment";
import type { RaceModeRuntime } from "./modes/raceModeEngine";

export type DriveSceneProps = {
  motionRef: MutableRefObject<VehicleMotionState>;
  controlsRef: MutableRefObject<DriveControls>;
  raceFieldRef: MutableRefObject<RaceFieldState>;
  modeRuntimeRef: MutableRefObject<RaceModeRuntime>;
  cameraMode: DriveCameraMode;
  track: SplineTrack;
  raceActive: boolean;
  vehicle: VehicleProfile;
  region: RegionEnvironmentProfile;
  conditions: TrackConditions;
};
