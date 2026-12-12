// APEX ANADOLU — oyun kataloğu: araçlar, boyalar, pistler ve tema tanımları.

export const PAINTS = [
  { id: "turkuaz", name: "Turkuaz", hex: "#1fd3b5", metal: true },
  { id: "kirmizi", name: "Alev Kırmızı", hex: "#c22a1f", metal: true },
  { id: "gece", name: "Gece Mavisi", hex: "#1c2c4c", metal: true },
  { id: "beyaz", name: "İnci Beyaz", hex: "#e9eaee", metal: true },
  { id: "altin", name: "Anadolu Altını", hex: "#c9a227", metal: true },
  { id: "zumrut", name: "Zümrüt", hex: "#1f6042", metal: true },
  { id: "mat-siyah", name: "Mat Siyah", hex: "#15161a", metal: false },
  { id: "mat-gri", name: "Mat Gri", hex: "#5c6169", metal: false },
];

export const CARS = [
  {
    id: "tulpar",
    name: "TULPAR",
    type: "sedan",
    klass: "Spor Sedan",
    price: 0,
    topSpeed: 236,
    stats: { speed: 62, accel: 58, grip: 62, brake: 58 },
    blurb: "Anadolu'nun dengeli atı. Şehirde de pistte de seni yormaz.",
  },
  {
    id: "kayra",
    name: "KAYRA",
    type: "hatch",
    klass: "Sıcak Hatchback",
    price: 4200,
    topSpeed: 224,
    stats: { speed: 54, accel: 66, grip: 68, brake: 62 },
    blurb: "Hafif, çevik, virajlarda keskin. Kapadokya'nın dar yolları için.",
  },
  {
    id: "bozkurt",
    name: "BOZKURT",
    type: "muscle",
    klass: "Kas Otomobili",
    price: 8800,
    topSpeed: 252,
    stats: { speed: 74, accel: 78, grip: 50, brake: 52 },
    blurb: "Uzun kaput, kısa sabır. Düzlükte affetmez, virajda ister.",
  },
  {
    id: "sultan",
    name: "SULTAN",
    type: "gt",
    klass: "Lüks GT",
    price: 15400,
    topSpeed: 268,
    stats: { speed: 78, accel: 70, grip: 74, brake: 74 },
    blurb: "Uzun yol için doğdu. Sessiz, ağır ve bir o kadar hızlı.",
  },
  {
    id: "efsane",
    name: "EFSANE",
    type: "classic",
    klass: "70'ler Kupesi",
    price: 22600,
    topSpeed: 244,
    stats: { speed: 66, accel: 62, grip: 56, brake: 48 },
    blurb: "Krom tampon, karbüratör kokusu. Ege kıyısında en güzel giden.",
  },
  {
    id: "tulparx",
    name: "TULPAR X",
    type: "hyper",
    klass: "Süper Otomobil",
    price: 38000,
    topSpeed: 312,
    stats: { speed: 96, accel: 92, grip: 88, brake: 86 },
    blurb: "Yerin üç santim üstünde bir ok. Sadece ustalar için.",
  },
];

export const CAR_MAP = CARS.reduce((acc, c) => {
  acc[c.id] = c;
  return acc;
}, {});

export function getCar(id) {
  return CAR_MAP[id] || CARS[0];
}

export function getPaint(id) {
  return PAINTS.find((p) => p.id === id) || PAINTS[0];
}

// Tema: gökyüzü, sis, zemin, güneş ve çevre nesnesi.
export const THEMES = {
  istanbul: {
    label: "İstanbul / Boğaz",
    skyTop: "#0b1f30",
    skyHorizon: "#f0a86f",
    fog: "#26343c",
    ground: "#1c2a22",
    sun: "#ffd9ae",
    props: "city",
    accent: "#3fb9c4",
  },
  kapadokya: {
    label: "Kapadokya",
    skyTop: "#12293f",
    skyHorizon: "#f2b489",
    fog: "#3c2c24",
    ground: "#6b4a34",
    sun: "#ffcda2",
    props: "fairy",
    accent: "#e2a061",
  },
  karadeniz: {
    label: "Karadeniz",
    skyTop: "#0b2130",
    skyHorizon: "#a4bcb0",
    fog: "#243530",
    ground: "#22402c",
    sun: "#e2ece7",
    props: "forest",
    accent: "#4f9c74",
  },
  ege: {
    label: "Ege / Akdeniz",
    skyTop: "#0a2946",
    skyHorizon: "#ffd9a8",
    fog: "#2c3b44",
    ground: "#3a4a2c",
    sun: "#ffe4b5",
    props: "olive",
    accent: "#4ea9c9",
  },
  erzurum: {
    label: "Doğu Anadolu",
    skyTop: "#0b1c2e",
    skyHorizon: "#c9d8e4",
    fog: "#4a5b6b",
    ground: "#c9d3dc",
    sun: "#eaf2ff",
    props: "snow",
    accent: "#9dbdd6",
  },
};

export const TRACKS = [
  {
    id: "bogaz",
    name: "Boğaz Hattı",
    city: "İstanbul",
    theme: "istanbul",
    laps: 3,
    difficulty: 1,
    base: 225,
    harmonics: [0.16, 0.1, 0.05],
    stretch: [1.35, 1.0],
    halfWidth: 9,
    lengthM: 1807,
    seed: 1337,
    ramps: [{ s: 0.28, width: 11, length: 16, height: 1.7 }],
    blurb: "Sahil yolu boyunca uzun düzlükler ve yumuşak virajlar.",
  },
  {
    id: "kapadokya",
    name: "Kapadokya Vadisi",
    city: "Nevşehir",
    theme: "kapadokya",
    laps: 3,
    difficulty: 2,
    base: 158,
    harmonics: [0.3, 0.22, 0.12],
    stretch: [1.1, 1.15],
    halfWidth: 8,
    lengthM: 1343,
    seed: 4242,
    ramps: [
      { s: 0.2, width: 10, length: 15, height: 1.6 },
      { s: 0.68, width: 10, length: 15, height: 1.5 },
    ],
    blurb: "Dar, teknik ve zıplamalı. Fren noktalarını ezberlemen gerek.",
  },
  {
    id: "karadeniz",
    name: "Karadeniz Yaylası",
    city: "Rize",
    theme: "karadeniz",
    laps: 3,
    difficulty: 2,
    base: 185,
    harmonics: [0.24, 0.08, 0.18],
    stretch: [1.0, 1.25],
    halfWidth: 8.5,
    lengthM: 1538,
    seed: 909,
    ramps: [{ s: 0.45, width: 10, length: 17, height: 1.8 }],
    blurb: "Sisli yamaçlar, ıslak asfalt, çay bahçeleri arasında bir hat.",
  },
  {
    id: "ege",
    name: "Ege Kıyısı",
    city: "İzmir",
    theme: "ege",
    laps: 2,
    difficulty: 1,
    base: 205,
    harmonics: [0.12, 0.2, 0.04],
    stretch: [1.4, 0.9],
    halfWidth: 9,
    lengthM: 1672,
    seed: 777,
    ramps: [{ s: 0.58, width: 12, length: 18, height: 1.6 }],
    blurb: "Zeytin ağaçları ve beyaz evler arasında hızlı bir tur.",
  },
  {
    id: "erzurum",
    name: "Erzurum Buzulu",
    city: "Erzurum",
    theme: "erzurum",
    laps: 3,
    difficulty: 3,
    base: 192,
    harmonics: [0.2, 0.05, 0.22],
    stretch: [1.15, 1.15],
    halfWidth: 8,
    lengthM: 1685,
    seed: 2600,
    ramps: [
      { s: 0.15, width: 10, length: 16, height: 1.9 },
      { s: 0.74, width: 10, length: 16, height: 1.7 },
    ],
    blurb: "Kar, soğuk ve acımasız virajlar. Zirvenin son sınavı.",
  },
];

export const TRACK_MAP = TRACKS.reduce((acc, t) => {
  acc[t.id] = t;
  return acc;
}, {});

export function getTrack(id) {
  return TRACK_MAP[id] || TRACKS[0];
}

export function getTheme(key) {
  return THEMES[key] || THEMES.istanbul;
}

export const RIVAL_PAINTS = ["#c22a1f", "#1c2c4c", "#e9eaee", "#c9a227", "#1f6042"];

export function formatTime(ms) {
  if (ms === null || ms === undefined || !isFinite(ms)) return "--:--.---";
  const total = Math.max(0, ms);
  const m = Math.floor(total / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const cs = Math.floor(total % 1000);
  return `${m}:${String(s).padStart(2, "0")}.${String(cs).padStart(3, "0")}`;
}

export function formatGold(n) {
  return new Intl.NumberFormat("tr-TR").format(Math.round(n || 0));
}