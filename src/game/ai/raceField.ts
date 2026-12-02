import { AI_RACERS, type AiRacerProfile } from "../../data/aiRacers";
import { VEHICLE_PHYSICS } from "../../constants/vehiclePhysics";
import { resolveVehicleCollision } from "../physics/arcadePhysics";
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
};

export type RaceFieldOptions = {
  racerCount?: number;
  trafficCount?: number;
  chaseTarget?: boolean;
};

type RaceObstacle = Pick<
  AiRacerState,
  "id" | "distance" | "lateralOffset" | "speedMps" | "collisionCooldownSeconds"
>;

const AI_LANE_OFFSET_M = 2.35;
const AI_PASS_OFFSET_M = 3.4;
const PLAYER_DRAFT_MAX_DISTANCE_M = 20;
const PLAYER_NEAR_MISS_COOLDOWN_S = 1.35;
const PLAYER_NEAR_MISS_PULSE_S = 1.1;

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
      distance: chaseTarget ? 120 : -8 - row * 8,
      speedMps: 0,
      preferredLane: side,
      lateralOffset: side * 2.8,
      targetLateralOffset: side * 2.8,
      finished: false,
      finishTimeSeconds: null,
      eliminated: false,
      collisionCooldownSeconds: 0,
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
  };
}

function wrapAngle(angle: number): number {
  return ((angle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
}

function moveToward(current: number, target: number, maxDelta: number): number {
  return current + clamp(target - current, -maxDelta, maxDelta);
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
  const delta = clamp(deltaSeconds, 0, 1 / 30);
  if (delta === 0) return;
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
    if (racer.finished || racer.eliminated) {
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
    racer.distance += racer.speedMps * delta;
    if (!racer.finished && racer.distance >= finishDistance) {
      racer.finished = true;
      racer.finishTimeSeconds = field.elapsedSeconds;
    }
  }

  if (controls) {
    updatePlayerRaceBonuses(field, player, controls, obstacles);
  }
  resolvePlayerContacts(field, track, player, controls, obstacles);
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
    if (longitudinalGap >= 3.8 || lateralGap >= 1.9 || player.collisionCooldown > 0) continue;

    if (controls) {
      controls.slipstream = 0;
    }
    resolveVehicleCollision(player, {
      impactSpeedMps: Math.max(3, Math.abs(player.speedMps - other.speedMps)),
      lateralImpulse: Math.sign(player.lateralOffset - other.lateralOffset || 1) * 2.2,
    });
    other.speedMps *= 0.72;
    other.collisionCooldownSeconds = 0.7;
    if ("finished" in other) {
      other.lateralOffset = clamp(
        other.lateralOffset + Math.sign(other.lateralOffset - player.lateralOffset || 1) * 1.1,
        -(track.roadWidth / 2 - 1.5),
        track.roadWidth / 2 - 1.5,
      );
    }
    break;
  }
}

export function getPlayerRacePosition(
  player: VehicleMotionState,
  field: RaceFieldState,
): number {
  return (
    field.racers.filter(
      (racer) =>
        !racer.eliminated &&
        (player.finished
          ? racer.finished &&
            racer.finishTimeSeconds !== null &&
            racer.finishTimeSeconds < player.raceTimeSeconds
          : racer.distance > player.distanceAlongTrack),
    ).length + 1
  );
}

export type PlayerRaceGap = {
  racerName: string;
  seconds: number;
  kind: "to-ahead" | "lead-over";
};

export function getPlayerRaceGap(
  player: VehicleMotionState,
  field: RaceFieldState,
): PlayerRaceGap | null {
  const activeRacers = field.racers.filter((racer) => !racer.eliminated);
  const ahead = activeRacers
    .filter((racer) => racer.distance > player.distanceAlongTrack)
    .sort((left, right) => left.distance - right.distance);
  const target = ahead[0] ??
    activeRacers
      .filter((racer) => racer.distance < player.distanceAlongTrack)
      .sort((left, right) => right.distance - left.distance)[0];
  if (!target) return null;

  const estimatedSpeedMps = Math.max(8, (player.speedMps + target.speedMps) / 2);
  return {
    racerName: target.name,
    seconds: Math.abs(target.distance - player.distanceAlongTrack) / estimatedSpeedMps,
    kind: ahead.length > 0 ? "to-ahead" : "lead-over",
  };
}
