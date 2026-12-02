export type GraphicsQualityTier = "low" | "medium" | "high";
export type GraphicsQualityMode = "auto" | GraphicsQualityTier;

export type GraphicsQualityPreset = {
  dpr: number;
  shadowMapSize: number;
  weatherParticles: number;
  fogNear: number;
  fogFar: number;
  sceneryDistance: number;
  scenerySampleStep: number;
};

export type AdaptiveQualityState = {
  tier: GraphicsQualityTier;
  lowFrameSeconds: number;
  highFrameSeconds: number;
};

export const GRAPHICS_QUALITY_PRESETS: Record<
  GraphicsQualityTier,
  GraphicsQualityPreset
> = {
  low: {
    dpr: 0.65,
    shadowMapSize: 256,
    weatherParticles: 120,
    fogNear: 42,
    fogFar: 155,
    sceneryDistance: 220,
    scenerySampleStep: 14,
  },
  medium: {
    dpr: 1,
    shadowMapSize: 512,
    weatherParticles: 250,
    fogNear: 70,
    fogFar: 260,
    sceneryDistance: 340,
    scenerySampleStep: 9,
  },
  high: {
    dpr: 1.5,
    shadowMapSize: 1024,
    weatherParticles: 420,
    fogNear: 90,
    fogFar: 360,
    sceneryDistance: 470,
    scenerySampleStep: 6,
  },
};

const QUALITY_ORDER: GraphicsQualityTier[] = ["low", "medium", "high"];
const DOWNGRADE_FPS = 40;
const UPGRADE_FPS = 55;
const DOWNGRADE_DELAY_SECONDS = 1.5;
const UPGRADE_DELAY_SECONDS = 8;

export function createAdaptiveQualityState(
  tier: GraphicsQualityTier = "medium",
): AdaptiveQualityState {
  return { tier, lowFrameSeconds: 0, highFrameSeconds: 0 };
}

export function advanceAdaptiveQuality(
  state: AdaptiveQualityState,
  fps: number,
  elapsedSeconds: number,
): AdaptiveQualityState {
  if (!Number.isFinite(fps) || !Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) {
    return state;
  }

  if (fps < DOWNGRADE_FPS) {
    const lowFrameSeconds = state.lowFrameSeconds + elapsedSeconds;
    const index = QUALITY_ORDER.indexOf(state.tier);
    if (lowFrameSeconds < DOWNGRADE_DELAY_SECONDS || index <= 0) {
      return { tier: state.tier, lowFrameSeconds, highFrameSeconds: 0 };
    }
    return {
      tier: QUALITY_ORDER[index - 1] ?? "low",
      lowFrameSeconds: 0,
      highFrameSeconds: 0,
    };
  }

  if (fps > UPGRADE_FPS) {
    const highFrameSeconds = state.highFrameSeconds + elapsedSeconds;
    const index = QUALITY_ORDER.indexOf(state.tier);
    if (highFrameSeconds < UPGRADE_DELAY_SECONDS || index >= QUALITY_ORDER.length - 1) {
      return { tier: state.tier, lowFrameSeconds: 0, highFrameSeconds };
    }
    return {
      tier: QUALITY_ORDER[index + 1] ?? "high",
      lowFrameSeconds: 0,
      highFrameSeconds: 0,
    };
  }

  return { tier: state.tier, lowFrameSeconds: 0, highFrameSeconds: 0 };
}

export function getNextGraphicsQualityMode(
  mode: GraphicsQualityMode,
): GraphicsQualityMode {
  const modes: GraphicsQualityMode[] = ["auto", ...QUALITY_ORDER];
  const index = modes.indexOf(mode);
  return modes[(index + 1) % modes.length] ?? "auto";
}

export function getQualityLabel(tier: GraphicsQualityTier): string {
  return tier === "low" ? "DÜŞÜK" : tier === "high" ? "YÜKSEK" : "ORTA";
}
