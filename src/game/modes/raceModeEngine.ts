import { getRaceMode, type RaceModeId } from "../../data/raceModes";
import { getPlayerRacePosition, type RaceFieldState } from "../ai/raceField";
import type { SplineTrack } from "../track/splineTrack";
import type { VehicleMotionState } from "../vehicleMotion";

export type GhostSample = {
  timeSeconds: number;
  distance: number;
  lateralOffset: number;
};

export type TimeTrialRecord = {
  timeSeconds: number;
  samples: GhostSample[];
};

export type RaceModeOutcome = "won" | "lost" | null;

export type RaceModeRuntime = {
  modeId: RaceModeId;
  elapsedSeconds: number;
  outcome: RaceModeOutcome;
  nextEliminationSeconds: number;
  eliminatedCount: number;
  lastCheckpointIndex: number;
  radarSpeedsMps: number[];
  nearMissCount: number;
  previousNearMissPulse: number;
  chaseHoldSeconds: number;
  ghostRecord: TimeTrialRecord | null;
  ghostDistance: number | null;
  ghostLateralOffset: number | null;
  recordedSamples: GhostSample[];
  sampleAccumulator: number;
};

export type RaceModeHud = {
  title: string;
  detail: string;
  objective: string;
  ghostDistance: number | null;
  ghostLateralOffset: number | null;
  outcome: RaceModeOutcome;
};

const ELIMINATION_INTERVAL_SECONDS = 20;
const TIME_TRIAL_SAMPLE_INTERVAL_SECONDS = 0.5;
const RADAR_MINIMUM_SPEED_MPS = 110 / 3.6;
const SURVIVAL_DAMAGE_LIMIT = 35;
const CONVOY_TIME_LIMIT_SECONDS = 100;
const CHASE_DISTANCE_METERS = 22;
const CHASE_HOLD_SECONDS = 8;
const DRIFT_SCORE_TARGET = 5_000;

export function getRaceModeLapCount(modeId: RaceModeId, defaultLapCount: number): number {
  return getRaceMode(modeId).laps ?? defaultLapCount;
}

export function createRaceModeRuntime(
  modeId: RaceModeId,
  ghostRecord: TimeTrialRecord | null = null,
): RaceModeRuntime {
  return {
    modeId,
    elapsedSeconds: 0,
    outcome: null,
    nextEliminationSeconds: ELIMINATION_INTERVAL_SECONDS,
    eliminatedCount: 0,
    lastCheckpointIndex: 0,
    radarSpeedsMps: [],
    nearMissCount: 0,
    previousNearMissPulse: 0,
    chaseHoldSeconds: 0,
    ghostRecord,
    ghostDistance: null,
    ghostLateralOffset: null,
    recordedSamples: [],
    sampleAccumulator: 0,
  };
}

function finish(
  runtime: RaceModeRuntime,
  motion: VehicleMotionState,
  outcome: Exclude<RaceModeOutcome, null>,
): void {
  runtime.outcome = outcome;
  motion.finished = true;
}

function sampleGhostAtTime(
  samples: readonly GhostSample[],
  timeSeconds: number,
): GhostSample | null {
  if (samples.length === 0) return null;
  const first = samples[0]!;
  if (timeSeconds <= first.timeSeconds) return first;
  for (let index = 1; index < samples.length; index += 1) {
    const next = samples[index]!;
    const previous = samples[index - 1]!;
    if (timeSeconds <= next.timeSeconds) {
      const span = next.timeSeconds - previous.timeSeconds;
      const progress = span > 0 ? (timeSeconds - previous.timeSeconds) / span : 0;
      return {
        timeSeconds,
        distance: previous.distance + (next.distance - previous.distance) * progress,
        lateralOffset:
          previous.lateralOffset +
          (next.lateralOffset - previous.lateralOffset) * progress,
      };
    }
  }
  return samples[samples.length - 1]!;
}

function recordTimeTrialSample(runtime: RaceModeRuntime, motion: VehicleMotionState, delta: number): void {
  if (runtime.recordedSamples.length === 0) {
    runtime.recordedSamples.push({
      timeSeconds: 0,
      distance: 0,
      lateralOffset: 0,
    });
  }
  const record: GhostSample = {
    timeSeconds: runtime.elapsedSeconds,
    distance: motion.distanceAlongTrack,
    lateralOffset: motion.lateralOffset,
  };
  runtime.sampleAccumulator += delta;
  while (runtime.sampleAccumulator >= TIME_TRIAL_SAMPLE_INTERVAL_SECONDS) {
    runtime.sampleAccumulator -= TIME_TRIAL_SAMPLE_INTERVAL_SECONDS;
    runtime.recordedSamples.push(record);
  }
  if (motion.finished) {
    const last = runtime.recordedSamples[runtime.recordedSamples.length - 1];
    if (!last || last.distance !== record.distance) runtime.recordedSamples.push(record);
  }
}

function stepElimination(
  runtime: RaceModeRuntime,
  motion: VehicleMotionState,
  field: RaceFieldState,
): void {
  if (runtime.elapsedSeconds < runtime.nextEliminationSeconds) return;
  runtime.nextEliminationSeconds += ELIMINATION_INTERVAL_SECONDS;

  const activeRacers = field.racers.filter((racer) => !racer.eliminated);
  const standings = [
    { id: "player", distance: motion.distanceAlongTrack },
    ...activeRacers.map((racer) => ({ id: racer.id, distance: racer.distance })),
  ].sort((first, second) => first.distance - second.distance);
  const last = standings[0];
  if (!last) return;
  if (last.id === "player") {
    finish(runtime, motion, "lost");
    return;
  }

  const eliminated = activeRacers.find((racer) => racer.id === last.id);
  if (eliminated) {
    eliminated.eliminated = true;
    runtime.eliminatedCount += 1;
  }
  if (activeRacers.length <= 1) finish(runtime, motion, "won");
}

export function stepRaceMode(
  runtime: RaceModeRuntime,
  track: SplineTrack,
  motion: VehicleMotionState,
  field: RaceFieldState,
  deltaSeconds: number,
): void {
  if (runtime.outcome || !motion.raceStarted) return;
  const delta = Math.max(0, Math.min(deltaSeconds, 1 / 30));
  runtime.elapsedSeconds += delta;
  const mode = getRaceMode(runtime.modeId);

  if (runtime.modeId === "nitro-madness") motion.nitroCharge = 1;
  if (runtime.modeId === "time-trial") {
    recordTimeTrialSample(runtime, motion, delta);
    const ghostSample = runtime.ghostRecord
      ? sampleGhostAtTime(runtime.ghostRecord.samples, runtime.elapsedSeconds)
      : null;
    runtime.ghostDistance = ghostSample?.distance ?? null;
    runtime.ghostLateralOffset = ghostSample?.lateralOffset ?? null;
  }
  if (runtime.modeId === "elimination") {
    stepElimination(runtime, motion, field);
    if (runtime.outcome) return;
  }

  if (runtime.modeId === "radar" && motion.checkpointIndex > runtime.lastCheckpointIndex) {
    for (
      let index = runtime.lastCheckpointIndex;
      index < Math.min(motion.checkpointIndex, track.checkpoints.length);
      index += 1
    ) {
      runtime.radarSpeedsMps.push(motion.speedMps);
    }
    runtime.lastCheckpointIndex = motion.checkpointIndex;
  }
  if (runtime.modeId === "traffic-run") {
    const pulse = field.nearMissPulseSeconds;
    if (pulse > 0 && runtime.previousNearMissPulse <= 0) runtime.nearMissCount += 1;
    runtime.previousNearMissPulse = pulse;
  }
  if (runtime.modeId === "survival" && motion.damage >= SURVIVAL_DAMAGE_LIMIT) {
    finish(runtime, motion, "lost");
    return;
  }
  if (runtime.modeId === "convoy" && runtime.elapsedSeconds >= CONVOY_TIME_LIMIT_SECONDS) {
    finish(runtime, motion, "lost");
    return;
  }
  if (runtime.modeId === "chase") {
    const target = field.racers[0];
    if (!target) {
      finish(runtime, motion, "lost");
      return;
    }
    const gap = Math.abs(target.distance - motion.distanceAlongTrack);
    runtime.chaseHoldSeconds =
      gap <= CHASE_DISTANCE_METERS ? runtime.chaseHoldSeconds + delta : 0;
    if (runtime.chaseHoldSeconds >= CHASE_HOLD_SECONDS) {
      finish(runtime, motion, "won");
      return;
    }
    if (motion.finished || target.finished) {
      finish(runtime, motion, "lost");
      return;
    }
  }

  if (!motion.finished) return;
  switch (runtime.modeId) {
    case "classic":
    case "sprint":
    case "nitro-madness":
    case "duel":
      finish(runtime, motion, getPlayerRacePosition(motion, field) === 1 ? "won" : "lost");
      break;
    case "time-trial":
      finish(
        runtime,
        motion,
        !runtime.ghostRecord || runtime.elapsedSeconds < runtime.ghostRecord.timeSeconds
          ? "won"
          : "lost",
      );
      break;
    case "elimination":
      finish(runtime, motion, "lost");
      break;
    case "drift":
      finish(runtime, motion, motion.driftScore >= DRIFT_SCORE_TARGET ? "won" : "lost");
      break;
    case "radar": {
      const averageSpeed =
        runtime.radarSpeedsMps.length > 0
          ? runtime.radarSpeedsMps.reduce((sum, speed) => sum + speed, 0) /
            runtime.radarSpeedsMps.length
          : 0;
      finish(
        runtime,
        motion,
        runtime.radarSpeedsMps.length >= track.checkpoints.length &&
          averageSpeed >= RADAR_MINIMUM_SPEED_MPS
          ? "won"
          : "lost",
      );
      break;
    }
    case "traffic-run":
      finish(runtime, motion, runtime.nearMissCount >= (mode.target ?? 5) ? "won" : "lost");
      break;
    case "survival":
      finish(runtime, motion, motion.damage < SURVIVAL_DAMAGE_LIMIT ? "won" : "lost");
      break;
    case "convoy":
      finish(runtime, motion, runtime.elapsedSeconds < CONVOY_TIME_LIMIT_SECONDS ? "won" : "lost");
      break;
    case "chase":
      finish(runtime, motion, "lost");
      break;
  }
}

export function getRaceModeHud(
  runtime: RaceModeRuntime,
  motion: VehicleMotionState,
  field: RaceFieldState,
): RaceModeHud {
  const mode = getRaceMode(runtime.modeId);
  let objective = mode.rule;
  switch (runtime.modeId) {
    case "elimination": {
      const remaining = field.racers.filter((racer) => !racer.eliminated).length + 1;
      objective = `ELENEN ${runtime.eliminatedCount} · KALAN ${remaining}`;
      break;
    }
    case "time-trial": {
      if (runtime.ghostDistance === null) {
        objective = runtime.ghostRecord
          ? "HAYALET TUR TAMAMLANIYOR"
          : "İLK REKORUNU OLUŞTUR";
      } else {
        const gap = motion.distanceAlongTrack - runtime.ghostDistance;
        objective = `HAYALETE ${Math.round(Math.abs(gap))} M ${
          gap >= 0 ? "ÖNDE" : "GERİDE"
        }`;
      }
      break;
    }
    case "drift":
      objective = `${Math.floor(motion.driftScore).toLocaleString("tr-TR")} / ${DRIFT_SCORE_TARGET.toLocaleString("tr-TR")} PUAN`;
      break;
    case "radar": {
      const average =
        runtime.radarSpeedsMps.length > 0
          ? runtime.radarSpeedsMps.reduce((sum, speed) => sum + speed, 0) /
            runtime.radarSpeedsMps.length
          : 0;
      objective = `RADAR ${runtime.radarSpeedsMps.length}/${3} · ORT. ${Math.round(average * 3.6)} KM/SA`;
      break;
    }
    case "traffic-run":
      objective = `YAKIN GEÇİŞ ${runtime.nearMissCount}/${mode.target ?? 5}`;
      break;
    case "survival":
      objective = `HASAR ${Math.round(motion.damage)}% / ${SURVIVAL_DAMAGE_LIMIT}%`;
      break;
    case "convoy":
      objective = `SÜRE ${Math.max(0, CONVOY_TIME_LIMIT_SECONDS - runtime.elapsedSeconds).toFixed(0)} SN`;
      break;
    case "chase":
      objective = `TAKİP ${runtime.chaseHoldSeconds.toFixed(1)} / ${CHASE_HOLD_SECONDS} SN`;
      break;
    case "nitro-madness":
      objective = "SINIRSIZ NİTRO · FİNİŞE ULAŞ";
      break;
    case "duel":
      objective = "RAKİP · POYRAZ KAPTAN";
      break;
    case "sprint":
      objective = "TEK TUR · İLK SIRAYA ULAŞ";
      break;
    case "classic":
      objective = `SIRA ${getPlayerRacePosition(motion, field)} / ${
        field.racers.filter((racer) => !racer.eliminated).length + 1
      }`;
      break;
  }

  return {
    title: mode.name,
    detail: mode.description,
    objective,
    ghostDistance: runtime.ghostDistance,
    ghostLateralOffset: runtime.ghostLateralOffset,
    outcome: runtime.outcome,
  };
}
