import {
  SURFACE_PROFILES,
  TEST_TRACK_SURFACE_ZONES,
  VEHICLE_PHYSICS,
  type SurfaceType,
} from "../../constants/vehiclePhysics";
import {
  clamp,
  createVehicleMotion,
  RAMP_Z_POSITIONS,
  ROAD_HALF_WIDTH,
  type DriveControls,
  type VehicleMotionState,
  getVehicleForwardVector,
  getVehicleRightVector,
  getSteeringAngle,
  getSteeringInput,
} from "../vehicleMotion";
import {
  getTrackBarrierLimit,
  getTrackSurfaceAtDistance,
  sampleTrackAtDistance,
  type SplineTrack,
  type TrackRamp,
  type TrackShortcut,
} from "../track/splineTrack";
import { getWeather, type WeatherCondition } from "../track/environment";
import { calculateTireDynamics } from "./tireDynamics";

export type VehicleImpact = {
  impactSpeedMps: number;
  lateralImpulse: number;
};

export function getTestTrackSurface(z: number): SurfaceType {
  const zone = TEST_TRACK_SURFACE_ZONES.find(
    ({ startZ, endZ }) => z <= startZ && z >= endZ,
  );
  return zone?.surface ?? "asphalt";
}

const TEST_TRACK_RAMPS: TrackRamp[] = RAMP_Z_POSITIONS.map((distance, index) => ({
  id: `test-ramp-${index}`,
  distance,
  length: 10,
  width: ROAD_HALF_WIDTH * 2,
  height: Math.tan((14 * Math.PI) / 180) * 10,
  launchAngleRadians: (14 * Math.PI) / 180,
}));

export function calculateEngineTorque(rpm: number): number {
  const normalizedDistance = (rpm - 4_500) / 3_000;
  const torqueShape = 0.76 + 0.24 * Math.exp(-0.5 * normalizedDistance ** 2);
  return VEHICLE_PHYSICS.peakTorqueNm * torqueShape;
}

export function resolveVehicleCollision(
  motion: VehicleMotionState,
  impact: VehicleImpact,
): void {
  const impactSpeed = Number.isFinite(impact.impactSpeedMps)
    ? Math.max(0, impact.impactSpeedMps)
    : 0;
  const severity = clamp(impactSpeed / 22, 0, 1);
  motion.damage = clamp(motion.damage + 4 + severity * 24, 0, 100);
  motion.speedMps *= 1 - 0.12 - severity * 0.28;
  motion.lateralSpeedMps += Number.isFinite(impact.lateralImpulse)
    ? impact.lateralImpulse
    : 0;
  motion.suspensionVelocity += severity * 1.4;
  motion.collisionCooldown = 0.55;
}

function hasOnlyFiniteMotionNumbers(motion: VehicleMotionState): boolean {
  for (const value of Object.values(motion)) {
    if (typeof value === "number" && !Number.isFinite(value)) return false;
  }
  if (!motion.tuning || typeof motion.tuning !== "object") return false;
  return [
    motion.tuning.maxSpeedMps,
    motion.tuning.accelerationMultiplier,
    motion.tuning.brakingMultiplier,
    motion.tuning.gripMultiplier,
    motion.tuning.frontTireGripMultiplier,
    motion.tuning.rearTireGripMultiplier,
    motion.tuning.nitroMultiplier,
    motion.tuning.massKg,
  ].every(
    (value) => value === undefined || (typeof value === "number" && Number.isFinite(value)),
  );
}

function resetToSafeMotionState(motion: VehicleMotionState, track?: SplineTrack): void {
  const defaults = createVehicleMotion().tuning;
  const current = motion.tuning ?? {};
  const positive = (value: number | undefined, fallback: number) =>
    Number.isFinite(value) && value! > 0 ? value! : fallback;
  const tuning = {
    maxSpeedMps: positive(current.maxSpeedMps, defaults.maxSpeedMps),
    accelerationMultiplier: positive(
      current.accelerationMultiplier,
      defaults.accelerationMultiplier,
    ),
    brakingMultiplier: positive(current.brakingMultiplier, defaults.brakingMultiplier),
    gripMultiplier: positive(current.gripMultiplier, defaults.gripMultiplier),
    frontTireGripMultiplier:
      Number.isFinite(current.frontTireGripMultiplier) && current.frontTireGripMultiplier! > 0
        ? current.frontTireGripMultiplier
        : defaults.frontTireGripMultiplier,
    rearTireGripMultiplier:
      Number.isFinite(current.rearTireGripMultiplier) && current.rearTireGripMultiplier! > 0
        ? current.rearTireGripMultiplier
        : defaults.rearTireGripMultiplier,
    nitroMultiplier: positive(current.nitroMultiplier, defaults.nitroMultiplier),
    massKg: positive(current.massKg, defaults.massKg),
  };
  Object.assign(motion, createVehicleMotion(tuning));
  if (track) {
    const point = sampleTrackAtDistance(track, 0);
    motion.x = point.x;
    motion.z = point.z;
    motion.heading = point.heading;
    motion.trackElevation = point.elevation;
    motion.trackPitchRadians = point.slopeRadians;
    motion.surface = getTrackSurfaceAtDistance(track, 0);
  }
}

function recoverIfStuck(
  motion: VehicleMotionState,
  track: SplineTrack,
  delta: number,
): void {
  if (!motion.raceStarted || motion.finished || motion.speedMps >= 5 / 3.6) {
    motion.stuckSeconds = 0;
    return;
  }

  motion.stuckSeconds += delta;
  if (motion.stuckSeconds < 5) return;

  let nearestDistance = 0;
  let nearestDistanceSquared = Number.POSITIVE_INFINITY;
  for (const point of track.samples) {
    const dx = point.x - motion.x;
    const dz = point.z - motion.z;
    const distanceSquared = dx * dx + dz * dz;
    if (distanceSquared < nearestDistanceSquared) {
      nearestDistanceSquared = distanceSquared;
      nearestDistance = point.distance;
    }
  }

  const lapBase = Math.floor(motion.distanceAlongTrack / track.length) * track.length;
  let recoveredDistance = lapBase + nearestDistance;
  while (recoveredDistance - motion.distanceAlongTrack > track.length / 2) {
    recoveredDistance -= track.length;
  }
  while (motion.distanceAlongTrack - recoveredDistance > track.length / 2) {
    recoveredDistance += track.length;
  }
  const point = sampleTrackAtDistance(track, recoveredDistance);

  motion.distanceAlongTrack = recoveredDistance;
  motion.trackProgress =
    ((recoveredDistance % track.length) + track.length) % track.length / track.length;
  motion.lateralOffset = 0;
  motion.x = point.x;
  motion.z = point.z;
  motion.heading = point.heading;
  motion.trackElevation = point.elevation;
  motion.trackPitchRadians = point.slopeRadians;
  motion.surface = getTrackSurfaceAtDistance(track, recoveredDistance);
  motion.speedMps = 0;
  motion.reverse = false;
  motion.lateralSpeedMps = 0;
  motion.yawRateRadiansPerSecond = 0;
  motion.steeringInput = 0;
  motion.height = 0;
  motion.verticalSpeed = 0;
  motion.airborne = false;
  motion.suspensionOffset = 0;
  motion.suspensionVelocity = 0;
  motion.bodyPitch = 0;
  motion.bodyRoll = 0;
  motion.activeShortcutId = null;
  motion.collisionCooldown = 0;
  motion.barrierSide = 0;
  motion.stuckSeconds = 0;
}

function calculateEngineRpm(speedMps: number, gear: number): number {
  const ratio = VEHICLE_PHYSICS.gearRatios[gear - 1] ?? VEHICLE_PHYSICS.gearRatios[5];
  const wheelRevolutionsPerMinute =
    (speedMps / (2 * Math.PI * VEHICLE_PHYSICS.wheelRadiusM)) * 60;
  return clamp(
    VEHICLE_PHYSICS.idleRpm +
      wheelRevolutionsPerMinute * ratio * VEHICLE_PHYSICS.finalDriveRatio,
    VEHICLE_PHYSICS.idleRpm,
    VEHICLE_PHYSICS.redlineRpm,
  );
}

function updateTransmission(motion: VehicleMotionState, delta: number): void {
  motion.shiftCooldown = Math.max(0, motion.shiftCooldown - delta);
  let rpm = calculateEngineRpm(motion.speedMps, motion.gear);

  if (motion.shiftCooldown === 0) {
    if (rpm >= VEHICLE_PHYSICS.shiftUpRpm && motion.gear < 6) {
      motion.gear += 1;
      motion.shiftCooldown = 0.22;
    } else if (
      motion.gear > 1 &&
      rpm < VEHICLE_PHYSICS.shiftDownRpm &&
      motion.speedMps > 2
    ) {
      motion.gear -= 1;
      motion.shiftCooldown = 0.2;
    }
  }

  rpm = calculateEngineRpm(motion.speedMps, motion.gear);
  motion.rpm = rpm;
}

function applyRampAndAirborneMotion(
  motion: VehicleMotionState,
  previousPosition: number,
  nextPosition: number,
  delta: number,
  ramps: readonly TrackRamp[],
  increasingPosition: boolean,
  lateralOffset: number,
  loopLength?: number,
): void {
  motion.rampCooldown = Math.max(0, motion.rampCooldown - delta);
  const crossedRamp = ramps.find((ramp) => {
    const lapBase = loopLength
      ? Math.floor(previousPosition / loopLength) * loopLength
      : 0;
    const rampPosition = lapBase + ramp.distance;
    const crossed = increasingPosition
      ? previousPosition < rampPosition && nextPosition >= rampPosition
      : previousPosition > rampPosition && nextPosition <= rampPosition;
    return crossed && Math.abs(lateralOffset) <= ramp.width / 2 - 1.05;
  });

  if (
    crossedRamp &&
    motion.rampCooldown === 0 &&
    motion.speedMps > 8 &&
    !motion.reverse
  ) {
    const launchAngle = clamp(crossedRamp.launchAngleRadians, 0.08, 0.5);
    motion.rampLaunchAngleRadians = launchAngle;
    motion.speedMps = Math.min(
      motion.tuning.maxSpeedMps * 1.18,
      motion.speedMps * (1 + Math.tan(launchAngle) * 0.32),
    );
    motion.rampBoostSeconds = 0.78;
    motion.verticalSpeed = Math.min(
      13,
      Math.max(3.4, motion.speedMps * Math.sin(launchAngle) * 1.42),
    );
    motion.bodyPitch = Math.max(motion.bodyPitch, launchAngle * 0.62);
    motion.rampCooldown = 2.4;
  }

  if (motion.height > 0 || motion.verticalSpeed > 0) {
    const previousHeight = motion.height;
    motion.verticalSpeed -= VEHICLE_PHYSICS.gravityMps2 * delta;
    motion.height += motion.verticalSpeed * delta;

    if (motion.height <= 0) {
      const landingSpeed = Math.abs(motion.verticalSpeed);
      motion.height = 0;
      motion.verticalSpeed = 0;
      if (previousHeight > 0 && landingSpeed > 8.5) {
        motion.damage = clamp(motion.damage + (landingSpeed - 8.5) * 1.3, 0, 100);
        motion.speedMps *= 0.88;
        motion.suspensionVelocity += landingSpeed * 0.035;
      }
    }
  }

  if (motion.height <= 0) {
    motion.height = 0;
    motion.verticalSpeed = 0;
  }
  motion.airborne = motion.height > 0.02;
}

function wrapHeading(angle: number): number {
  return ((angle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
}

function updateTrackRace(
  motion: VehicleMotionState,
  track: SplineTrack,
  previousDistance: number,
  nextDistance: number,
  delta: number,
  allowGateCrossings: boolean,
): void {
  motion.lapPulseSeconds = Math.max(0, motion.lapPulseSeconds - delta);
  motion.raceStarted ||= !motion.reverse && motion.speedMps > 1;
  if (motion.raceStarted && !motion.finished) {
    motion.lapTimeSeconds += delta;
    motion.raceTimeSeconds += delta;
  }

  if (!motion.startLineCrossed && previousDistance >= 0) {
    motion.startLineCrossed = true;
  }

  const movingForward = !motion.reverse && nextDistance > previousDistance;
  const previousLapStart = Math.floor(previousDistance / track.length) * track.length;
  if (movingForward && allowGateCrossings && !motion.finished) {
    const expectedCheckpoint = track.checkpoints[motion.checkpointIndex];
    if (expectedCheckpoint) {
      const checkpointDistance = previousLapStart + expectedCheckpoint.distance;
      if (
        previousDistance < checkpointDistance &&
        nextDistance >= checkpointDistance &&
        Math.abs(motion.lateralOffset) <= track.roadWidth / 2
      ) {
        motion.checkpointIndex += 1;
      }
    }

    const nextStartLine =
      (Math.floor(previousDistance / track.length) + 1) * track.length;
    if (previousDistance < nextStartLine && nextDistance >= nextStartLine) {
      if (!motion.startLineCrossed) {
        motion.startLineCrossed = true;
      } else {
        const lapIsValid = motion.checkpointIndex >= track.checkpoints.length;
        if (lapIsValid) {
          motion.lapsCompleted = Math.min(track.lapCount, motion.lapsCompleted + 1);
          if (motion.lapTimeSeconds > 0) {
            motion.bestLapTimeSeconds =
              motion.bestLapTimeSeconds === null
                ? motion.lapTimeSeconds
                : Math.min(motion.bestLapTimeSeconds, motion.lapTimeSeconds);
          }
          motion.lapPulseSeconds = 2.2;
        }
        motion.lapTimeSeconds = 0;
        motion.checkpointIndex = 0;
        motion.finished = lapIsValid && motion.lapsCompleted >= track.lapCount;
      }
    }
  }

  motion.distanceAlongTrack = nextDistance;
  motion.trackProgress = ((nextDistance % track.length) + track.length) % track.length / track.length;
}

function advanceThroughShortcut(
  motion: VehicleMotionState,
  track: SplineTrack,
  previousDistance: number,
  normalNextDistance: number,
  lateralOffset: number,
): number {
  if (track.shortcuts.length === 0) {
    motion.activeShortcutId = null;
    return normalNextDistance;
  }

  const lapStart = Math.floor(previousDistance / track.length) * track.length;
  let shortcut: TrackShortcut | undefined = track.shortcuts.find(
    (candidate) => candidate.id === motion.activeShortcutId,
  );
  if (!shortcut) {
    shortcut = track.shortcuts.find((candidate) => {
      const entryDistance = lapStart + candidate.entryDistance;
      return (
        previousDistance < entryDistance &&
        normalNextDistance >= entryDistance &&
        candidate.side * lateralOffset >= candidate.minimumLateralOffset &&
        candidate.side * lateralOffset <= candidate.maximumLateralOffset
      );
    });
    if (shortcut) {
      motion.activeShortcutId = shortcut.id;
      motion.shortcutDistanceSavedMeters = 0;
    }
  }

  if (
    !shortcut ||
    shortcut.side * lateralOffset < shortcut.minimumLateralOffset ||
    shortcut.side * lateralOffset > shortcut.maximumLateralOffset
  ) {
    motion.activeShortcutId = null;
    return normalNextDistance;
  }

  const acceleratedDistance =
    previousDistance + (normalNextDistance - previousDistance) * shortcut.progressMultiplier;
  motion.shortcutDistanceSavedMeters += Math.max(
    0,
    acceleratedDistance - normalNextDistance,
  );
  if (acceleratedDistance >= lapStart + shortcut.exitDistance) {
    motion.activeShortcutId = null;
    motion.shortcutPulseSeconds = 3.5;
    motion.nitroCharge = clamp(motion.nitroCharge + shortcut.nitroReward, 0, 1);
    if (!motion.shortcutIdsUsed.includes(shortcut.id)) {
      motion.shortcutIdsUsed.push(shortcut.id);
    }
  }
  return acceleratedDistance;
}

export function stepVehicleMotion(
  motion: VehicleMotionState,
  controls: DriveControls,
  deltaSeconds: number,
  track?: SplineTrack,
  weatherCondition: WeatherCondition = "clear",
): void {
  if (!Number.isFinite(deltaSeconds)) {
    resetToSafeMotionState(motion, track);
    return;
  }
  if (!hasOnlyFiniteMotionNumbers(motion)) {
    resetToSafeMotionState(motion, track);
  }
  const delta = clamp(deltaSeconds, 0, 1 / 30);
  if (delta === 0) return;
  motion.nitroCharge = clamp(motion.nitroCharge, 0, 1);
  motion.damage = clamp(motion.damage, 0, 100);
  motion.height = Math.max(0, motion.height);
  if (motion.height === 0 && motion.verticalSpeed < 0) motion.verticalSpeed = 0;

  const previousZ = motion.z;
  const previousTrackDistance = motion.distanceAlongTrack;
  const trackSlopeRadians = track
    ? sampleTrackAtDistance(track, previousTrackDistance).slopeRadians
    : 0;
  const gravityAlongTrack = -VEHICLE_PHYSICS.gravityMps2 *
    Math.sin(clamp(trackSlopeRadians, -0.22, 0.22));
  motion.surface = track
    ? getTrackSurfaceAtDistance(track, previousTrackDistance)
    : getTestTrackSurface(motion.z);
  motion.shortcutPulseSeconds = Math.max(0, motion.shortcutPulseSeconds - delta);
  motion.collisionCooldown = Math.max(0, motion.collisionCooldown - delta);
  motion.rampBoostSeconds = Math.max(0, motion.rampBoostSeconds - delta);
  if (controls.throttle && motion.reverse) {
    motion.reverse = false;
    motion.speedMps = 0;
    motion.lateralSpeedMps = 0;
  }
  updateTransmission(motion, delta);

  const surface = SURFACE_PROFILES[motion.surface];
  const weather = getWeather(weatherCondition);
  const steeringTarget = track && motion.finished ? 0 : getSteeringInput(controls);
  const steeringBlend = 1 - Math.exp(-10 * delta);
  motion.steeringInput += (steeringTarget - motion.steeringInput) * steeringBlend;
  const steering = clamp(motion.steeringInput, -1, 1);
  const speedRatio = clamp(motion.speedMps / motion.tuning.maxSpeedMps, 0, 1);
  const downforceGrip = 1 + clamp(motion.speedMps ** 2 * 0.00011, 0, 0.28);
  const damageFactor = 1 - (motion.damage / 100) * 0.42;
  const gearRatio =
    VEHICLE_PHYSICS.gearRatios[motion.gear - 1] ?? VEHICLE_PHYSICS.gearRatios[5];
  const torque =
    motion.rpm >= VEHICLE_PHYSICS.redlineRpm - 50
      ? 0
      : calculateEngineTorque(motion.rpm);
  // Forward acceleration wins if both pedals are touched together. A stale
  // brake press must never make the accelerator keep the car in reverse.
  const brakeHeld = controls.brake && !controls.throttle;
  const drivetrainForce =
    (torque *
      gearRatio *
      VEHICLE_PHYSICS.finalDriveRatio *
      VEHICLE_PHYSICS.transmissionEfficiency) /
    VEHICLE_PHYSICS.wheelRadiusM;
  const engineAcceleration =
    controls.throttle &&
    !brakeHeld &&
    !motion.reverse &&
    !(track && motion.finished)
      ? (drivetrainForce / motion.tuning.massKg) *
        clamp(
          surface.grip * weather.gripMultiplier * motion.tuning.gripMultiplier * 1.18,
          0.38,
          1.2,
        ) *
        motion.tuning.accelerationMultiplier *
        damageFactor
      : 0;

  const slipstream = clamp(controls.slipstream, 0, 1);
  const controlsBoost =
    controls.nitro &&
    motion.nitroCharge > 0 &&
    motion.speedMps > 4 &&
    !motion.reverse &&
    !(track && motion.finished);
  motion.nitroActive = controlsBoost;
  const nitroAcceleration = controlsBoost
    ? VEHICLE_PHYSICS.nitroAccelerationMps2 * motion.tuning.nitroMultiplier
    : 0;
  const aerodynamicDrag =
    (0.5 *
      VEHICLE_PHYSICS.airDensityKgM3 *
      VEHICLE_PHYSICS.dragAreaM2 *
      motion.speedMps ** 2) /
    motion.tuning.massKg;
  const slipstreamAcceleration = slipstream * (0.5 + speedRatio * 1.35);
  const rollingResistance = surface.rollingResistance * (motion.speedMps > 0.1 ? 1 : 0);
  const engineBraking =
    !controls.throttle && !brakeHeld && !motion.reverse && motion.speedMps > 0.1
      ? 0.24 + gearRatio * 0.11
      : 0;
  const rampBoostAcceleration =
    motion.rampBoostSeconds > 0
      ? 3 + Math.tan(motion.rampLaunchAngleRadians) * 8
      : 0;

  let longitudinalAcceleration =
    engineAcceleration +
    nitroAcceleration +
    slipstreamAcceleration +
    rampBoostAcceleration -
    aerodynamicDrag -
    rollingResistance -
    engineBraking +
    gravityAlongTrack;
  if (controls.throttle && motion.reverse) {
    if (motion.speedMps <= 0.65) {
      motion.reverse = false;
    } else {
      longitudinalAcceleration -=
        VEHICLE_PHYSICS.brakeDecelerationMps2 * motion.tuning.brakingMultiplier;
    }
  }
  if (brakeHeld) {
    if (!motion.reverse && motion.speedMps > 0.01) {
      longitudinalAcceleration -=
        VEHICLE_PHYSICS.brakeDecelerationMps2 * motion.tuning.brakingMultiplier;
    } else {
      motion.reverse = true;
      longitudinalAcceleration += VEHICLE_PHYSICS.reverseAccelerationMps2;
    }
  }
  if (track && motion.finished) {
    motion.reverse = false;
    longitudinalAcceleration =
      -VEHICLE_PHYSICS.brakeDecelerationMps2 * motion.tuning.brakingMultiplier;
  }
  if (motion.reverse && !brakeHeld) {
    longitudinalAcceleration =
      (controls.throttle
        ? -VEHICLE_PHYSICS.brakeDecelerationMps2 * motion.tuning.brakingMultiplier
        : 0) -
      aerodynamicDrag -
      rollingResistance;
  }

  const suspensionTarget = clamp(-longitudinalAcceleration * 0.004, -0.09, 0.09);
  const suspensionAcceleration =
    (suspensionTarget - motion.suspensionOffset) * 42 - motion.suspensionVelocity * 9;
  motion.suspensionVelocity += suspensionAcceleration * delta;
  motion.suspensionOffset = clamp(
    motion.suspensionOffset + motion.suspensionVelocity * delta,
    -0.12,
    0.12,
  );
  const pitchTarget = clamp(longitudinalAcceleration * 0.0025, -0.08, 0.06);
  motion.bodyPitch += (pitchTarget - motion.bodyPitch) * clamp(delta * 8, 0, 1);

  const speedLimit = motion.reverse
    ? VEHICLE_PHYSICS.maxReverseSpeedMps
    : motion.tuning.maxSpeedMps *
      (controlsBoost
        ? 1 + VEHICLE_PHYSICS.nitroSpeedBoostRatio
        : motion.rampBoostSeconds > 0
          ? 1.18
          : 1);
  const softenedSpeedLimit =
    motion.speedMps > speedLimit ? Math.max(speedLimit, motion.speedMps - 2.8 * delta) : speedLimit;
  motion.speedMps = clamp(
    motion.speedMps + longitudinalAcceleration * delta,
    0,
    softenedSpeedLimit,
  );

  if (controlsBoost) {
    motion.nitroCharge = Math.max(
      0,
      motion.nitroCharge - VEHICLE_PHYSICS.nitroDrainPerSecond * delta,
    );
  } else {
    const driftRefill = motion.drifting
      ? VEHICLE_PHYSICS.nitroDriftRefillPerSecond * motion.driftCombo
      : 0;
    const slipstreamRefill = slipstream * VEHICLE_PHYSICS.nitroSlipstreamRefillPerSecond;
    motion.nitroCharge = clamp(
      motion.nitroCharge + (driftRefill + slipstreamRefill) * delta,
      0,
      1,
    );
  }

  if (controls.nearMissBoost > 0) {
    motion.nitroCharge = clamp(
      motion.nitroCharge + VEHICLE_PHYSICS.nitroNearMissRefill * controls.nearMissBoost,
      0,
      1,
    );
    controls.nearMissBoost = 0;
  }

  const tireGrip =
    surface.grip *
    weather.gripMultiplier *
    motion.tuning.gripMultiplier *
    downforceGrip;
  const steeringAngle = getSteeringAngle(motion.speedMps, steering);
  const travelDirection = motion.reverse ? -1 : 1;
  const tireDynamics = calculateTireDynamics({
    massKg: motion.tuning.massKg,
    wheelbaseM: VEHICLE_PHYSICS.wheelbaseM,
    speedMps: motion.speedMps,
    lateralSpeedMps: motion.lateralSpeedMps,
    yawRateRadiansPerSecond: motion.yawRateRadiansPerSecond * travelDirection,
    steeringAngleRadians: steeringAngle * travelDirection,
    longitudinalAccelerationMps2: longitudinalAcceleration,
    tireGrip: motion.airborne ? tireGrip * 0.08 : tireGrip,
    frontGripMultiplier: motion.tuning.frontTireGripMultiplier ?? 1,
    rearGripMultiplier: motion.tuning.rearTireGripMultiplier ?? 1,
    handbrake: controls.handbrake,
  });
  const lateralAcceleration = tireDynamics.lateralAccelerationMps2;
  motion.yawRateRadiansPerSecond = clamp(
    motion.yawRateRadiansPerSecond +
      tireDynamics.yawAccelerationRadiansPerSecondSquared * delta * travelDirection,
    -3.4,
    3.4,
  );
  motion.heading = wrapHeading(motion.heading + motion.yawRateRadiansPerSecond * delta);
  motion.yawRateRadiansPerSecond *= Math.exp(-delta * (controls.handbrake ? 1.1 : 2.2));

  motion.lateralSpeedMps = clamp(
    motion.lateralSpeedMps +
      (lateralAcceleration +
        Math.sin(motion.distanceAlongTrack * 0.013 + motion.raceTimeSeconds * 1.7) *
          weather.lateralGustMps2) *
        delta,
    -15,
    15,
  );
  const rollTarget = clamp(lateralAcceleration * 0.004, -0.08, 0.08);
  motion.bodyRoll += (rollTarget - motion.bodyRoll) * clamp(delta * 6, 0, 1);
  motion.slipAngle = Math.atan2(motion.lateralSpeedMps, Math.max(motion.speedMps, 0.5));
  motion.drifting =
    motion.speedMps > 9 &&
    Math.abs(motion.slipAngle) > 0.12 &&
    (controls.handbrake || Math.abs(steering) > 0.46);

  if (motion.drifting) {
    motion.driftCombo = clamp(motion.driftCombo + delta * 0.32, 1, 4);
    motion.driftScore +=
      motion.speedMps * Math.abs(motion.slipAngle) * 12 * motion.driftCombo * delta;
  } else {
    motion.driftCombo = Math.max(1, motion.driftCombo - delta * 1.5);
  }

  const signedSpeed = motion.speedMps * travelDirection;
  const forward = getVehicleForwardVector(motion.heading);
  const right = getVehicleRightVector(motion.heading);
  const forwardX = forward.x * signedSpeed;
  const forwardZ = forward.z * signedSpeed;
  const sidewaysX = right.x * motion.lateralSpeedMps;
  const sidewaysZ = right.z * motion.lateralSpeedMps;
  if (track) {
    const currentPoint = sampleTrackAtDistance(track, previousTrackDistance);
    const headingError = wrapHeading(motion.heading - currentPoint.heading);
    const alongTrackSpeed =
      signedSpeed * Math.cos(headingError) -
      motion.lateralSpeedMps * Math.sin(headingError);
    const acrossTrackSpeed =
      signedSpeed * Math.sin(headingError) +
      motion.lateralSpeedMps * Math.cos(headingError);
    const normalNextDistance = motion.finished
      ? previousTrackDistance
      : previousTrackDistance + alongTrackSpeed * delta;
    const nextOffset = motion.lateralOffset + acrossTrackSpeed * delta;
    const roadLimit = getTrackBarrierLimit(track);

    if (nextOffset < -roadLimit || nextOffset > roadLimit) {
      const side = Math.sign(nextOffset);
      if (motion.barrierSide !== side && motion.collisionCooldown === 0) {
        resolveVehicleCollision(motion, {
          impactSpeedMps: Math.abs(acrossTrackSpeed) * 0.7,
          lateralImpulse: -side * Math.max(1.5, Math.abs(acrossTrackSpeed) * 0.75),
        });
      }
      motion.barrierSide = side as -1 | 1;
      motion.lateralOffset = clamp(nextOffset, -roadLimit, roadLimit);
      motion.lateralSpeedMps *= -0.22;
    } else {
      motion.lateralOffset = nextOffset;
      if (
        motion.barrierSide !== 0 &&
        Math.abs(nextOffset) < roadLimit - 0.3
      ) {
        motion.barrierSide = 0;
      }
    }

    const nextDistance = motion.finished
      ? normalNextDistance
      : advanceThroughShortcut(
          motion,
          track,
          previousTrackDistance,
          normalNextDistance,
          motion.lateralOffset,
        );
    updateTrackRace(
      motion,
      track,
      previousTrackDistance,
      nextDistance,
      delta,
      nextDistance <= normalNextDistance + 0.01,
    );
    const point = sampleTrackAtDistance(track, nextDistance);
    motion.x = point.x + point.normalX * motion.lateralOffset;
    motion.z = point.z + point.normalZ * motion.lateralOffset;
    motion.trackElevation = point.elevation;
    motion.trackPitchRadians = point.slopeRadians;
    applyRampAndAirborneMotion(
      motion,
      previousTrackDistance,
      nextDistance,
      delta,
      track.ramps,
      true,
      motion.lateralOffset,
      track.length,
    );
    motion.surface = getTrackSurfaceAtDistance(track, nextDistance);
    recoverIfStuck(motion, track, delta);
  } else {
    motion.trackElevation = 0;
    motion.trackPitchRadians = 0;
    const nextX = motion.x + (forwardX + sidewaysX) * delta;
    const nextZ = motion.z + (forwardZ + sidewaysZ) * delta;
    const roadLimit = ROAD_HALF_WIDTH - 1.1;

    if (nextX < -roadLimit || nextX > roadLimit) {
      const side = Math.sign(nextX);
      if (motion.collisionCooldown === 0) {
        const impactSpeed = Math.abs(motion.lateralSpeedMps) + Math.abs(forwardX) * 0.55;
        resolveVehicleCollision(motion, {
          impactSpeedMps: impactSpeed,
          lateralImpulse: -side * Math.max(1.5, Math.abs(motion.lateralSpeedMps) * 0.75),
        });
      }
      motion.x = clamp(nextX, -roadLimit, roadLimit);
      motion.lateralSpeedMps *= -0.22;
    } else {
      motion.x = nextX;
    }
    motion.z = nextZ;
    motion.barrierSide = 0;
    motion.stuckSeconds = 0;
    applyRampAndAirborneMotion(
      motion,
      previousZ,
      nextZ,
      delta,
      TEST_TRACK_RAMPS,
      false,
      motion.x,
    );
    motion.surface = getTestTrackSurface(motion.z);
  }
  motion.rpm = calculateEngineRpm(motion.speedMps, motion.gear);
  if (!hasOnlyFiniteMotionNumbers(motion)) {
    resetToSafeMotionState(motion, track);
  }
}
