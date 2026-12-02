import { clamp } from "../vehicleMotion";

export type TireDynamicsInput = {
  massKg: number;
  wheelbaseM: number;
  speedMps: number;
  lateralSpeedMps: number;
  yawRateRadiansPerSecond: number;
  steeringAngleRadians: number;
  longitudinalAccelerationMps2: number;
  tireGrip: number;
  frontGripMultiplier: number;
  rearGripMultiplier: number;
  handbrake: boolean;
};

export type TireDynamicsResult = {
  frontSlipAngleRadians: number;
  rearSlipAngleRadians: number;
  frontLateralForceN: number;
  rearLateralForceN: number;
  lateralAccelerationMps2: number;
  yawAccelerationRadiansPerSecondSquared: number;
};

const GRAVITY_MPS2 = 9.81;
const CENTER_OF_GRAVITY_HEIGHT_M = 0.54;
const FRONT_STATIC_LOAD_SHARE = 0.56;
const MIN_AXLE_LOAD_SHARE = 0.28;
const CORNERING_STIFFNESS_PER_LOAD = 2.1;
const REAR_HANDBRAKE_GRIP = 0.3;

function limitTireForce(
  slipAngleRadians: number,
  corneringStiffnessNPerRadian: number,
  gripCapacityN: number,
): number {
  return clamp(
    corneringStiffnessNPerRadian * slipAngleRadians,
    -gripCapacityN,
    gripCapacityN,
  );
}

/**
 * A compact two-axle bicycle model. Separate axle limits let the front tires
 * understeer and the rear tires rotate into a drift instead of applying one
 * uniform grip multiplier to the whole car.
 */
export function calculateTireDynamics(input: TireDynamicsInput): TireDynamicsResult {
  const massKg = Math.max(1, input.massKg);
  const wheelbaseM = Math.max(0.5, input.wheelbaseM);
  const speedMps = Math.max(1.5, input.speedMps);
  const frontAxleDistanceM = wheelbaseM * (1 - FRONT_STATIC_LOAD_SHARE);
  const rearAxleDistanceM = wheelbaseM * FRONT_STATIC_LOAD_SHARE;
  const totalLoadN = massKg * GRAVITY_MPS2;
  const loadTransferN =
    (input.longitudinalAccelerationMps2 * massKg * CENTER_OF_GRAVITY_HEIGHT_M) /
    wheelbaseM;
  const frontLoadShare = clamp(
    FRONT_STATIC_LOAD_SHARE - loadTransferN / totalLoadN,
    MIN_AXLE_LOAD_SHARE,
    1 - MIN_AXLE_LOAD_SHARE,
  );
  const frontLoadN = totalLoadN * frontLoadShare;
  const rearLoadN = totalLoadN - frontLoadN;
  const baseGrip = Math.max(0.1, input.tireGrip);
  const gripUsage = clamp(
    1 -
      Math.abs(input.longitudinalAccelerationMps2) /
        Math.max(1, baseGrip * GRAVITY_MPS2 * 1.25),
    0.18,
    1,
  );
  const frontCapacityN =
    frontLoadN * baseGrip * Math.max(0.1, input.frontGripMultiplier) * gripUsage;
  const rearGrip = Math.max(0.1, input.rearGripMultiplier) *
    (input.handbrake ? REAR_HANDBRAKE_GRIP : 1);
  const rearCapacityN = rearLoadN * baseGrip * rearGrip * gripUsage;
  const frontSlipAngleRadians =
    input.steeringAngleRadians -
    Math.atan2(
      input.lateralSpeedMps + input.yawRateRadiansPerSecond * frontAxleDistanceM,
      speedMps,
    );
  const rearSlipAngleRadians = -Math.atan2(
    input.lateralSpeedMps - input.yawRateRadiansPerSecond * rearAxleDistanceM,
    speedMps,
  );
  const frontLateralForceN = limitTireForce(
    frontSlipAngleRadians,
    frontLoadN * CORNERING_STIFFNESS_PER_LOAD,
    frontCapacityN,
  );
  const rearLateralForceN = limitTireForce(
    rearSlipAngleRadians,
    rearLoadN * CORNERING_STIFFNESS_PER_LOAD,
    rearCapacityN,
  );
  const yawInertiaKgM2 = massKg * wheelbaseM ** 2 * 0.22;

  return {
    frontSlipAngleRadians,
    rearSlipAngleRadians,
    frontLateralForceN,
    rearLateralForceN,
    lateralAccelerationMps2: (frontLateralForceN + rearLateralForceN) / massKg,
    yawAccelerationRadiansPerSecondSquared:
      (frontLateralForceN * frontAxleDistanceM -
        rearLateralForceN * rearAxleDistanceM) /
      yawInertiaKgM2,
  };
}
