export const CONFIG = {
  vehicle: {
    maxSpeed: 60,
    acceleration: 15,
    brakeDeceleration: 20,
    turnSpeed: 0.08,
    driftTurnSpeed: 0.12,
  },
  nitro: {
    boostMultiplier: 1.8,
    maxNitro: 100,
    consumptionRate: 25,
    rechargeRate: 10,
  },
  camera: {
    followDistance: 8,
    followHeight: 5,
    fov: 60,
    nitroFov: 75,
  },
} as const
