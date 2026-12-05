import AsyncStorage from "@react-native-async-storage/async-storage";
import { Accelerometer } from "expo-sensors";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ComponentRef } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { FpsCounter } from "../components/FpsCounter";
import { AI_RACERS } from "../data/aiRacers";
import {
  CAREER_EVENTS,
  getCareerBoss,
  getCareerEvent,
  getCareerEventResultDialogue,
  isCareerEventUnlocked,
} from "../data/career";
import { getProgressEventByPeriodId } from "../data/progression";
import { SURFACE_PROFILES } from "../constants/vehiclePhysics";
import { palette } from "../constants/palette";
import {
  GARAGE_PAINTS,
  GARAGE_RIMS,
  GARAGE_VINYLS,
  getVehicleById,
} from "../data/vehicles";
import { calculateRaceReward } from "../data/economy";
import { getUpgradedVehicleTuning } from "../data/vehicleUpgrades";
import { getRegionTrack } from "../data/regions";
import { getRaceMode } from "../data/raceModes";
import { DriveScene } from "../game/DriveScene";
import {
  accumulateSteeringWheelRotation,
  createDriveInputState,
  resetDriveInput,
  setDriveInputSource,
  STEERING_WHEEL_ROTATION_LIMIT,
  type DriveInputFrame,
  type DriveInputButton,
  type DriveInputPatch,
} from "../game/input";
import {
  getNextGraphicsQualityMode,
  getQualityLabel,
  type GraphicsQualityMode,
  type GraphicsQualityTier,
} from "../game/performanceQuality";
import {
  createRaceField,
  getPlayerRaceGap,
  getPlayerRacePosition,
  type RaceFieldState,
} from "../game/ai/raceField";
import { createInitialTrackMotion } from "../game/track/raceStart";
import {
  createRaceModeRuntime,
  getRaceModeHud,
  getRaceModeLapCount,
  type RaceModeHud,
  type RaceModeRuntime,
  type TimeTrialRecord,
} from "../game/modes/raceModeEngine";
import {
  getRaceConditions,
  getWeather,
  TIME_OPTIONS,
  WEATHER_OPTIONS,
} from "../game/track/environment";
import type { DriveCameraMode, VehicleTuning } from "../game/vehicleMotion";
import { AnalogSpeedometer } from "./AnalogSpeedometer";
import { RaceOverlays, type CareerRaceResult, type RacePhase } from "./RaceOverlays";
import { TrackMinimap } from "./TrackMinimap";
import { formatRaceTime } from "../utils/formatRaceTime";
import { loadTimeTrialRecord, saveTimeTrialRecord } from "../store/raceRecords";
import {
  awardRaceReward,
  loadGarageProgress,
  saveDuelVehicleUnlock,
  type AwardedRaceReward,
} from "../store/garage";
import { recordRaceProgress } from "../store/playerProgress";
import { loadCareerProgress, saveCareerResult } from "../store/careerProgress";
import {
  clamp,
  createDriveControls,
  createVehicleMotion,
  type DriveControls,
  type VehicleMotionState,
} from "../game/vehicleMotion";
import { DEFAULT_AUDIO_MIX, RaceAudioEngine, type AudioMixSettings } from "../audio/RaceAudioEngine";
import type { PhotoCameraPose, PhotoFilter } from "../game/driveSceneTypes";
import { capturePhoto } from "../utils/capturePhoto";
import { PhotoModePanel } from "./PhotoModePanel";
import { RaceAudioSettingsPanel } from "./RaceAudioSettingsPanel";

type DriveButton = DriveInputButton;
type CameraOption = { mode: DriveCameraMode; label: string };
type DrivingTelemetry = {
  speedKmh: number;
  rpm: number;
  gear: number;
  reverse: boolean;
  nitroCharge: number;
  nitroActive: boolean;
  driftScore: number;
  driftCombo: number;
  drifting: boolean;
  damage: number;
  surface: keyof typeof SURFACE_PROFILES;
  airborne: boolean;
  lapsCompleted: number;
  lapTimeSeconds: number;
  bestLapTimeSeconds: number | null;
  checkpointIndex: number;
  lapPulseSeconds: number;
  finished: boolean;
  raceTimeSeconds: number;
  x: number;
  z: number;
  heading: number;
  position: number;
  participantCount: number;
  raceGap: { racerName: string; seconds: number; kind: "to-ahead" | "lead-over" } | null;
  nearMissSeconds: number;
  shortcutPulseSeconds: number;
  shortcutDistanceSavedMeters: number;
  modeHud: RaceModeHud;
};

const TUTORIAL_STORAGE_KEY = "tulpar:first-drive-tutorial:v1";
const AUDIO_SETTINGS_STORAGE_KEY = "tulpar:audio-settings:v1";
const DUEL_REWARD_VEHICLE_ID = "karayel-rs";
const DUEL_REWARD_VEHICLE_NAME = "Karayel RS";
const PHOTO_FILTER_TINT: Record<PhotoFilter, string> = {
  natural: "transparent",
  warm: "rgba(255, 168, 86, 0.16)",
  cool: "rgba(74, 132, 209, 0.16)",
  noir: "rgba(13, 19, 30, 0.28)",
};

const CAMERA_OPTIONS: CameraOption[] = [
  { mode: "chase", label: "TAKİP" },
  { mode: "close", label: "YAKIN" },
  { mode: "wide", label: "UZAK" },
  { mode: "hood", label: "KAPUT" },
  { mode: "cockpit", label: "KOKPİT" },
];

function readDrivingTelemetry(
  motion: VehicleMotionState,
  raceField: RaceFieldState,
  modeRuntime: RaceModeRuntime,
): DrivingTelemetry {
  return {
    speedKmh: Math.abs(Math.round(motion.speedMps * 3.6)),
    rpm: Math.round(motion.rpm),
    gear: motion.gear,
    reverse: motion.reverse,
    nitroCharge: motion.nitroCharge,
    nitroActive: motion.nitroActive,
    driftScore: motion.driftScore,
    driftCombo: motion.driftCombo,
    drifting: motion.drifting,
    damage: motion.damage,
    surface: motion.surface,
    airborne: motion.airborne,
    lapsCompleted: motion.lapsCompleted,
    lapTimeSeconds: motion.lapTimeSeconds,
    bestLapTimeSeconds: motion.bestLapTimeSeconds,
    checkpointIndex: motion.checkpointIndex,
    lapPulseSeconds: motion.lapPulseSeconds,
    finished: motion.finished,
    raceTimeSeconds: motion.raceTimeSeconds,
    x: motion.x,
    z: motion.z,
    heading: motion.heading,
    position: getPlayerRacePosition(motion, raceField),
    participantCount: raceField.racers.filter((racer) => !racer.eliminated).length + 1,
    raceGap: getPlayerRaceGap(motion, raceField),
    nearMissSeconds: raceField.nearMissPulseSeconds,
    shortcutPulseSeconds: motion.shortcutPulseSeconds,
    shortcutDistanceSavedMeters: motion.shortcutDistanceSavedMeters,
    modeHud: getRaceModeHud(modeRuntime, motion, raceField),
  };
}

function createModeRaceField(
  modeId: string,
  racerCount: number,
  trafficCount: number,
  bossId?: string,
) {
  const boss = getCareerBoss(bossId);
  return createRaceField(boss ? [boss.racer] : AI_RACERS, {
    racerCount,
    trafficCount,
    chaseTarget: modeId === "chase",
  });
}

export function DrivingScreen() {
  const router = useRouter();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const compactLayout = screenWidth < 1024 || screenHeight < 560;
  const portraitLayout = screenHeight > screenWidth;
  const routeParams = useLocalSearchParams<{
    vehicleId?: string;
    vehicleColor?: string;
    vinylId?: string;
    rimId?: string;
    trackId?: string;
    weather?: string;
    timeOfDay?: string;
    dynamicWeather?: string;
    debug?: string;
    mode?: string;
    careerEventId?: string;
    eventId?: string;
  }>();
  const debugMode = routeParams.debug === "1";
  const routeDefinition = useMemo(
    () => getRegionTrack(routeParams.trackId),
    [routeParams.trackId],
  );
  const { track, region } = routeDefinition;
  const raceMode = getRaceMode(routeParams.mode);
  const careerEvent = useMemo(
    () => getCareerEvent(routeParams.careerEventId),
    [routeParams.careerEventId],
  );
  const careerBoss = useMemo(
    () => getCareerBoss(careerEvent?.bossId ?? undefined),
    [careerEvent?.bossId],
  );
  const aiRacerCount = careerBoss ? 1 : raceMode.racerCount;
  const raceEvent = useMemo(
    () => routeParams.eventId ? getProgressEventByPeriodId(routeParams.eventId) : null,
    [routeParams.eventId],
  );
  const raceTrack = useMemo(
    () => ({
      ...track,
      lapCount: getRaceModeLapCount(raceMode.id, track.lapCount),
    }),
    [raceMode.id, track],
  );
  const vehicle = useMemo(() => {
    const profile = getVehicleById(routeParams.vehicleId);
    const vinylId = GARAGE_VINYLS.find((item) => item.id === routeParams.vinylId)?.id ?? "stock";
    const rimId = GARAGE_RIMS.find((item) => item.id === routeParams.rimId)?.id ?? "silver";
    return {
      ...profile,
      color: GARAGE_PAINTS.includes(
        routeParams.vehicleColor as (typeof GARAGE_PAINTS)[number],
      )
        ? routeParams.vehicleColor!
        : profile.color,
      vinylId,
      rimId,
    };
  }, [routeParams.rimId, routeParams.vehicleColor, routeParams.vehicleId, routeParams.vinylId]);
  const initialConditions = useMemo(
    () => ({
      weather:
        WEATHER_OPTIONS.find((option) => option.id === routeParams.weather)?.id ??
        routeDefinition.recommendedWeather,
      timeOfDay:
        TIME_OPTIONS.find((option) => option.id === routeParams.timeOfDay)?.id ??
        routeDefinition.defaultTime,
    }),
    [routeDefinition, routeParams.timeOfDay, routeParams.weather],
  );
  const dynamicWeatherEnabled = routeParams.dynamicWeather !== "false";
  const photoTargetRef = useRef<ComponentRef<typeof View> | null>(null);
  const motionRef = useRef<VehicleMotionState>(
    createInitialTrackMotion(vehicle, raceTrack, aiRacerCount),
  );
  const tuningRef = useRef<VehicleTuning>(vehicle);
  const controlsRef = useRef<DriveControls>(createDriveControls());
  const driveInputRef = useRef(createDriveInputState());
  const raceFieldRef = useRef<RaceFieldState>(
    createModeRaceField(
      raceMode.id,
      raceMode.racerCount,
      raceMode.trafficCount,
      careerBoss?.id,
    ),
  );
  const ghostRecordRef = useRef<TimeTrialRecord | null>(null);
  const modeRuntimeRef = useRef<RaceModeRuntime>(createRaceModeRuntime(raceMode.id));
  const neutralTilt = useRef<number | null>(null);
  const controlsActiveRef = useRef(false);
  const syncDriveInput = (input: DriveInputFrame) => {
    const controls = controlsRef.current;
    controls.steer = input.steer;
    controls.throttle = input.throttle;
    controls.brake = input.brake;
    controls.handbrake = input.handbrake;
    controls.nitro = input.nitro;
  };
  const updateDriveInput = (source: string, input: DriveInputPatch | null) => {
    if (input !== null && !controlsActiveRef.current) return;
    syncDriveInput(setDriveInputSource(driveInputRef.current, source, input));
  };
  const clearDriveInput = () => {
    syncDriveInput(resetDriveInput(driveInputRef.current));
  };
  const resultHandledRef = useRef(false);
  const audioEngineRef = useRef<RaceAudioEngine | null>(null);
  const photoReturnToRaceRef = useRef(false);
  const [telemetry, setTelemetry] = useState(() =>
    readDrivingTelemetry(motionRef.current, raceFieldRef.current, modeRuntimeRef.current),
  );
  const [racePhase, setRacePhase] = useState<RacePhase>("tutorial");
  const [countdownValue, setCountdownValue] = useState<number | null>(3);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [tutorialStorageWarning, setTutorialStorageWarning] = useState<string | null>(null);
  const [raceStorageNotice, setRaceStorageNotice] = useState<string | null>(null);
  const [careerResult, setCareerResult] = useState<CareerRaceResult | null>(null);
  const [garageTuningReady, setGarageTuningReady] = useState(false);
  const [garageTuningError, setGarageTuningError] = useState<string | null>(null);
  const [economyReward, setEconomyReward] = useState<AwardedRaceReward | null>(null);
  const [economyRewardError, setEconomyRewardError] = useState<string | null>(null);
  const [ghostRecordLoaded, setGhostRecordLoaded] = useState(raceMode.id !== "time-trial");
  const [tiltEnabled, setTiltEnabled] = useState(false);
  const [gyroUnavailable, setGyroUnavailable] = useState(false);
  const [graphicsQualityMode, setGraphicsQualityMode] =
    useState<GraphicsQualityMode>("auto");
  const [graphicsQuality, setGraphicsQuality] =
    useState<GraphicsQualityTier>("medium");
  const [cameraIndex, setCameraIndex] = useState(0);
  const [mobileHudDetailsVisible, setMobileHudDetailsVisible] = useState(false);
  const [audioMix, setAudioMix] = useState<AudioMixSettings>(DEFAULT_AUDIO_MIX);
  const [audioSettingsLoaded, setAudioSettingsLoaded] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [audioPanelVisible, setAudioPanelVisible] = useState(false);
  const [hasFinePointer, setHasFinePointer] = useState(false);
  const touchControls =
    Platform.OS !== "web" || !hasFinePointer || compactLayout;
  const compactPortraitLayout = compactLayout && portraitLayout;
  const showHudDetails = !compactPortraitLayout || mobileHudDetailsVisible;
  const [audioStatus, setAudioStatus] = useState<string | null>(null);
  const [photoCamera, setPhotoCamera] = useState<PhotoCameraPose>({
    zoom: 1,
    height: 0,
    side: 0,
    lookAhead: 0,
  });
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>("natural");
  const [photoVisible, setPhotoVisible] = useState(false);
  const [photoCapturing, setPhotoCapturing] = useState(false);
  const [photoStatus, setPhotoStatus] = useState<string | null>(null);
  const [captureReady, setCaptureReady] = useState(false);
  const conditions = useMemo(
    () =>
      getRaceConditions(
        initialConditions,
        telemetry.raceTimeSeconds,
        dynamicWeatherEnabled,
      ),
    [dynamicWeatherEnabled, initialConditions, telemetry.raceTimeSeconds],
  );
  const currentCamera = CAMERA_OPTIONS[cameraIndex] ?? { mode: "chase" as const, label: "TAKİP" };
  const cameraMode = currentCamera.mode;
  const showKeyboardHelp =
    Platform.OS === "web" &&
    hasFinePointer &&
    racePhase === "racing" &&
    telemetry.raceTimeSeconds < 5 &&
    !compactLayout;

  useEffect(() => {
    if (Platform.OS !== "web") return;
    setHasFinePointer(window.matchMedia("(pointer: fine)").matches);
  }, []);

  useEffect(() => {
    if (Platform.OS !== "web" || debugMode) return;

    const existingViewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    const originalViewportContent = existingViewport?.content ?? null;
    const viewport = existingViewport ?? document.createElement("meta");
    viewport.name = "viewport";
    viewport.content =
      "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover";
    if (!existingViewport) document.head.appendChild(viewport);

    const touchStyles = document.createElement("style");
    touchStyles.dataset.tulparDriveTouch = "true";
    touchStyles.textContent = `
      html, body, #root {
        width: 100%;
        height: 100vh;
        height: 100dvh;
        min-height: 100vh;
        min-height: 100dvh;
        margin: 0;
        overflow: hidden;
        overscroll-behavior: none;
      }
      body, #root {
        position: fixed;
        inset: 0;
        touch-action: none;
      }
      #tulpar-drive-screen {
        width: 100%;
        height: 100vh;
        height: 100dvh;
        min-height: 100vh;
        min-height: 100dvh;
        overflow: hidden;
        overscroll-behavior: none;
        touch-action: none;
      }
      #tulpar-drive-screen,
      #tulpar-drive-screen * {
        -webkit-user-select: none !important;
        user-select: none !important;
        -webkit-touch-callout: none !important;
        -webkit-tap-highlight-color: transparent !important;
        touch-action: none;
      }
      #tulpar-drive-overlay {
        padding-top: max(12px, env(safe-area-inset-top, 0px));
        padding-right: max(12px, env(safe-area-inset-right, 0px));
        padding-bottom: max(12px, env(safe-area-inset-bottom, 0px));
        padding-left: max(12px, env(safe-area-inset-left, 0px));
      }
    `;
    document.head.appendChild(touchStyles);
    const preventBrowserSelection = (event: Event) => {
      if (event.cancelable) event.preventDefault();
    };
    document.addEventListener("contextmenu", preventBrowserSelection, true);
    document.addEventListener("selectstart", preventBrowserSelection, true);
    document.addEventListener("gesturestart", preventBrowserSelection, true);
    document.addEventListener("dblclick", preventBrowserSelection, true);

    return () => {
      document.removeEventListener("contextmenu", preventBrowserSelection, true);
      document.removeEventListener("selectstart", preventBrowserSelection, true);
      document.removeEventListener("gesturestart", preventBrowserSelection, true);
      document.removeEventListener("dblclick", preventBrowserSelection, true);
      touchStyles.remove();
      if (originalViewportContent === null) viewport.remove();
      else viewport.content = originalViewportContent;
    };
  }, [debugMode]);

  useEffect(() => {
    const engine = new RaceAudioEngine(setAudioStatus);
    audioEngineRef.current = engine;
    return () => {
      engine.release();
      audioEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(AUDIO_SETTINGS_STORAGE_KEY)
      .then((stored) => {
        if (!active || !stored) return;
        try {
          const parsed = JSON.parse(stored) as {
            mix?: Partial<AudioMixSettings>;
            muted?: boolean;
          };
          setAudioMix({
            master: typeof parsed.mix?.master === "number"
              ? clamp(parsed.mix.master, 0, 1)
              : DEFAULT_AUDIO_MIX.master,
            music: typeof parsed.mix?.music === "number"
              ? clamp(parsed.mix.music, 0, 1)
              : DEFAULT_AUDIO_MIX.music,
            effects: typeof parsed.mix?.effects === "number"
              ? clamp(parsed.mix.effects, 0, 1)
              : DEFAULT_AUDIO_MIX.effects,
          });
          setAudioMuted(parsed.muted === true);
        } catch {
          setAudioStatus("Ses ayarları okunamadı; varsayılan seviyeler kullanılıyor.");
        }
      })
      .catch(() => {
        if (active) setAudioStatus("Ses ayarları okunamadı; varsayılan seviyeler kullanılıyor.");
      })
      .finally(() => {
        if (active) setAudioSettingsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    audioEngineRef.current?.setMix(audioMix);
  }, [audioMix]);

  useEffect(() => {
    audioEngineRef.current?.setMuted(audioMuted);
  }, [audioMuted]);

  useEffect(() => {
    audioEngineRef.current?.setPhase(racePhase, countdownValue);
  }, [countdownValue, racePhase]);

  useEffect(() => {
    if (!audioSettingsLoaded) return;
    void AsyncStorage.setItem(
      AUDIO_SETTINGS_STORAGE_KEY,
      JSON.stringify({ mix: audioMix, muted: audioMuted }),
    ).catch(() => setAudioStatus("Ses ayarları bu cihazda saklanamadı."));
  }, [audioMix, audioMuted, audioSettingsLoaded]);

  useEffect(() => {
    audioEngineRef.current?.update(
      {
        rpm: motionRef.current.rpm,
        gear: telemetry.gear,
        speedMps: motionRef.current.speedMps,
        nitroActive: telemetry.nitroActive,
        drifting: telemetry.drifting,
        damage: telemetry.damage,
        raceTimeSeconds: telemetry.raceTimeSeconds,
        nearMissSeconds: telemetry.nearMissSeconds,
        braking: controlsRef.current.brake,
      },
      conditions,
      region.name,
      vehicle.maxSpeedMps,
    );
  }, [conditions, racePhase, region.name, telemetry, vehicle.maxSpeedMps]);

  useEffect(() => {
    let active = true;
    loadGarageProgress()
      .then((progress) => {
        if (!active) return;
        if (!progress.ownedVehicleIds.includes(vehicle.id)) {
          setGarageTuningError("Seçili araç garajında olmadığı için yarış başlatılamadı.");
          setGarageTuningReady(true);
          return;
        }
        const tuning = getUpgradedVehicleTuning(
          vehicle,
          progress.upgradesByVehicleId[vehicle.id] ?? {},
        );
        tuningRef.current = tuning;
        motionRef.current = createInitialTrackMotion(tuning, raceTrack, aiRacerCount);
        setGarageTuningReady(true);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setGarageTuningError(
          error instanceof Error
            ? `Garaj geliştirmeleri yüklenemedi: ${error.message}`
            : "Garaj geliştirmeleri yüklenemedi.",
        );
        setGarageTuningReady(true);
      });
    return () => {
      active = false;
    };
  }, [aiRacerCount, raceTrack, vehicle]);

  useEffect(() => {
    if (raceMode.id !== "time-trial") {
      ghostRecordRef.current = null;
      setGhostRecordLoaded(true);
      return;
    }
    let active = true;
    setGhostRecordLoaded(false);
    loadTimeTrialRecord(track.id)
      .then((record) => {
        if (!active) return;
        ghostRecordRef.current = record;
        setGhostRecordLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        ghostRecordRef.current = null;
        setRaceStorageNotice(
          "Hayalet tur kaydı okunamadı; bu deneme yeni bir rekor oluşturabilir.",
        );
        setGhostRecordLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [raceMode.id, track.id]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(TUTORIAL_STORAGE_KEY)
      .then((completed) => {
        if (!active) return;
        setRacePhase(completed === "complete" ? "countdown" : "tutorial");
      })
      .catch(() => {
        if (!active) return;
        setRacePhase("tutorial");
        setTutorialStorageWarning(
          "Öğretici durumu okunamadı; yarış başlayacak ancak tamamlanma bilgisi saklanmayabilir.",
        );
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (racePhase !== "countdown" || countdownValue === null || !ghostRecordLoaded) return;

    const timer = setTimeout(() => {
      if (countdownValue > 0) {
        setCountdownValue(countdownValue - 1);
        return;
      }
      motionRef.current.raceStarted = true;
      controlsActiveRef.current = true;
      setCountdownValue(null);
      setRacePhase("racing");
    }, countdownValue === 0 ? 700 : 1000);

    return () => clearTimeout(timer);
  }, [countdownValue, ghostRecordLoaded, racePhase]);

  useEffect(() => {
    controlsActiveRef.current = racePhase === "racing";
    if (controlsActiveRef.current) return;
    clearDriveInput();
    controlsRef.current.slipstream = 0;
    controlsRef.current.nearMissBoost = 0;
  }, [racePhase]);

  useEffect(() => {
    if (telemetry.finished) setRacePhase("finished");
  }, [telemetry.finished]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTelemetry(
        readDrivingTelemetry(motionRef.current, raceFieldRef.current, modeRuntimeRef.current),
      );
    }, 100);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (racePhase !== "finished" || resultHandledRef.current) return;
    const runtime = modeRuntimeRef.current;
    if (!runtime.outcome) return;
    resultHandledRef.current = true;

    if (runtime.modeId === "time-trial" && runtime.outcome === "won") {
      const record: TimeTrialRecord = {
        timeSeconds: runtime.elapsedSeconds,
        samples: runtime.recordedSamples,
      };
      saveTimeTrialRecord(track.id, record)
        .then((saved) => {
          if (!saved) return;
          ghostRecordRef.current = record;
          setRaceStorageNotice("Yeni kişisel rekor, hayalet turun olarak kaydedildi.");
        })
        .catch(() => {
          setRaceStorageNotice("Yeni rekor bu cihazda saklanamadı.");
        });
    }
    if (runtime.modeId === "duel" && runtime.outcome === "won") {
      saveDuelVehicleUnlock(DUEL_REWARD_VEHICLE_ID)
        .then(() =>
          setRaceStorageNotice(`${DUEL_REWARD_VEHICLE_NAME} düello zaferiyle garajda açıldı.`),
        )
        .catch(() => setRaceStorageNotice("Düello ödülü kaydedilemedi; garaj kaydını kontrol et."));
    }
    void (async () => {
      try {
        await recordRaceProgress({
          id: `${track.id}:${Date.now()}`,
          trackId: track.id,
          regionId: region.id,
          modeId: runtime.modeId,
          weather: conditions.weather,
          timeOfDay: conditions.timeOfDay,
          won: runtime.outcome === "won",
          raceTimeSeconds: Math.max(runtime.elapsedSeconds, 0.01),
          bestLapTimeSeconds: telemetry.bestLapTimeSeconds,
          driftScore: motionRef.current.driftScore,
          damage: motionRef.current.damage,
          position: telemetry.position,
          participantCount: Math.max(telemetry.participantCount, telemetry.position),
          nearMissCount: runtime.nearMissCount,
          careerEventId: careerEvent?.id ?? null,
          eventId: routeParams.eventId ?? null,
          shortcutIdsUsed: motionRef.current.shortcutIdsUsed,
        });
      } catch (error) {
        setRaceStorageNotice(
          error instanceof Error
            ? `Görev/başarım kaydı yapılamadı: ${error.message}`
            : "Görev ve sıralama kaydı yapılamadı.",
        );
      }

      try {
        const reward = await awardRaceReward(
          calculateRaceReward({
            won: runtime.outcome === "won",
            driftScore: motionRef.current.driftScore,
            damage: motionRef.current.damage,
            position: telemetry.position,
            participantCount: telemetry.participantCount,
          }),
        );
        setEconomyReward(reward);
        setEconomyRewardError(null);
      } catch (error) {
        setEconomyRewardError(
          error instanceof Error
            ? `Yarış ödülü kaydedilemedi: ${error.message}`
            : "Yarış ödülü kaydedilemedi.",
        );
      }
    })();

    if (careerEvent) {
      const won = runtime.outcome === "won";
      void saveCareerResult(careerEvent.id, won, Math.max(runtime.elapsedSeconds, 0.01))
        .then(async (saved) => {
          const nextEvent = saved.progress.completedEventIds.length < CAREER_EVENTS.length
            ? CAREER_EVENTS.find(
                (event) =>
                  !saved.progress.completedEventIds.includes(event.id) &&
                  isCareerEventUnlocked(event, saved.progress.completedEventIds),
              ) ?? null
            : null;
          const campaignComplete =
            won &&
            careerEvent.id === CAREER_EVENTS[CAREER_EVENTS.length - 1]?.id &&
            saved.progress.completedEventIds.length === CAREER_EVENTS.length;
          setCareerResult({
            eventTitle: careerEvent.title,
            speaker: careerBoss?.name ?? careerEvent.dialogueSpeaker,
            dialogue: getCareerEventResultDialogue(careerEvent, won, careerBoss),
            status: won ? (saved.newlyCompleted ? "completed" : "replay") : "failed",
            starsAwarded: saved.starsAwarded,
            totalStars: saved.progress.stars,
            nextEventTitle: nextEvent?.title ?? null,
            unlockedRegion:
              won && careerEvent.type === "boss" && nextEvent?.regionId !== careerEvent.regionId,
            campaignComplete,
            saveError: null,
          });
        })
        .catch(async () => {
          let totalStars = 0;
          try {
            totalStars = (await loadCareerProgress()).stars;
          } catch {
            // The error state still displays the event outcome even when storage is unavailable.
          }
          setCareerResult({
            eventTitle: careerEvent.title,
            speaker: careerBoss?.name ?? careerEvent.dialogueSpeaker,
            dialogue: won
              ? careerBoss?.victoryLine ?? "Etabı tamamladın."
              : careerBoss?.defeatLine ?? "Bu etap henüz tamamlanmadı.",
            status: won ? "save-error" : "failed",
            starsAwarded: 0,
            totalStars,
            nextEventTitle: null,
            unlockedRegion: false,
            campaignComplete: false,
            saveError: "Kariyer sonucu bu cihazda saklanamadı.",
          });
        });
    }
  }, [
    careerBoss,
    careerEvent,
    conditions.timeOfDay,
    conditions.weather,
    racePhase,
    region.id,
    routeParams.eventId,
    telemetry.bestLapTimeSeconds,
    telemetry.participantCount,
    telemetry.position,
    track.id,
  ]);

  useEffect(() => {
    if (!tiltEnabled) {
      updateDriveInput("gyro", null);
      neutralTilt.current = null;
      return;
    }

    let active = true;
    let subscription: ReturnType<typeof Accelerometer.addListener> | undefined;
    Accelerometer.setUpdateInterval(50);
    Accelerometer.isAvailableAsync()
      .then((available) => {
        if (!active) return;
        if (!available) {
          setGyroUnavailable(true);
          setTiltEnabled(false);
          return;
        }
        setGyroUnavailable(false);
        subscription = Accelerometer.addListener(({ x }) => {
          if (neutralTilt.current === null) neutralTilt.current = x;
          updateDriveInput("gyro", {
            steer: clamp((x - neutralTilt.current) / 0.34, -1, 1),
          });
        });
      })
      .catch(() => {
        setGyroUnavailable(true);
        setTiltEnabled(false);
        updateDriveInput("gyro", null);
      });

    return () => {
      active = false;
      updateDriveInput("gyro", null);
      subscription?.remove();
    };
  }, [tiltEnabled]);

  useEffect(() => {
    if (Platform.OS !== "web") return;

    const setKey = (event: KeyboardEvent, pressed: boolean) => {
      const key = event.key.toLowerCase();
      const keyMap: Record<string, DriveInputPatch> = {
        arrowleft: { steer: -1 },
        a: { steer: -1 },
        arrowright: { steer: 1 },
        d: { steer: 1 },
        arrowup: { throttle: true },
        w: { throttle: true },
        arrowdown: { brake: true },
        s: { brake: true },
        r: { reverse: true },
        " ": { handbrake: true },
        shift: { nitro: true },
      };
      const input = keyMap[key];
      if (!input) return;
      event.preventDefault();
      const source = `keyboard:${event.code || key}`;
      updateDriveInput(source, pressed ? input : null);
    };
    const down = (event: KeyboardEvent) => setKey(event, true);
    const up = (event: KeyboardEvent) => setKey(event, false);
    const releaseAll = () => clearDriveInput();

    document.addEventListener("keydown", down);
    document.addEventListener("keyup", up);
    window.addEventListener("blur", releaseAll);
    return () => {
      document.removeEventListener("keydown", down);
      document.removeEventListener("keyup", up);
      window.removeEventListener("blur", releaseAll);
      releaseAll();
    };
  }, []);

  const setButton = (button: DriveButton, pressed: boolean, source: string) => {
    const input: DriveInputPatch = { [button]: true };
    updateDriveInput(
      `${button}:${source}`,
      pressed ? input : null,
    );
  };
  const setSteering = (value: number) => {
    updateDriveInput("steering-wheel", value === 0 ? null : { steer: value });
  };
  const toggleGyroSteering = async () => {
    if (tiltEnabled) {
      setTiltEnabled(false);
      return;
    }

    if (Platform.OS === "web" && typeof DeviceMotionEvent !== "undefined") {
      const motionEvent = DeviceMotionEvent as typeof DeviceMotionEvent & {
        requestPermission?: () => Promise<"granted" | "denied">;
      };
      if (motionEvent.requestPermission) {
        try {
          if ((await motionEvent.requestPermission()) !== "granted") {
            setGyroUnavailable(true);
            return;
          }
        } catch {
          setGyroUnavailable(true);
          return;
        }
      }
    }
    setGyroUnavailable(false);
    setTiltEnabled(true);
  };
  const cycleGraphicsQuality = () => {
    setGraphicsQualityMode((mode) => getNextGraphicsQualityMode(mode));
  };

  const startCountdown = () => {
    if (!garageTuningReady || garageTuningError) return;
    controlsActiveRef.current = false;
    clearDriveInput();
    audioEngineRef.current?.startRace();
    audioEngineRef.current?.setPhase("countdown", 3);
    setPhotoVisible(false);
    setAudioPanelVisible(false);
    photoReturnToRaceRef.current = false;
    motionRef.current = createInitialTrackMotion(
      tuningRef.current,
      raceTrack,
      aiRacerCount,
    );
    controlsRef.current = createDriveControls();
    resetDriveInput(driveInputRef.current);
    raceFieldRef.current = createModeRaceField(
      raceMode.id,
      raceMode.racerCount,
      raceMode.trafficCount,
      careerBoss?.id,
    );
    modeRuntimeRef.current = createRaceModeRuntime(raceMode.id, ghostRecordRef.current);
    resultHandledRef.current = false;
    setRaceStorageNotice(null);
    setCareerResult(null);
    setEconomyReward(null);
    setEconomyRewardError(null);
    setTelemetry(
      readDrivingTelemetry(motionRef.current, raceFieldRef.current, modeRuntimeRef.current),
    );
    setCountdownValue(3);
    setRacePhase("countdown");
  };

  const completeTutorial = () => {
    setTutorialStorageWarning(null);
    void AsyncStorage.setItem(TUTORIAL_STORAGE_KEY, "complete").catch(() => {
      setTutorialStorageWarning(
        "Öğretici tamamlandı ancak bu cihazda kaydedilemedi; sonraki girişte yeniden gösterilebilir.",
      );
    });
    startCountdown();
  };

  const advanceTutorial = () => {
    if (tutorialStep >= 3) {
      completeTutorial();
      return;
    }
    setTutorialStep((current) => current + 1);
  };

  const restartRace = () => {
    setTutorialStep(0);
    startCountdown();
  };

  const pauseRace = () => {
    controlsActiveRef.current = false;
    clearDriveInput();
    setRacePhase("paused");
  };
  const resumeRace = () => {
    controlsActiveRef.current = true;
    setRacePhase("racing");
  };
  const nextCamera = () => {
    setCameraIndex((current) => (current + 1) % CAMERA_OPTIONS.length);
  };
  const openPhotoMode = () => {
    photoReturnToRaceRef.current = racePhase === "racing";
    if (racePhase === "racing") setRacePhase("paused");
    setAudioPanelVisible(false);
    setPhotoStatus(null);
    setPhotoVisible(true);
  };
  const closePhotoMode = () => {
    setPhotoVisible(false);
    setPhotoCamera({ zoom: 1, height: 0, side: 0, lookAhead: 0 });
    if (photoReturnToRaceRef.current) setRacePhase("racing");
    photoReturnToRaceRef.current = false;
  };
  const adjustPhotoCamera = (key: keyof PhotoCameraPose, amount: number) => {
    const bounds: Record<keyof PhotoCameraPose, [number, number]> = {
      zoom: [0.7, 1.8],
      height: [-1.2, 3],
      side: [-4, 4],
      lookAhead: [-8, 8],
    };
    setPhotoCamera((current) => ({
      ...current,
      [key]: clamp(current[key] + amount, bounds[key][0], bounds[key][1]),
    }));
  };
  const cyclePhotoFilter = () => {
    const filters: PhotoFilter[] = ["natural", "warm", "cool", "noir"];
    setPhotoFilter((current) => {
      const index = filters.indexOf(current);
      return filters[(index + 1) % filters.length] ?? "natural";
    });
  };
  const takePhoto = async () => {
    setPhotoStatus(null);
    setPhotoCapturing(true);
    try {
      await new Promise<void>((resolve) => setTimeout(resolve, 80));
      const message = await capturePhoto(photoTargetRef.current);
      setPhotoStatus(message);
      return message;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Fotoğraf kaydedilemedi.";
      setPhotoStatus(message);
      throw error;
    } finally {
      setPhotoCapturing(false);
    }
  };
  const changeAudioMix = (key: keyof AudioMixSettings, value: number) => {
    setAudioMix((current) => ({
      ...current,
      [key]: clamp(Math.round(value * 10) / 10, 0, 1),
    }));
  };

  return (
    <View
      ref={photoTargetRef}
      collapsable={false}
      nativeID="tulpar-drive-screen"
      onLayout={() => setCaptureReady(true)}
      style={styles.screen}
    >
      <StatusBar hidden />
      <DriveScene
        motionRef={motionRef}
        controlsRef={controlsRef}
        raceFieldRef={raceFieldRef}
        modeRuntimeRef={modeRuntimeRef}
        cameraMode={cameraMode}
        photoCamera={photoCamera}
        track={raceTrack}
        raceActive={racePhase === "racing"}
        vehicle={vehicle}
        region={region}
        conditions={conditions}
        eventDecoration={raceEvent?.decoration ?? null}
        graphicsQualityMode={graphicsQualityMode}
        graphicsQualityTier={graphicsQuality}
        onGraphicsQualityChange={setGraphicsQuality}
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor:
              photoVisible || photoCapturing
                ? PHOTO_FILTER_TINT[photoFilter]
                : "transparent",
          },
        ]}
      />
      {!debugMode && <View
        nativeID="tulpar-drive-overlay"
        pointerEvents={photoCapturing ? "none" : "box-none"}
        style={[
          styles.overlay,
          compactLayout && styles.overlayCompact,
          photoCapturing && styles.hiddenOverlay,
        ]}
      >
        <View style={[styles.topBar, compactLayout && styles.topBarCompact]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Menüye dön"
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.menuButton,
              compactLayout && styles.menuButtonCompact,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.backArrow}>‹</Text>
              {!compactLayout && <Text style={styles.menuButtonText}>MENÜ</Text>}
          </Pressable>

          <View style={[styles.trackChip, compactLayout && styles.trackChipCompact]}>
            <View style={styles.liveDot} />
            <View style={compactLayout && styles.trackChipCopyCompact}>
              <Text
                numberOfLines={compactLayout ? 1 : undefined}
                  ellipsizeMode="tail"
                  adjustsFontSizeToFit={compactLayout}
                style={[styles.trackTitle, compactLayout && styles.trackTitleCompact]}
              >
                {track.name}
              </Text>
              {showHudDetails && (
                <Text
                  numberOfLines={compactLayout ? 1 : undefined}
                    ellipsizeMode="tail"
                    adjustsFontSizeToFit={compactLayout}
                  style={[styles.trackSubtitle, compactLayout && styles.trackSubtitleCompact]}
                >
                  {`${vehicle.name} · ${
                    telemetry.airborne ? "HAVADA" : SURFACE_PROFILES[telemetry.surface].label
                  }`}
                </Text>
              )}
              {!compactLayout && (
                <Text style={styles.trackConditions}>
                  {`${region.name} · ${getWeather(conditions.weather).label.toLocaleUpperCase("tr-TR")} · ${
                    TIME_OPTIONS.find((option) => option.id === conditions.timeOfDay)?.label.toLocaleUpperCase("tr-TR") ??
                    "GÜNDÜZ"
                  }${dynamicWeatherEnabled ? " · DEĞİŞKEN" : ""}`}
                </Text>
              )}
            </View>
          </View>

          {racePhase === "racing" && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Yarışı duraklat"
              onPress={pauseRace}
              style={({ pressed }) => [
                styles.pauseButton,
                compactLayout && styles.pauseButtonCompact,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.pauseSymbol}>Ⅱ</Text>
                {!compactLayout && <Text style={styles.pauseText}>DURAKLAT</Text>}
            </Pressable>
          )}

          <View
            style={[
              styles.topBarSecondary,
              compactLayout && styles.topBarSecondaryCompact,
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fotoğraf modunu aç"
              onPress={openPhotoMode}
              style={({ pressed }) => [
                styles.headerAction,
                compactLayout && styles.headerActionCompact,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.headerActionText}>{compactLayout ? "▣" : "FOTO"}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ses ayarlarını aç"
              onPress={() => setAudioPanelVisible(true)}
              style={({ pressed }) => [
                styles.headerAction,
                compactLayout && styles.headerActionCompact,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.headerActionText}>
                {compactLayout ? (audioMuted ? "×" : "♪") : audioMuted ? "SES ×" : "SES"}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kamera açısını değiştir"
              onPress={nextCamera}
              style={({ pressed }) => [
                styles.cameraButton,
                compactLayout && styles.cameraButtonCompact,
                pressed && styles.pressed,
              ]}
            >
              {!compactLayout && <Text style={styles.cameraCaption}>KAMERA</Text>}
              <Text
                numberOfLines={1}
                style={[styles.cameraName, compactLayout && styles.cameraNameCompact]}
              >
                {compactLayout ? "◎" : currentCamera.label}
              </Text>
            </Pressable>
          </View>
        </View>

        {compactPortraitLayout && (
          <View pointerEvents="none" style={styles.orientationNotice}>
            <Text style={styles.orientationNoticeText}>↻ TELEFONU YATAY ÇEVİR</Text>
          </View>
        )}

        {Platform.OS !== "web" && (
          <TrackMinimap
            track={raceTrack}
            x={telemetry.x}
            z={telemetry.z}
            heading={telemetry.heading}
            racers={raceFieldRef.current.racers.filter((racer) => !racer.eliminated)}
            traffic={raceFieldRef.current.traffic}
            ghost={
              telemetry.modeHud.ghostDistance !== null &&
              telemetry.modeHud.ghostLateralOffset !== null
                ? {
                    distance: telemetry.modeHud.ghostDistance,
                    lateralOffset: telemetry.modeHud.ghostLateralOffset,
                  }
                : null
            }
          />
        )}

        <View
          style={[
            styles.speedPanel,
            compactLayout && styles.speedPanelCompact,
            compactPortraitLayout && styles.speedPanelPortrait,
            racePhase === "tutorial" && styles.hiddenOverlay,
          ]}
        >
          <View style={styles.speedGaugeRow}>
            <View>
              <Text style={styles.speedLabel}>HIZ</Text>
              <View style={styles.speedValueRow}>
                <Text style={styles.speedValue}>{String(telemetry.speedKmh).padStart(3, "0")}</Text>
                <Text style={styles.speedUnit}>KM/SA</Text>
              </View>
            </View>
            <AnalogSpeedometer
              speedKmh={telemetry.speedKmh}
              maxKmh={vehicle.maxSpeedMps * 3.6}
            />
          </View>
          <View style={styles.speedTrack}>
            <View
              style={[
                styles.speedFill,
                { width: `${Math.min((telemetry.speedKmh / (vehicle.maxSpeedMps * 3.6)) * 100, 100)}%` },
              ]}
            />
          </View>
          <View style={styles.engineRow}>
            <Text style={styles.engineText}>
              VİTES {telemetry.reverse ? "R" : telemetry.speedKmh === 0 ? "N" : `D${telemetry.gear}`}
            </Text>
            <Text style={styles.engineText}>{telemetry.rpm.toLocaleString("tr-TR")} RPM</Text>
          </View>
          <View style={styles.nitroHeader}>
            <Text style={styles.nitroLabel}>{telemetry.nitroActive ? "NİTRO AKTİF" : "NİTRO"}</Text>
            <Text style={styles.nitroPercent}>{Math.round(telemetry.nitroCharge * 100)}%</Text>
          </View>
          <View style={styles.nitroTrack}>
            <View
              style={[
                styles.nitroFill,
                {
                  width: `${telemetry.nitroCharge * 100}%`,
                  backgroundColor: telemetry.nitroActive ? "#FFB547" : palette.gold,
                },
              ]}
            />
          </View>
          {showHudDetails && (
            <Text style={styles.damageText}>HASAR {Math.round(telemetry.damage)}%</Text>
          )}
        </View>

        <View
          style={[
            styles.rightInfo,
            compactLayout && styles.rightInfoCompact,
            compactPortraitLayout && styles.rightInfoPortrait,
            racePhase === "tutorial" && styles.hiddenOverlay,
          ]}
        >
          {showHudDetails && (
            <View style={[styles.modeChip, compactLayout && styles.modeChipCompact]}>
              <Text style={styles.modeChipTitle}>{telemetry.modeHud.title.toLocaleUpperCase("tr-TR")}</Text>
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                adjustsFontSizeToFit={compactLayout}
                style={styles.modeChipObjective}
              >
                {telemetry.modeHud.objective}
              </Text>
            </View>
          )}
          <View style={[styles.racePanel, compactLayout && styles.racePanelCompact]}>
            {raceMode.id !== "elimination" && (
              <>
                <View style={styles.racePanelHeader}>
                  <Text style={styles.raceLabel}>
                    {telemetry.finished ? "YARIŞ BİTTİ" : "TUR"}
                  </Text>
                  <Text style={styles.raceLap}>
                    {String(
                      telemetry.finished
                        ? raceTrack.lapCount
                        : Math.min(telemetry.lapsCompleted + 1, raceTrack.lapCount),
                    ).padStart(2, "0")}
                    <Text style={styles.raceLapTotal}> / {raceTrack.lapCount}</Text>
                  </Text>
                </View>
                <View style={styles.raceDivider} />
              </>
            )}
            <View style={styles.raceTimeRow}>
              <Text style={styles.raceMetaLabel}>GEÇEN SÜRE</Text>
              <Text style={styles.raceTime}>{formatRaceTime(telemetry.lapTimeSeconds)}</Text>
            </View>
            {raceMode.id !== "elimination" && showHudDetails && (
              <View style={styles.raceTimeRow}>
                <Text style={styles.raceMetaLabel}>EN İYİ TUR</Text>
                <Text style={styles.raceTime}>{formatRaceTime(telemetry.bestLapTimeSeconds)}</Text>
              </View>
            )}
            {raceMode.id !== "elimination" && (
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit={compactLayout}
                style={styles.checkpointText}
              >
                KONTROL{" "}
                {telemetry.finished
                  ? raceTrack.checkpoints.length
                  : Math.min(telemetry.checkpointIndex, raceTrack.checkpoints.length)}
                /{raceTrack.checkpoints.length}
              </Text>
            )}
            <View style={styles.positionRow}>
              <Text style={styles.raceMetaLabel}>SIRA</Text>
              <Text style={styles.raceTime}>
                {telemetry.position} / {telemetry.participantCount}
              </Text>
            </View>
            {telemetry.raceGap && (
              <View style={styles.positionRow}>
                <Text style={styles.raceMetaLabel}>
                  {telemetry.raceGap.kind === "to-ahead" ? "ÖNÜNDE" : "AVANTAJ"}
                </Text>
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  adjustsFontSizeToFit
                  style={[styles.raceTime, styles.raceGapValue]}
                >
                  {telemetry.raceGap.racerName} · {telemetry.raceGap.seconds.toFixed(1)} sn
                </Text>
              </View>
            )}
            {compactPortraitLayout && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={mobileHudDetailsVisible ? "Yarış bilgilerini sadeleştir" : "Tüm yarış bilgilerini göster"}
                onPress={() => setMobileHudDetailsVisible((visible) => !visible)}
                style={styles.detailsToggle}
              >
                <Text style={styles.detailsToggleText}>
                  {mobileHudDetailsVisible ? "DAHA AZ −" : "AYRINTILAR +"}
                </Text>
              </Pressable>
            )}
          </View>
          {showKeyboardHelp ? (
            <View style={[styles.helpChip, compactLayout && styles.helpChipCompact]}>
              <Text style={[styles.helpText, compactLayout && styles.helpTextCompact]}>W / ↑ GAZ · A / D DÖN · S / ↓ FREN · R GERİ</Text>
              <Text style={[styles.helpText, compactLayout && styles.helpTextCompact]}>SPACE EL FRENİ · SHIFT NİTRO</Text>
            </View>
          ) : null}
          {!compactLayout && (
            <View style={styles.performanceRow}>
              <FpsCounter compact={false} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Grafik kalitesi ${graphicsQualityMode === "auto" ? "otomatik" : "elle seçilmiş"}: ${getQualityLabel(graphicsQuality)}. Değiştirmek için dokun.`}
                onPress={cycleGraphicsQuality}
                style={({ pressed }) => [
                  styles.qualityButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.qualityLabel}>GRAFİK</Text>
                <Text style={styles.qualityValue}>
                  {graphicsQualityMode === "auto" ? "OTO · " : ""}
                  {getQualityLabel(graphicsQuality)}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {telemetry.shortcutPulseSeconds > 0 && (
          <View pointerEvents="none" style={styles.shortcutToast}>
            <Text style={styles.shortcutToastTitle}>GİZLİ KESTİRME BULUNDU</Text>
            <Text style={styles.shortcutToastDetail}>
              +{Math.round(telemetry.shortcutDistanceSavedMeters)} M İLERLEME · NİTRO DOLDU
            </Text>
          </View>
        )}

        {(telemetry.lapPulseSeconds > 0 || telemetry.finished) && (
          <View style={styles.lapToast}>
            <Text style={styles.lapToastTitle}>
              {telemetry.finished ? "YARIŞ TAMAMLANDI" : `TUR ${telemetry.lapsCompleted} TAMAMLANDI`}
            </Text>
            <Text style={styles.lapToastSubtitle}>
              {telemetry.finished
                ? `EN İYİ TUR · ${formatRaceTime(telemetry.bestLapTimeSeconds)}`
                : `SIRADAKİ · TUR ${telemetry.lapsCompleted + 1}`}
            </Text>
          </View>
        )}

        {telemetry.drifting && (
          <View style={styles.driftBadge}>
            <Text style={styles.driftTitle}>DRIFT</Text>
            <Text style={styles.driftScore}>
              {Math.floor(telemetry.driftScore).toLocaleString("tr-TR")} · x
              {telemetry.driftCombo.toFixed(1)}
            </Text>
          </View>
        )}

        {telemetry.nearMissSeconds > 0 && (
          <View style={styles.nearMissBadge}>
            <Text style={styles.nearMissTitle}>YAKIN GEÇİŞ</Text>
            <Text style={styles.nearMissText}>NİTRO DOLDU</Text>
          </View>
        )}

        <View
          style={[
            styles.utilityGroup,
            compactLayout && styles.utilityGroupCompact,
            portraitLayout && styles.utilityGroupPortrait,
          ]}
        >
          <ControlButton
            label="EL FRENİ"
            accessibilityLabel="El frenini tut"
            onChange={(pressed, source) => setButton("handbrake", pressed, source)}
            compact
            dense={compactLayout}
            secondary
          />
          <ControlButton
            label="NİTRO"
            accessibilityLabel="Nitroyu kullan"
            onChange={(pressed, source) => setButton("nitro", pressed, source)}
            compact
            dense={compactLayout}
            primary
          />
        </View>

        <View
          pointerEvents="box-none"
          style={[
            styles.controlRow,
            compactLayout && styles.controlRowCompact,
            touchControls && styles.controlRowTouch,
            portraitLayout && styles.controlRowPortrait,
          ]}
        >
          {touchControls ? (
            <SteeringWheel compact={compactLayout} onChange={setSteering} />
          ) : (
            <View style={styles.steeringGroup}>
              <ControlButton
                label="‹"
                accessibilityLabel="Sola dön"
                onChange={(pressed, source) =>
                  updateDriveInput(
                    `steering-left:${source}`,
                    pressed ? { steer: -1 } : null,
                  )
                }
                dense={compactLayout}
              />
              <ControlButton
                label="›"
                accessibilityLabel="Sağa dön"
                onChange={(pressed, source) =>
                  updateDriveInput(
                    `steering-right:${source}`,
                    pressed ? { steer: 1 } : null,
                  )
                }
                dense={compactLayout}
              />
            </View>
          )}
          <View style={[styles.pedalGroup, touchControls && styles.pedalGroupTouch]}>
            <ControlButton
              label="FREN"
              accessibilityLabel="Fren"
              onChange={(pressed, source) => setButton("brake", pressed, source)}
              dense={compactLayout}
              secondary
            />
            <ControlButton
              label="GAZ"
              accessibilityLabel="Gaz"
              onChange={(pressed, source) => setButton("throttle", pressed, source)}
              dense={compactLayout}
              primary
            />
            <ControlButton
              label="GERİ"
              accessibilityLabel="Geri vites"
              onChange={(pressed, source) => setButton("reverse", pressed, source)}
              dense={compactLayout}
              secondary
            />
          </View>
        </View>
      </View>}
      {!debugMode && !photoCapturing && !photoVisible && (
        <RaceOverlays
          phase={racePhase}
          countdownValue={countdownValue}
          tutorialStep={tutorialStep}
          tutorialStorageWarning={
            tutorialStorageWarning ??
            garageTuningError ??
            (!garageTuningReady ? "Garaj ve araç geliştirmeleri yükleniyor." : null)
          }
          summary={{
            modeTitle: telemetry.modeHud.title,
            modeObjective: telemetry.modeHud.objective,
            modeOutcome: telemetry.modeHud.outcome,
            trackName: track.name,
            duelReward:
              raceMode.id === "duel" &&
              telemetry.modeHud.outcome === "won" &&
              raceStorageNotice?.includes("garajda açıldı")
                ? DUEL_REWARD_VEHICLE_NAME
                : null,
            storageNotice: raceStorageNotice,
            economyReward,
            economyRewardError,
            careerResult,
            raceTimeSeconds: telemetry.raceTimeSeconds,
            bestLapTimeSeconds: telemetry.bestLapTimeSeconds,
            driftScore: telemetry.driftScore,
            damage: telemetry.damage,
            position: telemetry.position,
            participantCount: telemetry.participantCount,
          }}
          onTutorialNext={advanceTutorial}
          onTutorialSkip={completeTutorial}
          onResume={resumeRace}
          onRestart={restartRace}
          onMenu={() => router.back()}
          careerMode={!!careerEvent}
          compactLayout={compactLayout}
          compactPortraitLayout={compactPortraitLayout}
          gyroEnabled={tiltEnabled}
          gyroUnavailable={gyroUnavailable}
          graphicsQualityLabel={`${graphicsQualityMode === "auto" ? "OTO" : "ELLE"} · ${getQualityLabel(graphicsQuality)}`}
          onToggleGyro={() => void toggleGyroSteering()}
          onCycleGraphicsQuality={cycleGraphicsQuality}
        />
      )}
      <PhotoModePanel
        visible={photoVisible && !photoCapturing}
        camera={photoCamera}
        filter={photoFilter}
        captureReady={captureReady}
        statusMessage={photoStatus}
        onAdjustCamera={adjustPhotoCamera}
        onCycleFilter={cyclePhotoFilter}
        onClose={closePhotoMode}
        onCapture={takePhoto}
      />
      <RaceAudioSettingsPanel
        visible={audioPanelVisible && !photoCapturing}
        values={audioMix}
        muted={audioMuted}
        message={audioStatus}
        onChange={changeAudioMix}
        onToggleMute={() => setAudioMuted((muted) => !muted)}
        onClose={() => setAudioPanelVisible(false)}
      />
    </View>
  );
}

function ControlButton({
  label,
  accessibilityLabel,
  onChange,
  primary = false,
  secondary = false,
  compact = false,
  dense = false,
}: {
  label: string;
  accessibilityLabel: string;
  onChange: (pressed: boolean, source: string) => void;
  primary?: boolean;
  secondary?: boolean;
  compact?: boolean;
  dense?: boolean;
}) {
  const pedal = label === "GAZ" || label === "FREN";
  const onChangeRef = useRef(onChange);
  const touchIds = useRef(new Set<number>());
  const pointerIds = useRef(new Set<number>());
  const suppressAccessibilityPress = useRef(false);
  onChangeRef.current = onChange;

  const updateSource = (kind: "touch" | "pointer", id: number, pressed: boolean) => {
    onChangeRef.current(pressed, `${kind}:${id}`);
  };

  const releaseTouches = (ids: readonly number[]) => {
    for (const id of ids) {
      if (!touchIds.current.delete(id)) continue;
      updateSource("touch", id, false);
    }
  };

  const releasePointers = () => {
    for (const id of pointerIds.current) updateSource("pointer", id, false);
    pointerIds.current.clear();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="Basılı tutarak sürüş kontrolünü kullan"
      onPress={() => {
        if (suppressAccessibilityPress.current) {
          suppressAccessibilityPress.current = false;
          return;
        }
        const source = `accessibility:${Date.now()}`;
        onChangeRef.current(true, source);
        requestAnimationFrame(() => onChangeRef.current(false, source));
      }}
      onTouchStart={Platform.OS === "web" ? undefined : (event) => {
        suppressAccessibilityPress.current = true;
        const changedTouches = event.nativeEvent.changedTouches as unknown as
          | Array<{ identifier: number }>
          | undefined;
        for (const touch of changedTouches ?? []) {
          if (touchIds.current.has(touch.identifier)) continue;
          touchIds.current.add(touch.identifier);
          updateSource("touch", touch.identifier, true);
        }
      }}
      onTouchEnd={Platform.OS === "web" ? undefined : (event) => {
        const changedTouches = event.nativeEvent.changedTouches as unknown as
          | Array<{ identifier: number }>
          | undefined;
        releaseTouches((changedTouches ?? []).map((touch) => touch.identifier));
      }}
      onTouchCancel={Platform.OS === "web" ? undefined : () => {
        releaseTouches([...touchIds.current]);
      }}
      onPointerDown={Platform.OS === "web" ? (event) => {
        suppressAccessibilityPress.current = true;
        const pointerId = (
          event.nativeEvent as typeof event.nativeEvent & { pointerId: number }
        ).pointerId;
        if (pointerIds.current.has(pointerId)) return;
        pointerIds.current.add(pointerId);
        const target = event.currentTarget as unknown as {
          setPointerCapture?: (id: number) => void;
        };
        target.setPointerCapture?.(pointerId);
        updateSource("pointer", pointerId, true);
      } : undefined}
      onPointerUp={Platform.OS === "web" ? (event) => {
        const pointerId = (
          event.nativeEvent as typeof event.nativeEvent & { pointerId: number }
        ).pointerId;
        if (!pointerIds.current.delete(pointerId)) return;
        updateSource("pointer", pointerId, false);
      } : undefined}
      onPointerCancel={Platform.OS === "web" ? releasePointers : undefined}
      style={({ pressed }) => [
        styles.controlButton,
        dense && styles.controlButtonDense,
        primary && (label === "GAZ" ? styles.gasButton : styles.nitroButton),
        dense && primary && label === "GAZ" && styles.gasButtonDense,
        secondary && (label === "FREN" ? styles.brakeButton : styles.utilityButton),
        dense && secondary && label === "FREN" && styles.brakeButtonDense,
        compact && styles.compactButton,
        pressed && styles.controlPressed,
      ]}
    >
      <View pointerEvents="none" style={styles.controlButtonContent}>
        {pedal && (
          <Text style={[styles.controlGlyph, label === "GAZ" ? styles.gasText : styles.brakeText]}>
            {label === "GAZ" ? "▲" : "■"}
          </Text>
        )}
        <Text
          pointerEvents="none"
        style={[
          styles.controlText,
          primary && styles.gasText,
          secondary && styles.brakeText,
          compact && styles.compactText,
        ]}
      >
        {label}
      </Text>
      </View>
    </Pressable>
  );
}

function SteeringWheel({
  compact,
  onChange,
}: {
  compact: boolean;
  onChange: (value: number) => void;
}) {
  const maximumRotation = STEERING_WHEEL_ROTATION_LIMIT;
  const wheelAngle = useRef(new Animated.Value(0)).current;
  const wheelAngleRef = useRef(0);
  const previousTouchAngle = useRef<number | null>(null);
  const activeTouchIdRef = useRef<number | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const wheelSize = compact ? 116 : 138;

  const releaseWheel = () => {
    activeTouchIdRef.current = null;
    activePointerIdRef.current = null;
    previousTouchAngle.current = null;
    onChangeRef.current(0);
    Animated.spring(wheelAngle, {
      toValue: 0,
      useNativeDriver: true,
      stiffness: 125,
      damping: 17,
      mass: 0.8,
    }).start();
  };

  const inputAngle = (x: number, y: number) => {
    const angle = Math.atan2(y - wheelSize / 2, x - wheelSize / 2);
    const previous = previousTouchAngle.current;
    previousTouchAngle.current = angle;
    if (previous === null) return;

    wheelAngleRef.current = accumulateSteeringWheelRotation(
      wheelAngleRef.current,
      previous,
      angle,
    );
    wheelAngle.stopAnimation();
    wheelAngle.setValue(wheelAngleRef.current);
    onChangeRef.current(wheelAngleRef.current / maximumRotation);
  };

  const coordinates = (
    localX: number | undefined,
    localY: number | undefined,
    clientX: number | undefined,
    clientY: number | undefined,
    target: unknown,
  ) => {
    let x = localX;
    let y = localY;
    if (
      clientX !== undefined &&
      clientY !== undefined &&
      Number.isFinite(clientX) &&
      Number.isFinite(clientY)
    ) {
      const element = target as {
        getBoundingClientRect?: () => { left: number; top: number };
      } | null;
      const bounds = element?.getBoundingClientRect?.();
      if (bounds) {
        x = clientX - bounds.left;
        y = clientY - bounds.top;
      }
    }
    return {
      x: Number.isFinite(x) ? x! : wheelSize / 2,
      y: Number.isFinite(y) ? y! : wheelSize / 2,
    };
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Direksiyon simidi, 450 derece sağa ve sola"
      accessibilityHint="Simidi parmağınızla çevirin; bıraktığınızda merkeze döner"
      style={[styles.steeringWheel, compact && styles.steeringWheelCompact]}
      onTouchStart={Platform.OS === "web" ? undefined : (event) => {
        if (activeTouchIdRef.current !== null) return;
        const touch = event.nativeEvent.changedTouches[0] as unknown as
          | {
              identifier: number;
              locationX?: number;
              locationY?: number;
              clientX?: number;
              clientY?: number;
            }
          | undefined;
        if (!touch) return;
        activeTouchIdRef.current = touch.identifier;
        wheelAngle.stopAnimation();
        wheelAngleRef.current = 0;
        wheelAngle.setValue(0);
        const point = coordinates(
          touch.locationX,
          touch.locationY,
          touch.clientX,
          touch.clientY,
          event.currentTarget,
        );
        inputAngle(point.x, point.y);
      }}
      onTouchMove={Platform.OS === "web" ? undefined : (event) => {
        const activeTouchId = activeTouchIdRef.current;
        if (activeTouchId === null) return;
        const touches = event.nativeEvent.touches as unknown as Array<{
          identifier: number;
          locationX?: number;
          locationY?: number;
          clientX?: number;
          clientY?: number;
        }>;
        const touch = touches.find((entry) => entry.identifier === activeTouchId);
        if (touch) {
          const point = coordinates(
            touch.locationX,
            touch.locationY,
            touch.clientX,
            touch.clientY,
            event.currentTarget,
          );
          inputAngle(point.x, point.y);
        }
      }}
      onTouchEnd={Platform.OS === "web" ? undefined : (event) => {
        const activeTouchId = activeTouchIdRef.current;
        const changedTouches = event.nativeEvent.changedTouches as unknown as Array<{
          identifier: number;
        }>;
        if (
          activeTouchId !== null &&
          changedTouches.some((entry) => entry.identifier === activeTouchId)
        ) {
          releaseWheel();
        }
      }}
      onTouchCancel={Platform.OS === "web" ? undefined : () => {
        if (activeTouchIdRef.current !== null) releaseWheel();
      }}
      onPointerDown={Platform.OS === "web" ? (event) => {
        if (activePointerIdRef.current !== null) return;
        const pointer = event.nativeEvent as typeof event.nativeEvent & {
          pointerId: number;
          clientX?: number;
          clientY?: number;
        };
        activePointerIdRef.current = pointer.pointerId;
        wheelAngle.stopAnimation();
        wheelAngleRef.current = 0;
        wheelAngle.setValue(0);
        const target = event.currentTarget as unknown as {
          setPointerCapture?: (pointerId: number) => void;
        };
        target.setPointerCapture?.(pointer.pointerId);
        const point = coordinates(
          undefined,
          undefined,
          pointer.clientX,
          pointer.clientY,
          event.currentTarget,
        );
        inputAngle(point.x, point.y);
      } : undefined}
      onPointerMove={Platform.OS === "web" ? (event) => {
        const pointer = event.nativeEvent as typeof event.nativeEvent & {
          pointerId: number;
          clientX?: number;
          clientY?: number;
        };
        if (activePointerIdRef.current !== pointer.pointerId) return;
        const point = coordinates(
          undefined,
          undefined,
          pointer.clientX,
          pointer.clientY,
          event.currentTarget,
        );
        inputAngle(point.x, point.y);
      } : undefined}
      onPointerUp={Platform.OS === "web" ? (event) => {
        const pointerId = (
          event.nativeEvent as typeof event.nativeEvent & { pointerId: number }
        ).pointerId;
        if (activePointerIdRef.current !== pointerId) return;
        releaseWheel();
      } : undefined}
      onPointerCancel={Platform.OS === "web" ? () => {
        if (activePointerIdRef.current !== null) releaseWheel();
      } : undefined}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.steeringWheelRim,
          compact && styles.steeringWheelRimCompact,
          {
            transform: [
              {
                rotate: wheelAngle.interpolate({
                  inputRange: [-maximumRotation, maximumRotation],
                  outputRange: [`-${maximumRotation}rad`, `${maximumRotation}rad`],
                }),
              },
            ],
          },
        ]}
      >
        <View style={[styles.steeringSpoke, styles.steeringSpokeTop]} />
        <View style={[styles.steeringSpoke, styles.steeringSpokeLeft]} />
        <View style={[styles.steeringSpoke, styles.steeringSpokeRight]} />
        <View style={styles.steeringWheelHub}>
          <Text style={styles.steeringWheelMark}>T</Text>
        </View>
      </Animated.View>
      <Text pointerEvents="none" style={[styles.steeringWheelLabel, compact && styles.steeringWheelLabelCompact]}>
        DIREKSİYON
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: palette.ink,
    flex: 1,
    overflow: "hidden",
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "space-between",
    paddingBottom: 20,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  overlayCompact: {
    paddingBottom: 12,
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  hiddenOverlay: {
    display: "none",
  },
  topBar: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  topBarCompact: {
    alignItems: "center",
    flexWrap: "nowrap",
    gap: 3,
    justifyContent: "space-between",
  },
  menuButton: {
    alignItems: "center",
    backgroundColor: "rgba(13, 25, 34, 0.86)",
    borderColor: "rgba(255, 255, 255, 0.28)",
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    minHeight: 45,
    paddingHorizontal: 14,
  },
  menuButtonCompact: {
    borderRadius: 11,
    minHeight: 34,
    paddingHorizontal: 7,
  },
  backArrow: {
    color: "#E7C77C",
    fontSize: 25,
    lineHeight: 27,
  },
  menuButtonText: {
    color: "#F2F5F4",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  trackChip: {
    alignItems: "center",
    backgroundColor: "rgba(13, 25, 34, 0.82)",
    borderColor: "rgba(255, 255, 255, 0.24)",
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  trackChipCompact: {
    flexGrow: 1,
    flexShrink: 1,
    maxWidth: "55%",
    minWidth: 0,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  trackChipCopyCompact: {
    flexShrink: 1,
    minWidth: 0,
  },
  topBarSecondary: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
  },
  topBarSecondaryCompact: {
    flexShrink: 0,
    gap: 3,
  },
  liveDot: {
    backgroundColor: palette.red,
    borderRadius: 4,
    height: 7,
    width: 7,
  },
  trackTitle: {
    color: "#F2F5F4",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.3,
    textAlign: "center",
  },
  trackTitleCompact: {
    fontSize: 8,
    letterSpacing: 0.35,
  },
  trackSubtitle: {
    color: "#E7C77C",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1.6,
    marginTop: 3,
    textAlign: "center",
  },
  trackSubtitleCompact: {
    fontSize: 7,
    letterSpacing: 0.35,
  },
  trackConditions: {
    color: "#C6D1D1",
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginTop: 3,
    textAlign: "center",
  },
  orientationNotice: {
    alignSelf: "center",
    backgroundColor: "rgba(10, 22, 31, 0.86)",
    borderColor: "rgba(231, 199, 124, 0.74)",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    position: "absolute",
    top: 48,
    zIndex: 4,
  },
  orientationNoticeText: {
    color: "#F2E4C4",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.75,
  },
  cameraButton: {
    alignItems: "flex-end",
    backgroundColor: "rgba(13, 25, 34, 0.86)",
    borderColor: "rgba(255, 255, 255, 0.28)",
    borderRadius: 15,
    borderWidth: 1,
    minHeight: 45,
    justifyContent: "center",
    paddingHorizontal: 13,
    minWidth: 78,
  },
  cameraButtonCompact: {
    minHeight: 34,
    minWidth: 36,
    width: 36,
    paddingHorizontal: 5,
  },
  cameraNameCompact: {
    fontSize: 13,
    letterSpacing: 0,
    marginTop: 0,
  },
  cameraCaption: {
    color: "#B6C4C6",
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  cameraName: {
    color: "#E7C77C",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginTop: 3,
  },
  pauseButton: {
    alignItems: "center",
    backgroundColor: "rgba(13, 25, 34, 0.86)",
    borderColor: "rgba(255, 255, 255, 0.28)",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    height: 45,
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  pauseButtonCompact: {
    height: 34,
    gap: 3,
    paddingHorizontal: 5,
  },
  pauseSymbol: {
    color: "#E7C77C",
    fontSize: 14,
    fontWeight: "900",
  },
  pauseText: {
    color: "#F2F5F4",
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  speedPanel: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(10, 22, 31, 0.84)",
    borderColor: "rgba(255, 255, 255, 0.24)",
    borderRadius: 17,
    borderWidth: 1,
    elevation: 5,
    left: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    position: "absolute",
    top: 78,
    width: 188,
  },
  speedPanelCompact: {
    left: 0,
    maxWidth: 260,
    minWidth: 188,
    paddingHorizontal: 9,
    paddingVertical: 8,
    top: 54,
    width: "30%",
  },
  speedPanelPortrait: {
    borderRadius: 13,
    minWidth: 0,
    paddingHorizontal: 8,
    paddingVertical: 7,
    top: 100,
    width: "42%",
  },
  speedGaugeRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  speedLabel: {
    color: "#B6C4C6",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 2,
  },
  speedValueRow: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: 6,
    marginTop: 1,
  },
  speedValue: {
    color: "#F4F7F5",
    fontSize: 33,
    fontVariant: ["tabular-nums"],
    fontWeight: "800",
    letterSpacing: -1,
  },
  speedUnit: {
    color: "#E7C77C",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
  },
  speedTrack: {
    backgroundColor: "rgba(230, 241, 240, 0.22)",
    borderRadius: 3,
    height: 4,
    marginTop: 4,
    overflow: "hidden",
    width: "100%",
  },
  speedFill: {
    backgroundColor: "#52D3A9",
    borderRadius: 3,
    height: "100%",
  },
  engineRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 7,
  },
  engineText: {
    color: "#D2DDDC",
    fontSize: 8,
    fontVariant: ["tabular-nums"],
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  nitroHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  nitroLabel: {
    color: "#E7C77C",
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  nitroPercent: {
    color: "#F4F7F5",
    fontSize: 7,
    fontVariant: ["tabular-nums"],
    fontWeight: "800",
  },
  nitroTrack: {
    backgroundColor: "rgba(230, 241, 240, 0.22)",
    borderRadius: 3,
    height: 4,
    marginTop: 4,
    overflow: "hidden",
  },
  nitroFill: {
    borderRadius: 3,
    height: "100%",
  },
  damageText: {
    color: "#B6C4C6",
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 7,
  },
  rightInfo: {
    alignItems: "flex-end",
    gap: 8,
    position: "absolute",
    right: 20,
    top: 78,
  },
  rightInfoCompact: {
    alignItems: "stretch",
    gap: 6,
    maxWidth: 320,
    minWidth: 190,
    right: 0,
    top: 54,
    width: "34%",
  },
  rightInfoPortrait: {
    gap: 5,
    minWidth: 0,
    top: 100,
    width: "50%",
  },
  performanceRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
    position: "absolute",
    right: 0,
    top: -22,
    zIndex: 12,
  },
  qualityButton: {
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    borderColor: "#E4D6B6",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 34,
    paddingHorizontal: 8,
  },
  qualityLabel: {
    color: palette.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  qualityValue: {
    color: palette.cream,
    fontSize: 9,
    fontVariant: ["tabular-nums"],
    fontWeight: "900",
  },
  headerAction: {
    backgroundColor: "rgba(13, 25, 34, 0.86)",
    borderColor: "rgba(255, 255, 255, 0.28)",
    borderRadius: 12,
    borderWidth: 1,
    height: 45,
    justifyContent: "center",
    minWidth: 50,
    paddingHorizontal: 7,
  },
  headerActionCompact: {
    height: 34,
    minWidth: 36,
    paddingHorizontal: 4,
  },
  headerActionText: {
    color: "#E7C77C",
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.8,
    textAlign: "center",
  },
  modeChip: {
    backgroundColor: "rgba(10, 22, 31, 0.84)",
    borderColor: "rgba(255, 255, 255, 0.24)",
    borderRadius: 13,
    borderWidth: 1,
    maxWidth: 230,
    minWidth: 178,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  modeChipCompact: {
    minWidth: 0,
    paddingHorizontal: 8,
    width: "100%",
  },
  modeChipTitle: {
    color: "#E7C77C",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
  },
  modeChipObjective: {
    color: "#EAF0EE",
    fontSize: 8,
    fontVariant: ["tabular-nums"],
    fontWeight: "700",
    marginTop: 3,
  },
  racePanel: {
    backgroundColor: "rgba(10, 22, 31, 0.84)",
    borderColor: "rgba(255, 255, 255, 0.24)",
    borderRadius: 16,
    borderWidth: 1,
    minWidth: 178,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  racePanelCompact: {
    minWidth: 0,
    paddingHorizontal: 9,
    paddingVertical: 7,
    width: "100%",
  },
  detailsToggle: {
    alignSelf: "flex-end",
    marginTop: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  detailsToggleText: {
    color: "#E7C77C",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  racePanelHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  raceLabel: {
    color: "#E7C77C",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  raceLap: {
    color: "#F4F7F5",
    fontSize: 15,
    fontVariant: ["tabular-nums"],
    fontWeight: "900",
  },
  raceLapTotal: {
    color: "#B6C4C6",
    fontSize: 9,
    fontWeight: "700",
  },
  raceDivider: {
    backgroundColor: "rgba(230, 241, 240, 0.18)",
    height: 1,
    marginVertical: 5,
  },
  raceTimeRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 2,
  },
  raceMetaLabel: {
    color: "#B6C4C6",
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 1,
  },
  raceTime: {
    color: "#F4F7F5",
    fontSize: 9,
    fontVariant: ["tabular-nums"],
    fontWeight: "800",
  },
  raceGapValue: {
    flex: 1,
    marginLeft: 6,
    minWidth: 0,
    textAlign: "right",
  },
  checkpointText: {
    color: "#E7C77C",
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 1.1,
    marginTop: 5,
    textAlign: "right",
  },
  positionRow: {
    alignItems: "center",
    borderTopColor: "rgba(242, 210, 139, 0.14)",
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 5,
    paddingTop: 5,
  },
  helpChip: {
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    borderColor: "#E3D8C2",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  helpChipCompact: {
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  helpText: {
    color: palette.cream,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.7,
  },
  helpTextCompact: {
    fontSize: 6,
    letterSpacing: 0.15,
  },
  lapToast: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: "rgba(255, 255, 255, 0.97)",
    borderColor: "#D8C28F",
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingVertical: 12,
    position: "absolute",
    top: "38%",
  },
  lapToastTitle: {
    color: palette.goldLight,
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 1.6,
  },
  lapToastSubtitle: {
    color: palette.cream,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
    marginTop: 4,
  },
  shortcutToast: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: "rgba(239, 249, 250, 0.97)",
    borderColor: "#77B7BD",
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 9,
    position: "absolute",
    top: "24%",
  },
  shortcutToastTitle: {
    color: "#28676D",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  shortcutToastDetail: {
    color: palette.cream,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.7,
    marginTop: 3,
  },
  controlRow: {
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  controlRowCompact: {
    paddingHorizontal: 0,
  },
  controlRowPortrait: {
    paddingBottom: 1,
  },
  controlRowTouch: {
    ...StyleSheet.absoluteFill,
    bottom: 12,
    justifyContent: "space-between",
    paddingHorizontal: 12,
    zIndex: 8,
  },
  utilityGroup: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: 8,
    position: "absolute",
    right: 20,
    bottom: 104,
  },
  utilityGroupCompact: {
    bottom: 88,
    gap: 8,
    left: "50%",
    right: undefined,
    transform: [{ translateX: -76 }],
  },
  utilityGroupPortrait: {
    bottom: 160,
    left: "50%",
    right: undefined,
    transform: [{ translateX: -72 }],
  },
  driftBadge: {
    alignItems: "flex-end",
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    borderColor: "#E3D8C2",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    position: "absolute",
    right: 20,
    top: "47%",
  },
  nearMissBadge: {
    alignItems: "flex-end",
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderColor: "#E8C487",
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 7,
    position: "absolute",
    right: 20,
    top: "58%",
  },
  nearMissTitle: {
    color: "#9A5B09",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  nearMissText: {
    color: palette.cream,
    fontSize: 8,
    fontWeight: "800",
    marginTop: 2,
  },
  driftTitle: {
    color: palette.gold,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.8,
  },
  driftScore: {
    color: palette.cream,
    fontSize: 11,
    fontVariant: ["tabular-nums"],
    fontWeight: "800",
    marginTop: 2,
  },
  steeringGroup: {
    flexDirection: "row",
    gap: 11,
  },
  steeringWheel: {
    alignItems: "center",
    backgroundColor: "rgba(17, 29, 38, 0.55)",
    borderColor: "rgba(255, 255, 255, 0.43)",
    borderRadius: 76,
    borderWidth: 1,
    height: 148,
    justifyContent: "center",
    width: 148,
  },
  steeringWheelCompact: {
    height: 124,
    width: 124,
  },
  steeringWheelRim: {
    alignItems: "center",
    backgroundColor: "rgba(30, 42, 48, 0.72)",
    borderColor: "#E4D6B6",
    borderRadius: 58,
    borderWidth: 8,
    height: 108,
    justifyContent: "center",
    position: "absolute",
    width: 108,
  },
  steeringWheelRimCompact: {
    borderRadius: 49,
    height: 92,
    width: 92,
  },
  steeringSpoke: {
    backgroundColor: "#D6D8D3",
    borderRadius: 4,
    position: "absolute",
  },
  steeringSpokeTop: {
    height: 32,
    top: 10,
    width: 7,
  },
  steeringSpokeLeft: {
    height: 32,
    left: 19,
    top: 47,
    transform: [{ rotate: "48deg" }],
    width: 7,
  },
  steeringSpokeRight: {
    height: 32,
    right: 19,
    top: 47,
    transform: [{ rotate: "-48deg" }],
    width: 7,
  },
  steeringWheelHub: {
    alignItems: "center",
    backgroundColor: "#B69552",
    borderColor: "#F5E1AE",
    borderRadius: 18,
    borderWidth: 2,
    height: 34,
    justifyContent: "center",
    position: "absolute",
    width: 34,
  },
  steeringWheelMark: {
    color: "#24333A",
    fontSize: 18,
    fontWeight: "900",
    lineHeight: 21,
  },
  steeringWheelLabel: {
    bottom: 7,
    color: "#F3E4BE",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.3,
    position: "absolute",
  },
  steeringWheelLabelCompact: {
    bottom: 5,
    fontSize: 7,
  },
  pedalGroup: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: 10,
  },
  pedalGroupTouch: {
    flexDirection: "column",
    gap: 10,
  },
  controlButton: {
    alignItems: "center",
    backgroundColor: "rgba(13, 25, 34, 0.9)",
    borderColor: "rgba(245, 248, 246, 0.6)",
    borderRadius: 18,
    borderWidth: 2,
    elevation: 5,
    height: 66,
    justifyContent: "center",
    minWidth: 76,
    paddingHorizontal: 14,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.32,
    shadowRadius: 8,
  },
  controlButtonDense: {
    borderRadius: 16,
    height: 56,
    minWidth: 60,
    paddingHorizontal: 10,
  },
  gasButton: {
    backgroundColor: "#168B6B",
    borderColor: "#79E7C0",
    height: 78,
    minWidth: 88,
  },
  gasButtonDense: {
    height: 68,
    minWidth: 72,
  },
  nitroButton: {
    backgroundColor: palette.red,
    borderColor: "#F07D72",
  },
  brakeButton: {
    backgroundColor: "#B9403B",
    borderColor: "#F28A7F",
    height: 68,
    minWidth: 72,
  },
  brakeButtonDense: {
    height: 64,
    minWidth: 68,
  },
  utilityButton: {
    backgroundColor: "rgba(13, 25, 34, 0.9)",
    borderColor: "rgba(255, 255, 255, 0.44)",
  },
  compactButton: {
    borderRadius: 11,
    height: 56,
    minWidth: 72,
    paddingHorizontal: 7,
  },
  compactText: {
    fontSize: 8,
    letterSpacing: 0.8,
  },
  controlPressed: {
    borderColor: "#FFF4D6",
    elevation: 1,
    opacity: 0.88,
    shadowOpacity: 0.12,
    transform: [{ scale: 0.94 }, { translateY: 2 }],
  },
  controlButtonContent: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  controlGlyph: {
    fontSize: 13,
    fontWeight: "900",
    lineHeight: 15,
  },
  controlText: {
    color: "#F2F5F4",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  gasText: {
    color: "#E7FFF5",
  },
  brakeText: {
    color: "#FFF0ED",
  },
  pressed: {
    opacity: 0.72,
  },
});
