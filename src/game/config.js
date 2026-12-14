const CDN = "https://cdn.jsdelivr.net/gh/oyunmet/Racermet@main/public/models";

export const TRACK = {
  name: "İstanbul – Boğaz Gecesi",
  targetLength: 3000,
  width: 14,
  shoulder: 3.6,
  barrierHeight: 0.95,
  laps: 3,
  checkpoints: 24,
  // Kapalı devre — yıldız biçimli, kendini kesmeyen düzen
  controlPoints: [
    [695, 0], [733, 129], [588, 218], [436, 268], [334, 322], [224, 358], [107, 362],
    [0, 368], [-111, 374], [-226, 361], [-366, 353], [-557, 342], [-688, 255], [-611, 107],
    [-423, 0], [-357, -63], [-419, -155], [-438, -268], [-364, -351], [-261, -417],
    [-141, -476], [0, -492], [138, -464], [259, -414], [331, -319], [317, -195],
    [320, -118], [479, -84],
  ],
};

// Repodaki gerçek dosya adları (public/models/cars)
export const CAR_MODELS = [
  { id: "sedan-sports", name: "Boğaz GT", url: `${CDN}/cars/sedan-sports.glb`, rotationY: Math.PI, scale: 1 },
  { id: "race", name: "Apex R", url: `${CDN}/cars/race.glb`, rotationY: Math.PI, scale: 1 },
  { id: "race-future", name: "Fütürist", url: `${CDN}/cars/race-future.glb`, rotationY: Math.PI, scale: 1 },
  { id: "hatchback-sports", name: "Hatch Sport", url: `${CDN}/cars/hatchback-sports.glb`, rotationY: Math.PI, scale: 1 },
  { id: "sedan", name: "Sedan", url: `${CDN}/cars/sedan.glb`, rotationY: Math.PI, scale: 1 },
  { id: "van", name: "Van", url: `${CDN}/cars/van.glb`, rotationY: Math.PI, scale: 1 },
];

export const PLAYER_MODEL = "sedan-sports";

export const RIVALS = [
  { model: "race", color: 0x1b3f8f },
  { model: "race-future", color: 0x0f7a4f },
  { model: "hatchback-sports", color: 0xe0a52a },
  { model: "sedan", color: 0x5b2a86 },
  { model: "sedan-sports", color: 0x121417 },
  { model: "van", color: 0xa55a2b },
  { model: "race", color: 0x0d6f8a },
];

// Repodaki gerçek çevre dosyaları
export const ENV_MODELS = {
  buildings: [
    `${CDN}/buildings/building-type-a.glb`,
    `${CDN}/buildings/building-type-c.glb`,
    `${CDN}/buildings/building-type-e.glb`,
    `${CDN}/buildings/building-type-g.glb`,
    `${CDN}/buildings/building-type-i.glb`,
    `${CDN}/buildings/building-type-k.glb`,
  ],
  trees: [`${CDN}/buildings/tree-large.glb`, `${CDN}/buildings/tree-small.glb`],
  props: [
    `${CDN}/racing/track-tents.glb`,
    `${CDN}/racing/decoration-tents.glb`,
    `${CDN}/characters/flag.glb`,
  ],
};

export const PHYSICS = {
  step: 1 / 60,
  brakeForce: 24,
  reverseAccel: 8,
  maxReverse: 15,
  rolling: 0.6,
  aeroDrag: 0.00085,
  maxTurnRate: 1.75,
  gripDecay: 5.2,
  handbrakeGrip: 0.85,
  offTrackDrag: 2.4,
  barrierBounce: 0.5,
  nitroDrain: 26,
  nitroRegen: 4.5,
  wheelRadius: 0.34,
};

export const UPGRADE_COST = (level) => 400 + level * 350;

export const UPGRADES = [
  { key: "engine", name: "Motor", desc: "Hızlanma ve son sürat" },
  { key: "tires", name: "Lastik", desc: "Yol tutuş ve viraj hızı" },
  { key: "nitro", name: "Nitro", desc: "Depo kapasitesi ve itiş" },
];

export function carStats(upgrades = {}) {
  const engine = upgrades.engine || 0;
  const tires = upgrades.tires || 0;
  const nitro = upgrades.nitro || 0;
  return {
    accel: 13.2 * (1 + 0.075 * engine),
    maxSpeed: 71 * (1 + 0.028 * engine),
    grip: 4.7 * (1 + 0.1 * tires),
    nitroPower: 9.5 * (1 + 0.11 * nitro),
    nitroCap: 100 + 16 * nitro,
  };
}

export const CAMERA_MODES = ["Yakın Takip", "Uzak Takip", "Kaput"];

export const TIME_PRESETS = {
  night: {
    skyTop: 0x040610,
    skyBottom: 0x16223a,
    fog: 0x0a1120,
    fogDensity: 0.0016,
    ambient: 0x2a3550,
    ambientIntensity: 0.55,
    sun: 0x8fa8d8,
    sunIntensity: 0.65,
    stars: 1,
    glow: 0x2a3a5e,
  },
  sunset: {
    skyTop: 0x121a35,
    skyBottom: 0xe0763f,
    fog: 0x2a2030,
    fogDensity: 0.0019,
    ambient: 0x5b4a5a,
    ambientIntensity: 0.75,
    sun: 0xffb066,
    sunIntensity: 1.35,
    stars: 0.25,
    glow: 0x8a4a2a,
  },
  day: {
    skyTop: 0x2e6bb0,
    skyBottom: 0xbcd6ec,
    fog: 0x9fb8cc,
    fogDensity: 0.0012,
    ambient: 0x93a8bd,
    ambientIntensity: 1.15,
    sun: 0xfff2dc,
    sunIntensity: 2.1,
    stars: 0,
    glow: 0x5b7ea0,
  },
};