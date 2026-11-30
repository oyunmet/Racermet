export type SurfaceType =
  | "asphalt"
  | "wet-asphalt"
  | "gravel"
  | "snow-ice"
  | "sand"
  | "wet-travertine"
  | "grass";

export type SurfaceProfile = {
  label: string;
  grip: number;
  rollingResistance: number;
  color: string;
};

export const VEHICLE_PHYSICS = {
  maxSpeedMps: 62,
  fixedStepSeconds: 1 / 60,
  roadHalfWidthM: 7.5,
  massKg: 1_280,
  peakTorqueNm: 330,
  idleRpm: 900,
  redlineRpm: 7_400,
  shiftUpRpm: 6_000,
  shiftDownRpm: 2_250,
  gearRatios: [3.15, 2.14, 1.62, 1.28, 1.03, 0.84],
  finalDriveRatio: 3.72,
  transmissionEfficiency: 0.88,
  wheelRadiusM: 0.36,
  wheelbaseM: 2.75,
  brakeDecelerationMps2: 31,
  reverseAccelerationMps2: 3.2,
  maxReverseSpeedMps: 8,
  airDensityKgM3: 1.225,
  dragAreaM2: 0.72,
  gravityMps2: 9.81,
  lateralGripAcceleration: 4.4,
  nitroAccelerationMps2: 5.6,
  nitroSpeedBoostMps: 35 / 3.6,
  nitroDrainPerSecond: 0.34,
  nitroDriftRefillPerSecond: 0.025,
  nitroSlipstreamRefillPerSecond: 0.035,
  nitroNearMissRefill: 0.12,
  rampZPositions: [-1_650, -5_450, -9_150],
} as const;

export const SURFACE_PROFILES: Record<SurfaceType, SurfaceProfile> = {
  asphalt: {
    label: "KURU ASFALT",
    grip: 1.08,
    rollingResistance: 0.15,
    color: "#272D36",
  },
  "wet-asphalt": {
    label: "ISLAK ASFALT",
    grip: 0.78,
    rollingResistance: 0.22,
    color: "#263746",
  },
  gravel: {
    label: "ÇAKIL",
    grip: 0.72,
    rollingResistance: 0.58,
    color: "#4A4034",
  },
  "snow-ice": {
    label: "KAR / BUZ",
    grip: 0.42,
    rollingResistance: 0.34,
    color: "#75818D",
  },
  sand: {
    label: "KUM",
    grip: 0.62,
    rollingResistance: 0.92,
    color: "#78644A",
  },
  "wet-travertine": {
    label: "ISLAK TRAVERTEN",
    grip: 0.5,
    rollingResistance: 0.28,
    color: "#B6B1A3",
  },
  grass: {
    label: "ÇİM",
    grip: 0.54,
    rollingResistance: 0.78,
    color: "#344D3A",
  },
};

export const TEST_TRACK_SURFACE_ZONES: Array<{
  startZ: number;
  endZ: number;
  surface: SurfaceType;
}> = [
  { startZ: 0, endZ: -1_800, surface: "asphalt" },
  { startZ: -1_800, endZ: -3_600, surface: "wet-asphalt" },
  { startZ: -3_600, endZ: -5_400, surface: "gravel" },
  { startZ: -5_400, endZ: -7_200, surface: "snow-ice" },
  { startZ: -7_200, endZ: -9_000, surface: "sand" },
  { startZ: -9_000, endZ: -10_200, surface: "wet-travertine" },
  { startZ: -10_200, endZ: -11_100, surface: "grass" },
  { startZ: -11_100, endZ: -12_000, surface: "asphalt" },
];
