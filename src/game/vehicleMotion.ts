export type DriveCameraMode = "chase" | "wide" | "hood";

export type VehicleMotionState = {
  x: number;
  z: number;
  heading: number;
  speedMps: number;
};

export type DriveControls = {
  left: boolean;
  right: boolean;
  throttle: boolean;
  brake: boolean;
  tilt: number;
};

export const VEHICLE_MAX_SPEED_MPS = 44;
export const VEHICLE_FIXED_STEP_SECONDS = 1 / 60;
export const ROAD_HALF_WIDTH = 7.5;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function createVehicleMotion(): VehicleMotionState {
  return { x: 0, z: 0, heading: 0, speedMps: 0 };
}

export function createDriveControls(): DriveControls {
  return { left: false, right: false, throttle: false, brake: false, tilt: 0 };
}

export function getSteeringInput(controls: DriveControls): number {
  const buttonSteering = Number(controls.right) - Number(controls.left);
  return clamp(buttonSteering + controls.tilt, -1, 1);
}

/** Lightweight stage-two driving feel; the full handling model belongs to stage three. */
export function stepVehicleMotion(
  motion: VehicleMotionState,
  controls: DriveControls,
  deltaSeconds: number,
): void {
  const delta = clamp(deltaSeconds, 0, 1 / 30);
  const steering = getSteeringInput(controls);

  if (controls.brake) {
    motion.speedMps = Math.max(0, motion.speedMps - 30 * delta);
  } else if (controls.throttle) {
    motion.speedMps = Math.min(VEHICLE_MAX_SPEED_MPS, motion.speedMps + 13 * delta);
  } else {
    motion.speedMps = Math.max(0, motion.speedMps - 2.6 * delta);
  }

  const speedRatio = motion.speedMps / VEHICLE_MAX_SPEED_MPS;
  motion.heading += steering * (0.2 + speedRatio * 1.05) * delta;
  motion.x += Math.sin(motion.heading) * motion.speedMps * delta;
  motion.z -= Math.cos(motion.heading) * motion.speedMps * delta;

  const boundedX = clamp(motion.x, -ROAD_HALF_WIDTH + 1.1, ROAD_HALF_WIDTH - 1.1);
  if (boundedX !== motion.x) {
    motion.heading *= 0.72;
  }
  motion.x = boundedX;
}
