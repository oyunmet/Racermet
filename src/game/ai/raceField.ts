import { AI_RACERS, type AiRacerProfile } from "../../data/aiRacers";
import { VEHICLE_PHYSICS } from "../../constants/vehiclePhysics";
import { resolveVehicleCollision } from "../physics/arcadePhysics";
import { sampleTrackAtDistance, type SplineTrack } from "../track/splineTrack";
import { clamp, type VehicleMotionState } from "../vehicleMotion";

export type AiRacerState = AiRacerProfile & {
  distance: number;
  speedMps: number;
  lateralOffset: number;
  targetLateralOffset: number;
  finished: boolean;
  collisionCooldownSeconds: number;
};

export type TrafficVehicleKind = "minibus" | "kamyonet" | "sedan";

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
};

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
];

export function createRaceField(profiles: readonly AiRacerProfile[] = AI_RACERS): RaceFieldState {
  return {
    racers: profiles.map((profile, index) => {
      const row = Math.floor(index / 2);
      const side: -1 | 1 = index % 2 === 0 ? -1 : 1;
      return {
        ...profile,
        distance: -8 - row * 8,
        speedMps: 0,
        lateralOffset: side * 2.8,
        targetLateralOffset: side * 2.8,
        finished: false,
        collisionCooldownSeconds: 0,
      };
    }),
    traffic: TRAFFIC_SEEDS.map((vehicle) => ({
      ...vehicle,
      collisionCooldownSeconds: 0,
    })),
    elapsedSeconds: 0,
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
  const obstacles = [...traffic, ...racers].filter(
    (other) =>
      other.id !== vehicle.id &&
      other.distance > vehicle.distance &&
      other.distance - vehicle.distance < 18 &&
      Math.abs(other.lateralOffset - vehicle.lateralOffset) < 2.3,
  );
  const leadVehicle = obstacles.reduce<TrafficVehicleState | AiRacerState | null>(
    (nearest, other) =>
      nearest === null || other.distance < nearest.distance ? other : nearest,
    null,
  );
  return leadVehicle
    ? Math.min(vehicle.cruiseSpeedMps, leadVehicle.speedMps - 2)
    : vehicle.cruiseSpeedMps;
}

export function stepRaceField(
  field: RaceFieldState,
  track: SplineTrack,
  player: VehicleMotionState,
  deltaSeconds: number,
): void {
  const delta = clamp(deltaSeconds, 0, 1 / 30);
  if (delta === 0) return;
  field.elapsedSeconds += delta;

  for (const vehicle of field.traffic) {
    vehicle.collisionCooldownSeconds = Math.max(0, vehicle.collisionCooldownSeconds - delta);
    const targetSpeed = Math.max(9, trafficTargetSpeed(vehicle, field.traffic, field.racers));
    vehicle.speedMps = moveToward(vehicle.speedMps, targetSpeed, 2.4 * delta);
    vehicle.distance += vehicle.speedMps * delta;
  }

  const obstacles: Array<Pick<AiRacerState, "id" | "distance" | "lateralOffset" | "speedMps">> = [
    ...field.racers,
    ...field.traffic,
  ];
  const roadLimit = track.roadWidth / 2 - 1.5;
  const finishDistance = track.length * track.lapCount;

  for (const racer of field.racers) {
    racer.collisionCooldownSeconds = Math.max(0, racer.collisionCooldownSeconds - delta);
    if (racer.finished) {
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
    let targetOffset = 0;

    const obstacleAhead = obstacles
      .filter(
        (obstacle) =>
          obstacle.id !== racer.id &&
          obstacle.distance > racer.distance &&
          obstacle.distance - racer.distance < 25,
      )
      .sort((first, second) => first.distance - second.distance)[0];

    if (obstacleAhead) {
      const gap = obstacleAhead.distance - racer.distance;
      const sameLane = Math.abs(obstacleAhead.lateralOffset - racer.lateralOffset) < 3.4;
      if (sameLane && racer.aggression >= 0.5 && gap > 5) {
        const passOffset = obstacleAhead.lateralOffset + racer.passSide * 3.4;
        targetOffset = clamp(passOffset, -roadLimit, roadLimit);
      } else if (sameLane) {
        targetOffset = clamp(obstacleAhead.lateralOffset + racer.passSide * 3.6, -roadLimit, roadLimit);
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
    racer.finished = racer.distance >= finishDistance;
  }

  resolvePlayerContacts(field, track, player);
}

function resolvePlayerContacts(
  field: RaceFieldState,
  track: SplineTrack,
  player: VehicleMotionState,
): void {
  const others = [...field.racers, ...field.traffic];
  for (const other of others) {
    const longitudinalGap = Math.abs(other.distance - player.distanceAlongTrack);
    const lateralGap = Math.abs(other.lateralOffset - player.lateralOffset);
    if (longitudinalGap >= 3.8 || lateralGap >= 1.9 || player.collisionCooldown > 0) continue;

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
  return field.racers.filter((racer) => racer.distance > player.distanceAlongTrack).length + 1;
}
