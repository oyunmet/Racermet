import { clamp } from "./vehicleMotion";

export function getSpeedLineOpacity(
  speedMps: number,
  maxSpeedMps: number,
  nitroActive: boolean,
): number {
  const speedRatio = clamp(speedMps / Math.max(maxSpeedMps, 1), 0, 1);
  const speedOpacity = clamp((speedRatio - 0.58) * 0.68, 0, 0.28);
  return clamp(speedOpacity + (nitroActive ? 0.12 : 0), 0, 0.4);
}
