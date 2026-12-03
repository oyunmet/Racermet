import { createSplineTrack } from "./splineTrack";

export const ISTANBUL_BOGAZ_GECESI = createSplineTrack({
  id: "istanbul-bogaz-gecesi",
  name: "İSTANBUL · BOĞAZ SAHİL YOLU",
  subtitle: "TULPAR KUPASI · 3 TUR",
  roadWidth: 14,
  lapCount: 3,
  samplesPerSegment: 64,
  checkpointLabels: ["KÖPRÜ KULESİ", "KIYI VIRAJI", "SURLAR"],
  wetSurfaceSections: [{ startFraction: 0.38, endFraction: 0.54, surface: "wet-asphalt" }],
  rampFractions: [0.14, 0.52, 0.83],
  pitLane: { startFraction: 0.025, endFraction: 0.12, side: 1, width: 7 },
  shortcut: {
    id: "istanbul-1-hidden-route",
    title: "Gizli kestirme",
    hint: "Köprü ayağındaki servis şeridinin iç çizgisini ara.",
    entryFraction: 0.27,
    exitFraction: 0.36,
    side: -1,
  },
  controlPoints: [
    { x: -240, z: -360 },
    { x: -160, z: -360 },
    { x: -80, z: -360 },
    { x: 0, z: -360 },
    { x: 80, z: -360 },
    { x: 160, z: -360 },
    { x: 240, z: -360 },
    { x: 400, z: -300 },
    { x: 525, z: -200 },
    { x: 600, z: 0 },
    { x: 525, z: 200 },
    { x: 400, z: 300 },
    { x: 240, z: 360 },
    { x: 160, z: 360 },
    { x: 80, z: 360 },
    { x: 0, z: 360 },
    { x: -80, z: 360 },
    { x: -160, z: 360 },
    { x: -240, z: 360 },
    { x: -400, z: 300 },
    { x: -525, z: 200 },
    { x: -600, z: 0 },
    { x: -525, z: -200 },
    { x: -400, z: -300 },
  ].map((point, index, points) => {
    const progress = index / points.length;
    return {
      ...point,
      elevation:
        Math.sin(progress * Math.PI * 2) * 11 +
        Math.sin(progress * Math.PI * 4) * 2.5,
    };
  }),
});
