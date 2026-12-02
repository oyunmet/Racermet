import type { MutableRefObject } from "react";
import type { SplineTrack } from "./track/splineTrack";
import type { RaceFieldState } from "./ai/raceField";
import type { DriveControls, DriveCameraMode, VehicleMotionState } from "./vehicleMotion";
import type { VehicleProfile } from "../data/vehicles";
import type { RegionEnvironmentProfile, TrackConditions } from "./track/environment";
import type { RaceModeRuntime } from "./modes/raceModeEngine";
import type { GraphicsQualityMode, GraphicsQualityTier } from "./performanceQuality";

export type PhotoCameraPose = {
  zoom: number;
  height: number;
  side: number;
  lookAhead: number;
};

export type PhotoFilter = "natural" | "warm" | "cool" | "noir";
export type TrackEventDecoration = "bayram" | "national" | null;

export type DriveSceneProps = {
  motionRef: MutableRefObject<VehicleMotionState>;
  controlsRef: MutableRefObject<DriveControls>;
  raceFieldRef: MutableRefObject<RaceFieldState>;
  modeRuntimeRef: MutableRefObject<RaceModeRuntime>;
  cameraMode: DriveCameraMode;
  photoCamera: PhotoCameraPose;
  track: SplineTrack;
  raceActive: boolean;
  vehicle: VehicleProfile;
  region: RegionEnvironmentProfile;
  conditions: TrackConditions;
  eventDecoration: TrackEventDecoration;
  graphicsQualityMode: GraphicsQualityMode;
  graphicsQualityTier: GraphicsQualityTier;
  onGraphicsQualityChange: (quality: GraphicsQualityTier) => void;
};
