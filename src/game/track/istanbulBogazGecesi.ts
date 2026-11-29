import { createSplineTrack } from "./splineTrack";

export const ISTANBUL_BOGAZ_GECESI = createSplineTrack({
  id: "istanbul-bogaz-gecesi",
  name: "İSTANBUL · BOĞAZ GECESİ",
  subtitle: "TULPAR KUPASI · 3 TUR",
  roadWidth: 14,
  lapCount: 3,
  samplesPerSegment: 28,
  checkpointLabels: ["KÖPRÜ KULESİ", "KIYI VIRAJI", "SURLAR"],
  wetSurfaceSections: [{ startFraction: 0.38, endFraction: 0.54, surface: "wet-asphalt" }],
  rampFractions: [0.7],
  controlPoints: [
    { x: 0, z: 0 },
    { x: 0, z: -80 },
    { x: 24, z: -150 },
    { x: 82, z: -218 },
    { x: 168, z: -222 },
    { x: 238, z: -170 },
    { x: 252, z: -78 },
    { x: 215, z: 12 },
    { x: 145, z: 68 },
    { x: 54, z: 74 },
    { x: -18, z: 26 },
    { x: -54, z: -44 },
    { x: -46, z: -114 },
    { x: -18, z: -73 },
  ],
});
