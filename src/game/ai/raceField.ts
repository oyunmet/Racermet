import { AI_RACERS, type AiRacerProfile } from "../../data/aiRacers";
import { VEHICLE_PHYSICS } from "../../constants/vehiclePhysics";
import { resolveVehicleCollision } from "../physics/arcadePhysics";
import {
  RACE_GRID_COLUMN_OFFSET_M,
  RACE_GRID_ROW_SPACING_M,
} from "../track/raceStart";
import { sampleTrackAtDistance, type SplineTrack } from "../track/splineTrack";
import { clamp, type DriveControls, type VehicleMotionState } from "../vehicleMotion";

export type AiRacerState = AiRacerProfile & {
  distance: number;
  speedMps: number;
  preferredLane: -1 | 1;
  lateralOffset: number;
  targetLateralOffset: number;
  finished: boolean;
  finishTimeSeconds: number | null;
  eliminated: boolean;
  collisionCooldownSeconds: number;
  collisionPulseSeconds: number;
  skidStrength: number;
  skidMarkCooldownSeconds: number;
  skidMarkCursor: number;
  skidMarks: AiTireMark[];
};

export type AiTireMark = {
  x: number;
  z: number;
  elevation: number;
  heading: number;
  remainingSeconds: number;
};

export type TrafficVehicleKind = "minibus" | "kamyonet" | "sedan" | "truck";

export type TrafficVehicleState = {
  id: string;
  name: string;
  kind: TrafficVehicleKind;
  color: string;
  distance: number;
  speedMps: number;
  cruiseSpeedMps: number;
  lateralOffset: number;
  targetLateralOffset: number;
  collisionCooldownSeconds: number;
};

export type RaceFieldState = {
  racers: AiRacerState[];
  traffic: TrafficVehicleState[];
  elapsedSeconds: number;
  nearMissCooldownSeconds: number;
  nearMissPulseSeconds: number;
  trackLength: number;
  checkpointDistances: number[];
  playerPosition: number;
  playerPositionInitialized: boolean;
  playerGapSeconds: number | null;
  playerGapRacerId: string | null;
  playerGapKind: PlayerRaceGap["kind"] | null;
};

export type RaceFieldOptions = {
  racerCount?: number;
  trafficCount?: number;
  chaseTarget?: boolean;
};

type RaceObstacle = Pick<
  AiRacerState,
  "id" | "distance" | "lateralOffset" | "speedMps" | "collisionCooldownSeconds"
> & Partial<Pick<AiRacerState, "collisionPulseSeconds" | "skidStrength">>;

const AI_LANE_OFFSET_M = 2.35;
const AI_PASS_OFFSET_M = 3.4;
export const AI_TIRE_MARK_CAPACITY = 48;
const AI_TIRE_MARK_LIFETIME_S = 3.6;
const AI_TIRE_MARK_INTERVAL_S = 0.12;
const PLAYER_DRAFT_MAX_DISTANCE_M = 20;
const PLAYER_NEAR_MISS_COOLDOWN_S = 1.35;
const PLAYER_NEAR_MISS_PULSE_S = 1.1;
const RACE_GAP_SWITCH_HYSTERESIS_M = 3;

const TRAFFIC_SEEDS: Omit<TrafficVehicleState, "collisionCooldownSeconds">[] = [
  {
    id: "traffic-minibus",
    name: "Dolmuş",
    kind: "minibus",
    color: "#D8B451",
    distance: 92,
    speedMps: 18,
    cruiseSpeedMps: 18,
    lateralOffset: -4.15,
    targetLateralOffset: -4.15,
  },
  {
    id: "traffic-kamyonet",
    name: "Kamyonet",
    kind: "kamyonet",
    color: "#8294A3",
    distance: 236,
    speedMps: 16,
    cruiseSpeedMps: 16,
    lateralOffset: 4.15,
    targetLateralOffset: 4.15,
  },
  {
    id: "traffic-sedan",
    name: "Sivil araç",
    kind: "sedan",
    color: "#A8B1B8",
    distance: 398,
    speedMps: 20,
    cruiseSpeedMps: 20,
    lateralOffset: -4.15,
    targetLateralOffset: -4.15,
  },
  {
    id: "traffic-truck",
    name: "Kervan Kamyonu",
    kind: "truck",
    color: "#8D7560",
    distance: 535,
    speedMps: 14,
    cruiseSpeedMps: 14,
    lateralOffset: 4.15,
    targetLateralOffset: 4.15,
  },
];

export function createRaceField(
  profiles: readonly AiRacerProfile[] = AI_RACERS,
  options: RaceFieldOptions = {},
): RaceFieldState {
  const racers = profiles.slice(0, options.racerCount ?? profiles.length).map((profile, index) => {
    const row = Math.floor(index / 2);
    const side: -1 | 1 = index % 2 === 0 ? -1 : 1;
    const chaseTarget = options.chaseTarget && index === 0;
    return {
      ...profile,
      ...(chaseTarget ? { maxSpeedMps: profile.maxSpeedMps * 0.84 } : {}),
      distance: chaseTarget ? 120 : -RACE_GRID_ROW_SPACING_M * (row + 1),
      speedMps: 0,
      preferredLane: side,
      lateralOffset: side * RACE_GRID_COLUMN_OFFSET_M,
      targetLateralOffset: side * RACE_GRID_COLUMN_OFFSET_M,
      finished: false,
      finishTimeSeconds: null,
      eliminated: false,
      collisionCooldownSeconds: 0,
      collisionPulseSeconds: 0,
      skidStrength: 0,
      skidMarkCooldownSeconds: 0,
      skidMarkCursor: 0,
      skidMarks: Array.from({ length: AI_TIRE_MARK_CAPACITY }, () => ({
        x: 0,
        z: 0,
        elevation: 0,
        heading: 0,
        remainingSeconds: 0,
      })),
    };
  });
  const trafficCount = Math.max(0, options.trafficCount ?? 3);
  const traffic = Array.from({ length: trafficCount }, (_, index) => {
    const seed = TRAFFIC_SEEDS[index % TRAFFIC_SEEDS.length]!;
    const lane: -1 | 1 = index % 2 === 0 ? -1 : 1;
    return {
      ...seed,
      id: `traffic-${index + 1}`,
      distance: 55 + index * 78,
      speedMps: seed.speedMps,
      cruiseSpeedMps: seed.cruiseSpeedMps,
      lateralOffset: lane * 4.15,
      targetLateralOffset: lane * 4.15,
      collisionCooldownSeconds: 0,
    };
  });
  return {
    racers,
    traffic,
    elapsedSeconds: 0,
    nearMissCooldownSeconds: 0,
    nearMissPulseSeconds: 0,
    trackLength: 0,
    checkpointDistances: [],
    playerPosition: racers.length + 1,
    playerPositionInitialized: false,
    playerGapSeconds: null,
    playerGapRacerId: null,
    playerGapKind: null,
  };
}

function wrapAngle(angle: number): number {
  return ((angle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
}

function moveToward(current: number, target: number, maxDelta: number): number {
  return current + clamp(target - current, -maxDelta, maxDelta);
}

function resolveRacerContacts(racers: AiRacerState[], roadLimit: number): void {
  for (let leftIndex = 0; leftIndex < racers.length; leftIndex += 1) {
    const left = racers[leftIndex]!;
    if (left.finished || left.eliminated || left.collisionCooldownSeconds > 0) continue;

    for (let rightIndex = leftIndex + 1; rightIndex < racers.length; rightIndex += 1) {
      const right = racers[rightIndex]!;
      if (right.finished || right.eliminated || right.collisionCooldownSeconds > 0) continue;
      if (
        Math.abs(left.distance - right.distance) >= 3.8 ||
        Math.abs(left.lateralOffset - right.lateralOffset) >= 1.9
      ) {
        continue;
      }

      const impact = 0.8 + Math.min(2.2, Math.abs(left.speedMps - right.speedMps) * 0.16);
      const separationDirection = left.lateralOffset <= right.lateralOffset ? -1 : 1;
      const separation = Math.min(0.8, 0.52 + impact * 0.08);
      left.speedMps = Math.max(7, left.speedMps - impact);
      right.speedMps = Math.max(7, right.speedMps - impact);
      left.lateralOffset = clamp(
        left.lateralOffset + separationDirection * separation,
        -roadLimit,
        roadLimit,
      );
      right.lateralOffset = clamp(
        right.lateralOffset - separationDirection * separation,
        -roadLimit,
        roadLimit,
      );
      left.targetLateralOffset = left.lateralOffset;
      right.targetLateralOffset = right.lateralOffset;
      left.collisionCooldownSeconds = 0.65;
      right.collisionCooldownSeconds = 0.65;
      left.collisionPulseSeconds = 0.42;
      right.collisionPulseSeconds = 0.42;
      left.skidStrength = Math.max(left.skidStrength, 0.72);
      right.skidStrength = Math.max(right.skidStrength, 0.72);
      break;
    }
  }
}

function stepRacerTireMarks(racer: AiRacerState, track: SplineTrack, delta: number): void {
  racer.skidMarkCooldownSeconds = Math.max(0, racer.skidMarkCooldownSeconds - delta);
  for (const mark of racer.skidMarks) {
    mark.remainingSeconds = Math.max(0, mark.remainingSeconds - delta);
  }
  if (racer.skidStrength < 0.34 || racer.skidMarkCooldownSeconds > 0) return;

  const point = sampleTrackAtDistance(track, racer.distance - 1.2);
  for (const side of [-1, 1]) {
    const mark = racer.skidMarks[racer.skidMarkCursor];
    if (!mark) throw new Error("AI tire mark buffer is incomplete.");
    racer.skidMarkCursor = (racer.skidMarkCursor + 1) % racer.skidMarks.length;
    const lateralOffset = racer.lateralOffset + side * 0.72;
    mark.x = point.x + point.normalX * lateralOffset;
    mark.z = point.z + point.normalZ * lateralOffset;
    mark.elevation = point.elevation;
    mark.heading = point.heading;
    mark.remainingSeconds = AI_TIRE_MARK_LIFETIME_S;
  }
  racer.skidMarkCooldownSeconds = AI_TIRE_MARK_INTERVAL_S;
}

function trafficTargetSpeed(
  vehicle: TrafficVehicleState,
  traffic: readonly TrafficVehicleState[],
  racers: readonly AiRacerState[],
): number {
  let leadDistance = Number.POSITIVE_INFINITY;
  let leadSpeed = vehicle.cruiseSpeedMps;

  for (const other of traffic) {
    const gap = other.distance - vehicle.distance;
    if (
      other.id !== vehicle.id &&
      gap > 0 &&
      gap < 18 &&
      Math.abs(other.lateralOffset - vehicle.lateralOffset) < 2.3 &&
      other.distance < leadDistance
    ) {
      leadDistance = other.distance;
      leadSpeed = other.speedMps;
    }
  }
  for (const other of racers) {
    const gap = other.distance - vehicle.distance;
    if (
      !other.eliminated &&
      gap > 0 &&
      gap < 18 &&
      Math.abs(other.lateralOffset - vehicle.lateralOffset) < 2.3 &&
      other.distance < leadDistance
    ) {
      leadDistance = other.distance;
      leadSpeed = other.speedMps;
    }
  }

  return Number.isFinite(leadDistance)
    ? Math.min(vehicle.cruiseSpeedMps, leadSpeed - 2)
    : vehicle.cruiseSpeedMps;
}

export function stepRaceField(
  field: RaceFieldState,
  track: SplineTrack,
  player: VehicleMotionState,
  deltaSeconds: number,
  controls?: DriveControls,
): void {
  if (!Number.isFinite(deltaSeconds)) return;
  const delta = clamp(deltaSeconds, 0, 1 / 30);
  if (delta === 0) return;
  field.trackLength = track.length;
  field.checkpointDistances = track.checkpoints.map(({ distance }) => distance);
  if (!Number.isFinite(player.distanceAlongTrack)) player.distanceAlongTrack = 0;
  if (!Number.isFinite(player.speedMps) || player.speedMps < 0) player.speedMps = 0;
  for (const racer of field.racers) {
    if (!Number.isFinite(racer.distance)) racer.distance = 0;
    if (!Number.isFinite(racer.speedMps) || racer.speedMps < 0) racer.speedMps = 0;
    if (!Number.isFinite(racer.lateralOffset)) {
      racer.lateralOffset = racer.preferredLane * AI_LANE_OFFSET_M;
    }
    if (!Number.isFinite(racer.targetLateralOffset)) {
      racer.targetLateralOffset = racer.lateralOffset;
    }
  }
  for (const vehicle of field.traffic) {
    if (!Number.isFinite(vehicle.distance)) vehicle.distance = 0;
    if (!Number.isFinite(vehicle.speedMps) || vehicle.speedMps < 0) vehicle.speedMps = 0;
    if (!Number.isFinite(vehicle.lateralOffset)) vehicle.lateralOffset = 0;
    if (!Number.isFinite(vehicle.targetLateralOffset)) {
      vehicle.targetLateralOffset = vehicle.lateralOffset;
    }
  }
  field.elapsedSeconds += delta;
  field.nearMissCooldownSeconds = Math.max(0, field.nearMissCooldownSeconds - delta);
  field.nearMissPulseSeconds = Math.max(0, field.nearMissPulseSeconds - delta);

  for (const vehicle of field.traffic) {
    vehicle.collisionCooldownSeconds = Math.max(0, vehicle.collisionCooldownSeconds - delta);
    const targetSpeed = Math.max(9, trafficTargetSpeed(vehicle, field.traffic, field.racers));
    vehicle.speedMps = moveToward(vehicle.speedMps, targetSpeed, 2.4 * delta);
    vehicle.distance += vehicle.speedMps * delta;
  }

  const obstacles: RaceObstacle[] = [];
  for (const racer of field.racers) {
    if (!racer.eliminated) obstacles.push(racer);
  }
  for (const vehicle of field.traffic) obstacles.push(vehicle);
  const roadLimit = track.roadWidth / 2 - 1.5;
  const finishDistance = track.length * track.lapCount;

  for (const racer of field.racers) {
    racer.collisionCooldownSeconds = Math.max(0, racer.collisionCooldownSeconds - delta);
    racer.collisionPulseSeconds = Math.max(0, racer.collisionPulseSeconds - delta);
    if (racer.finished || racer.eliminated) {
      racer.skidStrength = moveToward(racer.skidStrength, 0, delta * 4);
      stepRacerTireMarks(racer, track, delta);
      racer.speedMps = Math.max(
        0,
        racer.speedMps - VEHICLE_PHYSICS.brakeDecelerationMps2 * delta,
      );
      continue;
    }

    const point = sampleTrackAtDistance(track, racer.distance);
    const lookAhead = sampleTrackAtDistance(track, racer.distance + 24);
    const turnSeverity = clamp(Math.abs(wrapAngle(lookAhead.heading - point.heading)) / 0.65, 0, 1);
    const cornerPenalty = turnSeverity * (0.12 + (1 - racer.cornerSkill) * 0.23);
    const playerGap = player.distanceAlongTrack - racer.distance;
    const rubberBand = clamp(playerGap / 150, -1, 1) * racer.rubberBandStrength;
    let targetSpeed = racer.maxSpeedMps * (1 - cornerPenalty + rubberBand);
    let targetOffset = racer.preferredLane * AI_LANE_OFFSET_M;

    let obstacleAhead: RaceObstacle | undefined;
    let closestGap = 25;
    for (const obstacle of obstacles) {
      const gap = obstacle.distance - racer.distance;
      if (
        obstacle.id !== racer.id &&
        gap > 0 &&
        gap < closestGap &&
        Math.abs(obstacle.lateralOffset - targetOffset) < AI_PASS_OFFSET_M
      ) {
        closestGap = gap;
        obstacleAhead = obstacle;
      }
    }

    if (obstacleAhead) {
      const gap = closestGap;
      const sameLane = Math.abs(obstacleAhead.lateralOffset - targetOffset) < 2.6;
      if (sameLane && racer.aggression >= 0.5 && gap > 5) {
        const passOffset = clamp(
          obstacleAhead.lateralOffset + racer.passSide * AI_PASS_OFFSET_M,
          -roadLimit,
          roadLimit,
        );
        let passLaneBlocked = false;
        for (const obstacle of obstacles) {
          if (
            obstacle.id !== racer.id &&
            obstacle.id !== obstacleAhead.id &&
            Math.abs(obstacle.distance - racer.distance) < 8 &&
            Math.abs(obstacle.lateralOffset - passOffset) < 2.3
          ) {
            passLaneBlocked = true;
            break;
          }
        }
        if (!passLaneBlocked) {
          targetOffset = passOffset;
        } else {
          targetSpeed = Math.min(targetSpeed, obstacleAhead.speedMps - 2.2);
        }
      } else if (sameLane) {
        targetOffset = clamp(
          obstacleAhead.lateralOffset + racer.passSide * AI_PASS_OFFSET_M,
          -roadLimit,
          roadLimit,
        );
        targetSpeed = Math.min(targetSpeed, obstacleAhead.speedMps - 2.2);
      }
    }

    const playerClosingGap = racer.distance - player.distanceAlongTrack;
    const playerIsClosing =
      playerClosingGap > -8 &&
      playerClosingGap < 24 &&
      player.speedMps > racer.speedMps + 1.5 &&
      Math.abs(player.lateralOffset - racer.lateralOffset) < 3.4;
    if (playerIsClosing) {
      const playerSide =
        Math.sign(player.lateralOffset) || -racer.preferredLane;
      const yieldOffsets = [playerSide * roadLimit, -playerSide * roadLimit];
      const clearYieldOffset = yieldOffsets.find((offset) =>
        obstacles.every(
          (obstacle) =>
            obstacle.id === racer.id ||
            Math.abs(obstacle.distance - racer.distance) >= 8 ||
            Math.abs(obstacle.lateralOffset - offset) >= 2.3,
        ),
      );
      if (clearYieldOffset !== undefined) {
        targetOffset = clearYieldOffset;
      }
    }

    const mistakeSignal = Math.sin(field.elapsedSeconds * 0.71 + racer.maxSpeedMps * 0.19);
    const mistakeThreshold = 1 - racer.errorRate * 0.16;
    if (mistakeSignal > mistakeThreshold) {
      targetSpeed *= 0.84;
      targetOffset = clamp(targetOffset + racer.passSide * 0.7, -roadLimit, roadLimit);
    }

    targetSpeed = clamp(targetSpeed, 8, racer.maxSpeedMps * 1.08);
    const acceleration = targetSpeed > racer.speedMps ? 3.5 : 7.5 + racer.cornerSkill * 2;
    racer.speedMps = moveToward(racer.speedMps, targetSpeed, acceleration * delta);
    racer.targetLateralOffset = targetOffset;
    racer.lateralOffset = moveToward(
      racer.lateralOffset,
      targetOffset,
      (1.2 + racer.aggression * 1.5) * delta,
    );
    racer.lateralOffset = clamp(racer.lateralOffset, -roadLimit, roadLimit);
    const laneChangeStress = Math.abs(targetOffset - racer.lateralOffset) * 0.3;
    const cornerStress = turnSeverity * (1 - racer.cornerSkill) * 1.8;
    const mistakeStress = mistakeSignal > mistakeThreshold ? 0.78 : 0;
    const targetSkidStrength = clamp(
      Math.max(laneChangeStress, cornerStress, mistakeStress),
      0,
      1,
    );
    racer.skidStrength = moveToward(racer.skidStrength, targetSkidStrength, delta * 4);
    racer.distance += racer.speedMps * delta;
    stepRacerTireMarks(racer, track, delta);
    if (!racer.finished && racer.distance >= finishDistance) {
      racer.finished = true;
      racer.finishTimeSeconds = field.elapsedSeconds;
    }
  }

  resolveRacerContacts(field.racers, roadLimit);

  if (controls) {
    updatePlayerRaceBonuses(field, player, controls, obstacles);
  }
  resolvePlayerContacts(field, track, player, controls, obstacles);
  updatePlayerRacePosition(player, field);
  updatePlayerRaceGap(player, field, delta);
}

function updatePlayerRaceBonuses(
  field: RaceFieldState,
  player: VehicleMotionState,
  controls: DriveControls,
  obstacles: readonly RaceObstacle[],
): void {
  let strongestDraft = 0;
  let nearMissDetected = false;

  for (const other of obstacles) {
    const longitudinalGap = other.distance - player.distanceAlongTrack;
    const lateralGap = Math.abs(other.lateralOffset - player.lateralOffset);

    if (
      longitudinalGap > 3 &&
      longitudinalGap < PLAYER_DRAFT_MAX_DISTANCE_M &&
      lateralGap < 3.4
    ) {
      const distanceFactor =
        (PLAYER_DRAFT_MAX_DISTANCE_M - longitudinalGap) / (PLAYER_DRAFT_MAX_DISTANCE_M - 3);
      const alignmentFactor = 1 - lateralGap / 3.4;
      strongestDraft = Math.max(
        strongestDraft,
        clamp(distanceFactor * alignmentFactor, 0, 1),
      );
    }

    if (
      !nearMissDetected &&
      field.nearMissCooldownSeconds === 0 &&
      player.speedMps > 14 &&
      Math.abs(player.speedMps - other.speedMps) > 2 &&
      Math.abs(longitudinalGap) >= 3.8 &&
      Math.abs(longitudinalGap) < 6.8 &&
      lateralGap >= 1.9 &&
      lateralGap < 4
    ) {
      controls.nearMissBoost = Math.max(controls.nearMissBoost, 1);
      field.nearMissCooldownSeconds = PLAYER_NEAR_MISS_COOLDOWN_S;
      field.nearMissPulseSeconds = PLAYER_NEAR_MISS_PULSE_S;
      nearMissDetected = true;
    }
  }

  controls.slipstream = strongestDraft;
}

function resolvePlayerContacts(
  field: RaceFieldState,
  track: SplineTrack,
  player: VehicleMotionState,
  controls?: DriveControls,
  obstacles: readonly RaceObstacle[] = [],
): void {
  for (const other of obstacles) {
    const longitudinalGap = Math.abs(other.distance - player.distanceAlongTrack);
    const lateralGap = Math.abs(other.lateralOffset - player.lateralOffset);
    if (
      longitudinalGap >= 3.8 ||
      lateralGap >= 1.9 ||
      player.collisionCooldown > 0 ||
      other.collisionCooldownSeconds > 0
    ) {
      continue;
    }

    if (controls) {
      controls.slipstream = 0;
    }
    resolveVehicleCollision(player, {
      impactSpeedMps: Math.max(3, Math.abs(player.speedMps - other.speedMps)),
      lateralImpulse: Math.sign(player.lateralOffset - other.lateralOffset || 1) * 2.2,
    });
    other.speedMps *= 0.72;
    other.collisionCooldownSeconds = 0.7;
    if (other.collisionPulseSeconds !== undefined) {
      other.collisionPulseSeconds = 0.42;
      other.skidStrength = Math.max(other.skidStrength ?? 0, 0.72);
    }
    if ("finished" in other) {
      const separationDirection =
        Math.sign(other.lateralOffset - player.lateralOffset) ||
        Math.sign(player.lateralOffset) ||
        1;
      other.lateralOffset = clamp(
        other.lateralOffset + separationDirection * 1.6,
        -(track.roadWidth / 2 - 1.5),
        track.roadWidth / 2 - 1.5,
      );
    }
    break;
  }
}

export type PlayerRaceGap = {
  racerName: string;
  seconds: number;
  kind: "to-ahead" | "lead-over";
};

type RaceProgress = {
  lap: number;
  checkpoint: number;
  segmentMeters: number;
  score: number;
};

type RaceGapTarget = PlayerRaceGap & {
  racerId: string;
};

function getRaceProgress(
  distance: number,
  field: RaceFieldState,
  options: {
    checkpointIndex?: number;
    lapsCompleted?: number;
    startLineCrossed?: boolean;
  } = {},
): RaceProgress {
  const safeDistance = Number.isFinite(distance) ? distance : 0;
  const length = field.trackLength;
  if (!Number.isFinite(length) || length <= 0) {
    return { lap: 0, checkpoint: 0, segmentMeters: safeDistance, score: safeDistance };
  }
  if (safeDistance < 0 && options.startLineCrossed !== true) {
    return { lap: -1, checkpoint: 0, segmentMeters: safeDistance, score: safeDistance };
  }

  const localDistance = ((safeDistance % length) + length) % length;
  const checkpoints = field.checkpointDistances;
  const derivedCheckpoint = checkpoints.filter((checkpoint) => checkpoint <= localDistance).length;
  const checkpoint = clamp(
    Number.isFinite(options.checkpointIndex) ? options.checkpointIndex! : derivedCheckpoint,
    0,
    checkpoints.length,
  );
  const previousGate = checkpoint === 0 ? 0 : checkpoints[checkpoint - 1] ?? 0;
  const nextGate = checkpoints[checkpoint] ?? length;
  const segmentMeters = clamp(localDistance - previousGate, 0, Math.max(0, nextGate - previousGate));
  const lap =
    options.lapsCompleted !== undefined && Number.isFinite(options.lapsCompleted)
      ? Math.max(0, options.lapsCompleted)
      : Math.floor(safeDistance / length);
  return {
    lap,
    checkpoint,
    segmentMeters,
    score: lap * length + previousGate + segmentMeters,
  };
}

function getPlayerProgress(player: VehicleMotionState, field: RaceFieldState): RaceProgress {
  return getRaceProgress(player.distanceAlongTrack, field, {
    checkpointIndex: player.checkpointIndex,
    lapsCompleted: player.lapsCompleted,
    startLineCrossed: player.startLineCrossed,
  });
}

function getRacerProgress(racer: AiRacerState, field: RaceFieldState): RaceProgress {
  return getRaceProgress(racer.distance, field);
}

function updatePlayerRacePosition(player: VehicleMotionState, field: RaceFieldState): void {
  const activeRacers = field.racers.filter((racer) => !racer.eliminated);
  let position: number;
  if (player.finished) {
    const raceTime = Number.isFinite(player.raceTimeSeconds) ? player.raceTimeSeconds : Infinity;
    position =
      activeRacers.filter(
        (racer) =>
          racer.finished &&
          Number.isFinite(racer.finishTimeSeconds) &&
          racer.finishTimeSeconds! < raceTime,
      ).length + 1;
  } else {
    const playerProgress = getPlayerProgress(player, field);
    const racersAhead = activeRacers.filter((racer) => {
      if (racer.finished) return true;
      const racerProgress = getRacerProgress(racer, field);
      const difference = racerProgress.score - playerProgress.score;
      const tiedStartingSlot =
        !player.startLineCrossed &&
        Math.abs(difference) < 0.001 &&
        racer.distance <= 0;
      return difference > 0 || tiedStartingSlot;
    });
    position = racersAhead.length + 1;
    if (field.playerPositionInitialized && position !== field.playerPosition) {
      const margin = 2.5;
      const threshold =
        position < field.playerPosition
          ? playerProgress.score - margin
          : playerProgress.score + margin;
      position =
        activeRacers.filter((racer) => {
          if (racer.finished) return true;
          const difference = getRacerProgress(racer, field).score - threshold;
          const tiedStartingSlot =
            !player.startLineCrossed &&
            Math.abs(difference) < 0.001 &&
            racer.distance <= 0;
          return difference > 0 || tiedStartingSlot;
        }).length + 1;
    }
  }

  const boundedPosition = clamp(
    Number.isFinite(position) ? Math.round(position) : field.racers.length + 1,
    1,
    Math.max(1, activeRacers.length + 1),
  );
  field.playerPosition = boundedPosition;
  field.playerPositionInitialized = true;
}

export function getPlayerRacePosition(
  player: VehicleMotionState,
  field: RaceFieldState,
): number {
  updatePlayerRacePosition(player, field);
  return field.playerPosition;
}

function calculatePlayerRaceGap(
  player: VehicleMotionState,
  field: RaceFieldState,
): RaceGapTarget | null {
  const progress = getPlayerProgress(player, field);
  const activeRacers = field.racers.filter(
    (racer) => !racer.eliminated && Number.isFinite(racer.distance),
  );

  let target: AiRacerState | undefined;
  let kind: PlayerRaceGap["kind"] = "to-ahead";
  if (player.finished) {
    target = activeRacers
      .filter(
        (racer) =>
          racer.finished &&
          Number.isFinite(racer.finishTimeSeconds) &&
          racer.finishTimeSeconds! < player.raceTimeSeconds,
      )
      .sort((left, right) => right.finishTimeSeconds! - left.finishTimeSeconds!)[0];
  } else {
    const rankMargin = 2.5;
    if (field.playerPosition > 1) {
      kind = "to-ahead";
      target = activeRacers
        .filter(
          (racer) => {
            if (racer.finished) return true;
            const difference = getRacerProgress(racer, field).score - progress.score;
            return Math.abs(difference) > 0.001 && difference > -rankMargin;
          },
        )
        .sort(
          (left, right) =>
            getRacerProgress(left, field).score - getRacerProgress(right, field).score,
        )[0];
    } else {
      kind = "lead-over";
      target = activeRacers
        .filter(
          (racer) => {
            const difference = getRacerProgress(racer, field).score - progress.score;
            return Math.abs(difference) > 0.001 && difference <= rankMargin;
          },
        )
        .sort(
          (left, right) =>
            getRacerProgress(right, field).score - getRacerProgress(left, field).score,
        )[0];
    }

    const previousTarget = activeRacers.find(
      (racer) => racer.id === field.playerGapRacerId,
    );
    if (target && previousTarget && field.playerGapKind === kind && previousTarget.id !== target.id) {
      const previousDifference =
        getRacerProgress(previousTarget, field).score - progress.score;
      const previousIsEligible =
        Math.abs(previousDifference) > 0.001 &&
        (kind === "to-ahead"
          ? previousTarget.finished || previousDifference > -rankMargin
          : previousDifference <= rankMargin);
      const nearestGap = Math.abs(getRacerProgress(target, field).score - progress.score);
      const previousGap = Math.abs(previousDifference);
      if (previousIsEligible && previousGap <= nearestGap + RACE_GAP_SWITCH_HYSTERESIS_M) {
        target = previousTarget;
      }
    }
  }
  if (!target) return null;

  const targetProgress = getRacerProgress(target, field);
  const meters = Math.abs(targetProgress.score - progress.score);
  const opponentSpeed = Number.isFinite(target.speedMps) ? Math.max(8, target.speedMps) : 8;
  const seconds = meters / opponentSpeed;
  if (!Number.isFinite(seconds)) return null;
  return {
    racerId: target.id,
    racerName: target.name,
    seconds: clamp(seconds, 0, 999),
    kind,
  };
}

function updatePlayerRaceGap(
  player: VehicleMotionState,
  field: RaceFieldState,
  delta: number,
): void {
  const target = calculatePlayerRaceGap(player, field);
  if (!target) {
    field.playerGapSeconds = null;
    field.playerGapRacerId = null;
    field.playerGapKind = null;
    return;
  }

  if (field.playerGapSeconds !== null && Number.isFinite(field.playerGapSeconds)) {
    const blend = 1 - Math.exp(-delta * 3.5);
    field.playerGapSeconds += (target.seconds - field.playerGapSeconds) * blend;
  } else {
    field.playerGapSeconds = target.seconds;
  }
  field.playerGapRacerId = target.racerId;
  field.playerGapKind = target.kind;
}

export function getPlayerRaceGap(
  player: VehicleMotionState,
  field: RaceFieldState,
): PlayerRaceGap | null {
  updatePlayerRacePosition(player, field);
  const target = calculatePlayerRaceGap(player, field);
  if (!target) return null;
  const seconds =
    field.playerGapSeconds !== null &&
    Number.isFinite(field.playerGapSeconds)
      ? field.playerGapSeconds
      : target.seconds;
  return {
    racerName: target.racerName,
    seconds: Number.isFinite(seconds) ? seconds : 0,
    kind: target.kind,
  };
}
