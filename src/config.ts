export const CAR = {
  MAX_SPEED: 60,
  ACCELERATION: 25,
  BRAKE: 40,
  REVERSE_SPEED: 15,
  STEER_MAX: 0.5,
  STEER_SPEED: 2.5,
  STEER_SPEED_FACTOR: 0.6,
  DRIFT_FACTOR: 0.85,
  NITRO_BOOST: 1.8,
  NITRO_DURATION: 3,
  MASS: 1200,
  FRICTION: 0.92,
  LATERAL_GRIP: 0.9,
} as const;

export const CAMERA = {
  FOLLOW_DISTANCE: 7,
  FOLLOW_HEIGHT: 3,
  LERP: 0.1,
  FOV_MIN: 45,
  FOV_MAX: 70,
} as const;

export const COLORS = {
  BODY: 0xff2244,
  WINDOW: 0x222244,
  WHEEL: 0x111111,
} as const;

export const TRACK = {
  CONTROL_POINTS: [
    [0, 0, 0],
    [25, 0, 30],
    [55, 0, 20],
    [80, 0, 50],
    [70, 0, 90],
    [40, 0, 110],
    [0, 0, 100],
    [-40, 0, 80],
    [-60, 0, 50],
    [-50, 0, 10],
    [-30, 0, -20],
    [0, 0, -40],
  ],
  WIDTH: 14,
  CURB_WIDTH: 1,
  BARRIER_OFFSET: 10,
  CHECKPOINT_COUNT: 8,
  OFF_TRACK_MARGIN: 1.5,
  BARRIER_HIT_DISTANCE: 2.5,
  OFF_TRACK_SPEED_FACTOR: 0.96,
  BARRIER_SPEED_FACTOR: 0.5,
} as const;

export const SCENERY = {
  MAX_OBJECTS: 150,
  MIN_DISTANCE_FROM_TRACK: 12,
  SMALL_INTERVAL: 10,
  SEED: 12345,
} as const;
