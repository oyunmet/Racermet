const CDN = "https://cdn.jsdelivr.net/gh/oyunmet/Racermet@main/public/models";

export const TRACK = {
  name: "İstanbul – Boğaz Pisti",
  targetLength: 3000,
  width: 16,
  shoulder: 4.2,
  barrierHeight: 1.05,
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
const REALISTIC_CARS = {
  blue: "https://cdn.mint.gg/owned-artifacts/ae7f89e79ee0f1ac526fe373eaf9c452a6e4840aebdeeca741fa8aac7dd50947",
  gray: "https://cdn.mint.gg/owned-artifacts/8613efbd52c92ba1b9c577dc3845483bdc53861edad274584ec178b602b27cef",
  supercar: "https://cdn.mint.gg/owned-artifacts/aaf9f259c48b347ee9a6cd24e5f0cbcd5926c8b4fe7af542b1937079cbb38166",
};
export const CAR_MODELS = [
  { id: "sedan-sports", name: "Boğaz GT", url: REALISTIC_CARS.blue, fallbackUrl: `${CDN}/cars/sedan-sports.glb`, rotationY: Math.PI, scale: 1, preserveMaterials: true },
  { id: "race", name: "Apex R", url: REALISTIC_CARS.supercar, fallbackUrl: `${CDN}/cars/race.glb`, rotationY: Math.PI, scale: 1, preserveMaterials: true },
  { id: "race-future", name: "Fütürist", url: REALISTIC_CARS.gray, fallbackUrl: `${CDN}/cars/race-future.glb`, rotationY: Math.PI, scale: 1, preserveMaterials: true },
  { id: "hatchback-sports", name: "Hatch Sport", url: REALISTIC_CARS.blue, fallbackUrl: `${CDN}/cars/hatchback-sports.glb`, rotationY: Math.PI, scale: 1, preserveMaterials: true },
  { id: "sedan", name: "Sedan LX", url: REALISTIC_CARS.gray, fallbackUrl: `${CDN}/cars/sedan.glb`, rotationY: Math.PI, scale: 1, preserveMaterials: true },
  { id: "van", name: "Van Custom", url: REALISTIC_CARS.supercar, fallbackUrl: `${CDN}/cars/van.glb`, rotationY: Math.PI, scale: 1, preserveMaterials: true },
];

export const PLAYER_MODEL = "sedan-sports";

// Mağazadaki araçlar (para ile alınır)
export const CARS = [
  { id: "sedan-sports", name: "Boğaz GT", model: "sedan-sports", price: 0, tier: "Başlangıç", desc: "Dengeli sokak coupe'si", power: 1.0, grip: 1.0 },
  { id: "hatchback-sports", name: "Hatch Sport", model: "hatchback-sports", price: 24000, tier: "Sokak", desc: "Hafif ve çevik, virajlarda iyi", power: 0.95, grip: 1.14 },
  { id: "sedan", name: "Sedan LX", model: "sedan", price: 38000, tier: "Sokak", desc: "Yüksek tork, sağlam gövde", power: 1.04, grip: 0.99 },
  { id: "van", name: "Van Custom", model: "van", price: 56000, tier: "Özel", desc: "Ağır ama temaslara dayanıklı", power: 0.92, grip: 0.9 },
  { id: "race", name: "Apex R", model: "race", price: 92000, tier: "Yarış", desc: "Pist için üretilmiş yarış aracı", power: 1.17, grip: 1.13 },
  { id: "race-future", name: "Fütürist", model: "race-future", price: 165000, tier: "Hiper", desc: "Elektrikli hiper otomobil", power: 1.3, grip: 1.08 },
];

export const ACCESSORIES = [
  { id: "spoiler", name: "Karbon Spoiler", desc: "Arka bastırma gücü +%3 yol tutuş", price: 14000, currency: "money" },
  { id: "rims", name: "Dövme Jant Seti", desc: "Hafif jantlar, daha iyi tepki", price: 9000, currency: "money" },
  { id: "tint", name: "Cam Filmi", desc: "Siyah camlar, keskin görünüm", price: 4500, currency: "money" },
  { id: "neon", name: "Neon Alt Aydınlatma", desc: "Gece alt aydınlatma", price: 12, currency: "diamonds" },
];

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
    "https://cdn.mint.gg/owned-artifacts/771b8a98f2ed39ea5e6c3785952c02346407e775492f6d176d46326307cd42a3",
    "https://cdn.mint.gg/owned-artifacts/3a7744c658fd2970101d362ab1579f3fb023b131e9f00c0312f52d43fc2a842d",
    "https://cdn.mint.gg/owned-artifacts/dc9eb91b5df48312d60a1dbd2fb1105a8838f958b7a2be7b038fd2d1ed240b6e",
  ],
  fallbackBuildings: [
    `${CDN}/buildings/building-type-a.glb`,
    `${CDN}/buildings/building-type-c.glb`,
    `${CDN}/buildings/building-type-e.glb`,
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

export const UPGRADE_COST = (level) => 3200 + level * 4200;
export const MAX_UPGRADE_LEVEL = 5;

export const UPGRADES = [
  { key: "engine", name: "Motor", desc: "Hızlanma ve son sürat" },
  { key: "turbo", name: "Turbo", desc: "Ani hızlanma, kalkış" },
  { key: "tires", name: "Lastik", desc: "Yol tutuş ve viraj hızı" },
  { key: "body", name: "Gövde", desc: "Aerodinami, son sürat" },
  { key: "nitro", name: "Nitro", desc: "Depo kapasitesi ve itiş" },
];

export function carStats(upgrades = {}, carId = "sedan-sports") {
  const engine = upgrades.engine || 0;
  const turbo = upgrades.turbo || 0;
  const tires = upgrades.tires || 0;
  const body = upgrades.body || 0;
  const nitro = upgrades.nitro || 0;
  const car = CARS.find((c) => c.id === carId) || CARS[0];
  return {
    accel: 13.2 * (1 + 0.075 * engine + 0.05 * turbo) * car.power,
    maxSpeed: 71 * (1 + 0.028 * engine + 0.022 * body) * car.power,
    grip: 4.7 * (1 + 0.1 * tires) * car.grip,
    nitroPower: 9.5 * (1 + 0.11 * nitro),
    nitroCap: 100 + 16 * nitro,
  };
}

export const CAMERA_MODES = ["Yakın Takip", "Uzak Takip", "Kaput"];

// Oyun modları — her modda farklı engel düzeni
export const MODES = [
  {
    id: "classic",
    name: "Klasik",
    desc: "8 araç, 3 tur",
    detail: "Koni ve lastik bariyerleri arasında tam saha yarışı.",
    laps: 3,
    rivals: 7,
    obstacles: "cones",
    timeOfDay: "day",
  },
  {
    id: "drift",
    name: "Drift",
    desc: "Puan avı, 2 tur",
    detail: "Neon kapılardan geçerek kombo puanı topla.",
    laps: 2,
    rivals: 0,
    obstacles: "gates",
    timeOfDay: "sunset",
  },
  {
    id: "timetrial",
    name: "Zamana Karşı",
    desc: "Hayalet tur",
    detail: "Kontrol kemerlerinden geç, kendi hayaletini geç.",
    laps: 2,
    rivals: 0,
    obstacles: "checkpoints",
    timeOfDay: "day",
  },
  {
    id: "elimination",
    name: "Eleme",
    desc: "Sonuncu elenir",
    detail: "Yuvarlanan variller ve hareketli bariyerler.",
    laps: 4,
    rivals: 7,
    obstacles: "moving",
    timeOfDay: "sunset",
  },
];

export const OBSTACLE_KINDS = {
  cones: { label: "Koni & lastik", score: false },
  gates: { label: "Neon kapılar", score: true },
  checkpoints: { label: "Kontrol kemerleri", score: true },
  moving: { label: "Hareketli bariyer", score: false },
};

export const REWARD = {
  base: 900,
  perPosition: 420,
  driftDivisor: 26,
  diamondsWin: 2,
  diamondsPodium: 1,
  diamondsDrift: 1,
  driftDiamondScore: 4000,
};

export const TIME_PRESETS = {
  night: {
    skyTop: 0x050914,
    skyBottom: 0x1d2c48,
    fog: 0x0d1626,
    fogDensity: 0.0015,
    ambient: 0x3a4a6a,
    ambientIntensity: 0.7,
    sun: 0x9db6e6,
    sunIntensity: 0.8,
    stars: 1,
    glow: 0x2a3a5e,
    clouds: 0.25,
    sunDisc: 0,
  },
  sunset: {
    skyTop: 0x1a3a72,
    skyBottom: 0xffb072,
    fog: 0x5a4a4a,
    fogDensity: 0.0013,
    ambient: 0x8a7a80,
    ambientIntensity: 1.0,
    sun: 0xffb066,
    sunIntensity: 2.0,
    stars: 0.1,
    glow: 0xc27a3a,
    clouds: 0.9,
    sunDisc: 0.8,
  },
  day: {
    skyTop: 0x2a72c8,
    skyBottom: 0xd6ebfb,
    fog: 0xc4dcf0,
    fogDensity: 0.00085,
    ambient: 0xc4d6e6,
    ambientIntensity: 1.5,
    sun: 0xfff8e8,
    sunIntensity: 2.9,
    stars: 0,
    glow: 0x8fb6d8,
    clouds: 1,
    sunDisc: 1,
  },
};