import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from "expo-audio";
import type { RacePhase } from "../ui/RaceOverlays";
import type { TrackConditions } from "../game/track/environment";
import type { VehicleMotionState } from "../game/vehicleMotion";
import { clamp } from "../game/vehicleMotion";

const sources = {
  engine: require("./assets/engine-loop.wav"),
  music: require("./assets/music-base.wav"),
  rhythm: require("./assets/music-rhythm.wav"),
  tire: require("./assets/tire-loop.wav"),
  wind: require("./assets/wind-loop.wav"),
  rain: require("./assets/rain-loop.wav"),
  nitro: require("./assets/nitro.wav"),
  collision: require("./assets/collision.wav"),
  countdown: require("./assets/countdown.wav"),
  start: require("./assets/start.wav"),
  ferry: require("./assets/ferry-horn.wav"),
} as const;

type LoopName = "engine" | "music" | "rhythm" | "tire" | "wind" | "rain";
type SoundName = keyof typeof sources;
type AudioReporter = (message: string | null) => void;

type AudioTelemetry = Pick<
  VehicleMotionState,
  "rpm" | "speedMps" | "nitroActive" | "drifting" | "damage" | "raceTimeSeconds"
> & {
  nearMissSeconds: number;
};

export class RaceAudioEngine {
  private readonly players: Record<SoundName, AudioPlayer>;
  private readonly onStatus: AudioReporter;
  private phase: RacePhase = "tutorial";
  private muted = false;
  private unlocked = false;
  private priorNitro = false;
  private priorDrift = false;
  private priorNearMiss = 0;
  private priorDamage = 0;
  private lastCountdown: number | null = null;
  private lastFerrySeconds = 0;
  private lastVolumes = new Map<SoundName, number>();

  constructor(onStatus: AudioReporter) {
    this.onStatus = onStatus;
    this.players = Object.fromEntries(
      Object.entries(sources).map(([name, source]) => [
        name,
        createAudioPlayer(source, { updateInterval: 250 }),
      ]),
    ) as Record<SoundName, AudioPlayer>;

    for (const name of Object.keys(this.players) as SoundName[]) {
      const player = this.players[name];
      player.volume = 0;
      if (["engine", "music", "rhythm", "tire", "wind", "rain"].includes(name)) {
        player.loop = true;
      }
    }

    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false }).catch(
      (error: unknown) => this.reportError(error),
    );
  }

  startRace() {
    this.unlocked = true;
    this.onStatus(null);
    this.applyPhase();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (!muted) {
      this.startRace();
    } else {
      this.pauseLoops();
    }
  }

  setPhase(phase: RacePhase, countdownValue: number | null) {
    this.phase = phase;
    this.applyPhase();

    if (phase !== "countdown" || countdownValue === null || this.lastCountdown === countdownValue) {
      if (phase !== "countdown") this.lastCountdown = null;
      return;
    }

    this.lastCountdown = countdownValue;
    if (this.unlocked && !this.muted) {
      this.playOneShot(countdownValue === 0 ? "start" : "countdown");
    }
  }

  update(
    telemetry: AudioTelemetry,
    conditions: TrackConditions,
    regionName: string,
    maxSpeedMps: number,
  ) {
    if (!this.unlocked || this.muted || this.phase !== "racing") return;

    const speedRatio = clamp(telemetry.speedMps / Math.max(1, maxSpeedMps), 0, 1);
    const engine = this.players.engine;
    engine.playbackRate = clamp(0.68 + telemetry.rpm / 6800, 0.72, 1.92);
    this.setVolume("engine", 0.13 + speedRatio * 0.16);
    this.setVolume("music", 0.2);

    const intensity = clamp(
      speedRatio * 0.38 +
        (telemetry.drifting ? 0.2 : 0) +
        (telemetry.nitroActive ? 0.28 : 0) +
        (telemetry.nearMissSeconds > 0 ? 0.14 : 0),
      0,
      1,
    );
    this.setVolume("rhythm", 0.04 + intensity * 0.28);
    this.setVolume("wind", 0.025 + speedRatio * 0.12);
    this.setVolume("rain", conditions.weather === "rain" ? 0.055 : 0);
    this.setVolume("tire", telemetry.drifting ? 0.28 : 0);

    if (telemetry.nitroActive && !this.priorNitro) this.playOneShot("nitro");
    if (telemetry.drifting && !this.priorDrift) this.playOneShot("tire");
    if (telemetry.damage > this.priorDamage + 0.5) this.playOneShot("collision");
    if (telemetry.nearMissSeconds > 0 && this.priorNearMiss <= 0) {
      this.playOneShot("start");
    }
    if (
      regionName.toLocaleLowerCase("tr-TR").includes("istanbul") &&
      telemetry.raceTimeSeconds - this.lastFerrySeconds > 32
    ) {
      this.lastFerrySeconds = telemetry.raceTimeSeconds;
      this.playOneShot("ferry");
    }

    this.priorNitro = telemetry.nitroActive;
    this.priorDrift = telemetry.drifting;
    this.priorNearMiss = telemetry.nearMissSeconds;
    this.priorDamage = telemetry.damage;
  }

  release() {
    for (const player of Object.values(this.players)) player.remove();
  }

  private applyPhase() {
    const active = this.unlocked && !this.muted &&
      (this.phase === "racing" || this.phase === "countdown");
    if (!active) {
      this.pauseLoops();
      return;
    }

    for (const name of ["engine", "music", "rhythm", "wind"] as const) {
      this.ensurePlaying(name);
    }
    this.ensurePlaying("rain");
    this.ensurePlaying("tire");

    if (this.phase === "countdown") {
      this.setVolume("engine", 0.04);
      this.setVolume("music", 0.14);
      this.setVolume("rhythm", 0.03);
      this.setVolume("wind", 0);
      this.setVolume("rain", 0);
      this.setVolume("tire", 0);
    }
  }

  private pauseLoops() {
    for (const name of ["engine", "music", "rhythm", "wind", "rain", "tire"] as const) {
      this.players[name].pause();
      this.setVolume(name, 0);
    }
  }

  private ensurePlaying(name: LoopName) {
    try {
      if (!this.players[name].playing) this.players[name].play();
    } catch (error) {
      this.reportError(error);
    }
  }

  private setVolume(name: SoundName, volume: number) {
    const nextVolume = this.muted ? 0 : clamp(volume, 0, 1);
    if (Math.abs((this.lastVolumes.get(name) ?? -1) - nextVolume) < 0.01) return;
    this.lastVolumes.set(name, nextVolume);
    try {
      this.players[name].volume = nextVolume;
    } catch (error) {
      this.reportError(error);
    }
  }

  private playOneShot(name: "nitro" | "collision" | "countdown" | "start" | "ferry" | "tire") {
    if (this.muted || !this.unlocked) return;
    const player = this.players[name];
    const volume = name === "ferry" ? 0.3 : name === "tire" ? 0.2 : 0.65;
    this.setVolume(name, volume);
    void player.seekTo(0)
      .then(() => player.play())
      .catch((error: unknown) => this.reportError(error));
  }

  private reportError(error: unknown) {
    this.onStatus(
      error instanceof Error
        ? `Ses başlatılamadı: ${error.message}`
        : "Ses başlatılamadı. Ses düğmesine dokunup yeniden deneyin.",
    );
  }
}
