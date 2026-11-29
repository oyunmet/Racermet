import type { MutableRefObject } from "react";
import type { SplineTrack } from "./track/splineTrack";
import type { RaceFieldState } from "./ai/raceField";
import type { DriveControls, DriveCameraMode, VehicleMotionState } from "./vehicleMotion";

export type DriveSceneProps = {
  motionRef: MutableRefObject<VehicleMotionState>;
  controlsRef: MutableRefObject<DriveControls>;
  raceFieldRef: MutableRefObject<RaceFieldState>;
  cameraMode: DriveCameraMode;
  track: SplineTrack;
  raceActive: boolean;
};
