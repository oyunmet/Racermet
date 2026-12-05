/**
 * TULPAR — AŞAMA 1: Araç hareket modeli ve yön sözleşmesi
 *
 * Yön sözleşmesi (kritik):
 *   - heading: dünya -Z ekseninden +X yönüne ölçülür, rif açısı.
 *   - getVehicleForwardVector(heading) = (sin(heading), -cos(heading))
 *   - Araç mesh'leri yerel -Z'e bakar; sarmalayıcı yaw = -heading.
 *
 * Bu sözleşme fizik, pist, kamera ve AI arasında paylaşılır. Bunu bozmamak
 * çok önemlidir: yoksa araç geri gider veya kamera ters yöne bakar.
 */

import { VEHICLE_PHYSICS, type SurfaceType } from "../constants/vehiclePhysics";
import type { DriveInputFrame } from "./input";

export type DriveCameraMode = "chase" | "close" | "wide" | "hood" | "cockpit";

export type VehicleTuning = {
  maxSpeedMps: number;
  accelerationMultiplier: number;
  brakingMultiplier: number;
  gripMultiplier: number;
  frontTireGripMultiplier?: number;
  rearTireGripMultiplier?: number;
  nitroMultiplier: number;
  massKg: number;
};

export type VehicleMotionState = {
  x: number;
  z: number;
  heading: number;
  yawRateRadiansPerSecond: number;
  steeringInput: number;
  speedMps: number;
  reverse: boolean;
  lateralSpeedMps: number;
  rpm: number;
  gear: number;
  nitroCharge: number;
  nitroActive: boolean;
  driftScore: number;
  driftCombo: number;
  drifting: boolean;
  slipAngle: number;
  damage: number;
  surface: SurfaceType;
  trackElevation: number;
  trackPitchRadians: number;
  height: number;
  verticalSpeed: number;
  airborne: boolean;
  suspensionOffset: number;
  suspensionVelocity: number;
  bodyPitch: number;
  bodyRoll: number;
  shiftCooldown: number;
  collisionCooldown: number;
  rampCooldown: number;
  rampBoostSeconds: number;
  rampLaunchAngleRadians: number;
  activeShortcutId: string | null;
  shortcutPulseSeconds: number;
  shortcutDistanceSavedMeters: number;
  shortcutIdsUsed: string[];
  distanceAlongTrack: number;
  lateralOffset: number;
  lapTimeSeconds: number;
  raceTimeSeconds: number;
  bestLapTimeSeconds: number | null;
  lapsCompleted: number;
  trackProgress: number;
  checkpointIndex: number;
  lapPulseSeconds: number;
  raceStarted: boolean;
  startLineCrossed: boolean;
  finished: boolean;
  stuckSeconds: number;
  barrierSide: -1 | 0 | 1;
  tuning: VehicleTuning;
};

export type DriveControls = DriveInputFrame & {
  slipstream: number;
  nearMissBoost: number;
};

export type VehiclePlanarVector = {
  x: number;
  z: number;
};

export const VEHICLE_MAX_SPEED_MPS = VEHICLE_PHYSICS.maxSpeedMps;
export const VEHICLE_FIXED_STEP_SECONDS = VEHICLE_PHYSICS.fixedStepSeconds;
export const ROAD_HALF_WIDTH = VEHICLE_PHYSICS.roadHalfWidthM;
export const RAMP_Z_POSITIONS = VEHICLE_PHYSICS.rampZPositions;

/**
 * Dünya ileri vektörü. heading 0 ise -Z'ye bakar.
 */
export function getVehicleForwardVector(heading: number): VehiclePlanarVector {
  return { x: Math.sin(heading), z: -Math.cos(heading) };
}

/**
 * Dünya sağ vektörü.
 */
export function getVehicleRightVector(heading: number): VehiclePlanarVector {
  return { x: Math.cos(heading), z: Math.sin(heading) };
}

/**
 * Mesh sarmalayıcısı için Y ekseni dönüş değeri.
 * Model burnu yerel -Z'e bakar, bu yüzden wrapping yaw = -heading.
 */
export function getVehicleModelYaw(heading: number): number {
  return -heading;
}

/**
 * Toplam hız vektörü (ileri + yan).
 */
export function getVehicleVelocityVector(motion: VehicleMotionState): VehiclePlanarVector {
  const forward = getVehicleForwardVector(motion.heading);
  const right = getVehicleRightVector(motion.heading);
  const direction = motion.reverse ? -1 : 1;
  return {
    x: forward.x * motion.speedMps * direction + right.x * motion.lateralSpeedMps,
    z: forward.z * motion.speedMps * direction + right.z * motion.lateralSpeedMps,
  };
}

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export const DEFAULT_VEHICLE_TUNING: VehicleTuning = {
  maxSpeedMps: VEHICLE_PHYSICS.maxSpeedMps,
  accelerationMultiplier: 1,
  brakingMultiplier: 1,
  gripMultiplier: 1,
  nitroMultiplier: 1,
  massKg: VEHICLE_PHYSICS.massKg,
};

export function createVehicleMotion(
  tuning: Partial<VehicleTuning> = {},
): VehicleMotionState {
  return {
    x: 0,
    z: 0,
    heading: 0,
    yawRateRadiansPerSecond: 0,
    steeringInput: 0,
    speedMps: 0,
    reverse: false,
    lateralSpeedMps: 0,
    rpm: 900,
    gear: 1,
    nitroCharge: 1,
    nitroActive: false,
    driftScore: 0,
    driftCombo: 1,
    drifting: false,
    slipAngle: 0,
    damage: 0,
    surface: "asphalt",
    trackElevation: 0,
    trackPitchRadians: 0,
    height: 0,
    verticalSpeed: 0,
    airborne: false,
    suspensionOffset: 0,
    suspensionVelocity: 0,
    bodyPitch: 0,
    bodyRoll: 0,
    shiftCooldown: 0,
    collisionCooldown: 0,
    rampCooldown: 0,
    rampBoostSeconds: 0,
    rampLaunchAngleRadians: 0,
    activeShortcutId: null,
    shortcutPulseSeconds: 0,
    shortcutDistanceSavedMeters: 0,
    shortcutIdsUsed: [],
    distanceAlongTrack: 0,
    lateralOffset: 0,
    lapTimeSeconds: 0,
    raceTimeSeconds: 0,
    bestLapTimeSeconds: null,
    lapsCompleted: 0,
    trackProgress: 0,
    checkpointIndex: 0,
    lapPulseSeconds: 0,
    raceStarted: false,
    startLineCrossed: false,
    finished: false,
    stuckSeconds: 0,
    barrierSide: 0,
    tuning: { ...DEFAULT_VEHICLE_TUNING, ...tuning },
  };
}

export function createDriveControls(): DriveControls {
  return {
    steer: 0,
    throttle: false,
    brake: false,
    handbrake: false,
    nitro: false,
    reverse: false,
    slipstream: 0,
    nearMissBoost: 0,
  };
}

export function getSteeringInput(controls: DriveControls): number {
  return clamp(controls.steer, -1, 1);
}

/**
 * Hıza bağlı direksiyon açısı. Yavaşta daha aç, hızlı alike daha dar.
 */
export function getSteeringAngle(speedMps: number, steeringInput: number): number {
  const speedAdjustedAngle = 0.46 / (1 + Math.abs(speedMps) * 0.14);
  return clamp(steeringInput, -1, 1) * speedAdjustedAngle;
}
