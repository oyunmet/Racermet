export type DriveInputFrame = {
  steer: number;
  throttle: boolean;
  brake: boolean;
  handbrake: boolean;
  nitro: boolean;
};

export type DriveInputButton = Exclude<keyof DriveInputFrame, "steer">;

export type DriveInputPatch = Partial<DriveInputFrame>;

export type DriveInputState = {
  sources: Map<string, DriveInputPatch>;
};

export const STEERING_WHEEL_ROTATION_LIMIT = Math.PI * 2.5;

export function createDriveInputState(): DriveInputState {
  return { sources: new Map() };
}

export function accumulateSteeringWheelRotation(
  currentRotation: number,
  previousPointerAngle: number,
  nextPointerAngle: number,
): number {
  let delta = nextPointerAngle - previousPointerAngle;
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return Math.max(
    -STEERING_WHEEL_ROTATION_LIMIT,
    Math.min(STEERING_WHEEL_ROTATION_LIMIT, currentRotation + delta),
  );
}

export function setDriveInputSource(
  state: DriveInputState,
  source: string,
  input: DriveInputPatch | null,
): DriveInputFrame {
  if (input === null) state.sources.delete(source);
  else state.sources.set(source, input);
  return readDriveInput(state);
}

export function resetDriveInput(state: DriveInputState): DriveInputFrame {
  state.sources.clear();
  return readDriveInput(state);
}

export function readDriveInput(state: DriveInputState): DriveInputFrame {
  let steer = 0;
  let throttle = false;
  let brake = false;
  let handbrake = false;
  let nitro = false;

  for (const input of state.sources.values()) {
    steer += input.steer ?? 0;
    throttle ||= input.throttle ?? false;
    brake ||= input.brake ?? false;
    handbrake ||= input.handbrake ?? false;
    nitro ||= input.nitro ?? false;
  }

  return {
    steer: Math.max(-1, Math.min(1, steer)),
    throttle,
    brake,
    handbrake,
    nitro,
  };
}
