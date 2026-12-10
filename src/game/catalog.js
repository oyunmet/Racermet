// APEX — oyun kataloğu: araçlar, yükseltmeler, bölümler, temalar.

export const CARS = [
  {
    id: "vw-golf-r",
    brand: "Volkswagen",
    name: "Golf R",
    body: "hatch",
    color: "#1d2f57",
    accent: "#8fb6ff",
    tier: "D",
    price: 0,
    topSpeed: 250,
    stats: { power: 5.2, accel: 5.4, grip: 6.2, nitro: 5.0 },
  },
  {
    id: "bmw-m4",
    brand: "BMW",
    name: "M4 Competition",
    body: "coupe",
    color: "#101216",
    accent: "#f2c25c",
    tier: "C",
    price: 14000,
    topSpeed: 290,
    stats: { power: 7.0, accel: 6.9, grip: 6.6, nitro: 6.0 },
  },
  {
    id: "audi-rs6",
    brand: "Audi",
    name: "RS6 Avant",
    body: "sedan",
    color: "#6d7178",
    accent: "#d6dbe2",
    tier: "C",
    price: 26000,
    topSpeed: 305,
    stats: { power: 7.6, accel: 7.1, grip: 7.0, nitro: 6.4 },
  },
  {
    id: "bmw-m8",
    brand: "BMW",
    name: "M8 Gran Coupé",
    body: "coupe",
    color: "#12386b",
    accent: "#7fb2ff",
    tier: "B",
    price: 44000,
    topSpeed: 320,
    stats: { power: 8.2, accel: 7.9, grip: 7.4, nitro: 7.0 },
  },
  {
    id: "merc-gt",
    brand: "Mercedes-AMG",
    name: "GT 63 S",
    body: "coupe",
    color: "#2a2c30",
    accent: "#f0f2f5",
    tier: "B",
    price: 62000,
    topSpeed: 330,
    stats: { power: 8.5, accel: 8.1, grip: 7.6, nitro: 7.2 },
  },
  {
    id: "audi-r8",
    brand: "Audi",
    name: "R8 V10 Performance",
    body: "hyper",
    color: "#dfe3e8",
    accent: "#1b1d22",
    tier: "A",
    price: 88000,
    topSpeed: 345,
    stats: { power: 8.9, accel: 8.6, grip: 8.2, nitro: 7.8 },
  },
  {
    id: "porsche-911",
    brand: "Porsche",
    name: "911 Turbo S",
    body: "coupe",
    color: "#e6dfcc",
    accent: "#3a3d42",
    tier: "A",
    price: 118000,
    topSpeed: 355,
    stats: { power: 9.1, accel: 9.0, grip: 8.6, nitro: 8.0 },
  },
  {
    id: "lambo-sto",
    brand: "Lamborghini",
    name: "Huracán STO",
    body: "hyper",
    color: "#c8f24a",
    accent: "#20240f",
    tier: "S",
    price: 165000,
    topSpeed: 370,
    stats: { power: 9.4, accel: 9.3, grip: 9.0, nitro: 8.6 },
  },
  {
    id: "bugatti-chiron",
    brand: "Bugatti",
    name: "Chiron Super Sport",
    body: "hyper",
    color: "#1b3f8f",
    accent: "#c9a24a",
    tier: "S",
    price: 280000,
    topSpeed: 420,
    stats: { power: 9.9, accel: 9.6, grip: 9.2, nitro: 9.4 },
  },
];

export const getCar = (id) => CARS.find((c) => c.id === id) || CARS[0];

export const UPGRADES = [
  { id: "engine", name: "Motor", desc: "Maksimum hız ve çekiş gücü", unit: "Güç", icon: "engine", prices: [2500, 6000, 12000, 22000, 40000] },
  { id: "turbo", name: "Turbo", desc: "Hızlanma ve kalkış", unit: "Hızlanma", icon: "turbo", prices: [2200, 5500, 11000, 20000, 36000] },
  { id: "nitro", name: "Nitro", desc: "Nitro kapasitesi ve etkisi", unit: "Nitro", icon: "nitro", prices: [2000, 5000, 10000, 18000, 32000] },
  { id: "tires", name: "Lastik", desc: "Yol tutuş ve direksiyon", unit: "Tutuş", icon: "tires", prices: [1800, 4500, 9000, 16000, 28000] },
  { id: "brakes", name: "Fren", desc: "Frenleme ve stabilite", unit: "Fren", icon: "brakes", prices: [1600, 4000, 8000, 14000, 24000] },
  { id: "armor", name: "Zırh", desc: "Kaza hasarını azaltır", unit: "Zırh", icon: "armor", prices: [2400, 5800, 11500, 21000, 38000] },
];

export const MAX_UPGRADE = 5;

export const THEMES = {
  city: {
    sky: "#b8d2e4",
    skyTop: "#3f6f9e",
    fog: "#bcd0de",
    ground: "#4b5548",
    road: "#2c2e33",
    buildings: ["#8b9098", "#71767e", "#a4a9b0", "#5f646b"],
    night: false,
    river: false,
    lamps: 0.35,
  },
  night: {
    sky: "#0b1020",
    skyTop: "#01020a",
    fog: "#0a0e1a",
    ground: "#14161c",
    road: "#1a1c22",
    buildings: ["#1a2030", "#242c3d", "#2f3a4e", "#131824"],
    night: true,
    river: false,
    lamps: 1.0,
  },
  riverside: {
    sky: "#bcd8e8",
    skyTop: "#4a7fa8",
    fog: "#c6dae8",
    ground: "#3f6b46",
    road: "#2b2d31",
    buildings: ["#cfd4d9", "#a3a9af", "#e0e4e8"],
    night: false,
    river: true,
    lamps: 0.4,
  },
  desert: {
    sky: "#e9c79c",
    skyTop: "#b9754a",
    fog: "#e2c8a8",
    ground: "#b78b58",
    road: "#3a3630",
    buildings: ["#caa374", "#b08e63", "#dcc094"],
    night: false,
    river: false,
    lamps: 0.3,
  },
};

export const CHAPTERS = [
  { id: 1, name: "İlk Gaz", theme: "city", target: 2000, traffic: 0.6, ramps: 0.5, reward: 1500, xp: 140, desc: "Şehir otobanında ilk nefes. Trafiği tanı, nitro mantığını öğren." },
  { id: 2, name: "Şehir Işıkları", theme: "night", target: 3000, traffic: 0.85, ramps: 0.7, reward: 2400, xp: 200, desc: "Gece çöktü. Neon yansımalar arasında hız sınırını unut." },
  { id: 3, name: "Nehir Geçidi", theme: "riverside", target: 4000, traffic: 1.0, ramps: 0.85, reward: 3400, xp: 260, desc: "Nehir boyunca uzanan virajlı sahil yolu." },
  { id: 4, name: "Çöl Fırtınası", theme: "desert", target: 5000, traffic: 1.1, ramps: 1.0, reward: 4600, xp: 330, desc: "Toz, kum ve uzun zıplamalar. Rampaları kaçırma." },
  { id: 5, name: "Tersane", theme: "city", target: 6000, traffic: 1.25, ramps: 1.05, reward: 6000, xp: 420, desc: "Liman trafiği sıkışıyor. Yandan çarp, nitro topla." },
  { id: 6, name: "Dağ Yolu", theme: "riverside", target: 7000, traffic: 1.35, ramps: 1.15, reward: 7800, xp: 520, desc: "Yüksek hızda denge. Tutuş yükseltmeleri şart." },
  { id: 7, name: "Gece Kapanı", theme: "night", target: 8500, traffic: 1.5, ramps: 1.2, reward: 10000, xp: 660, desc: "Görüş düşük, trafik yoğun. Zırhını kontrol et." },
  { id: 8, name: "Apex Efsanesi", theme: "desert", target: 10000, traffic: 1.6, ramps: 1.3, reward: 15000, xp: 900, desc: "Son sınav. 10 kilometre, sıfır hata." },
];

export const DEFAULT_PROFILE = {
  gold: 9000,
  gems: 25,
  level: 1,
  xp: 0,
  owned_cars: ["vw-golf-r"],
  active_car: "vw-golf-r",
  upgrades: {},
  damage: {},
  chapter_index: 0,
  best_distance: 0,
  total_races: 0,
  total_score: 0,
};

export const xpForLevel = (level) => 800 + level * 400;

export const repairCost = (damage) => Math.max(0, Math.round(damage * 55));

export const upgradeLevel = (profile, carId, upgradeId) =>
  (profile?.upgrades?.[carId]?.[upgradeId] || 0);

export const carDamage = (profile, carId) => Math.round(profile?.damage?.[carId] || 0);

export function carStatsWithUpgrades(car, profile) {
  const up = profile?.upgrades?.[car.id] || {};
  const lvl = (k) => up[k] || 0;
  return {
    power: Math.min(10, car.stats.power + lvl("engine") * 0.32 + lvl("turbo") * 0.12),
    accel: Math.min(10, car.stats.accel + lvl("turbo") * 0.34 + lvl("engine") * 0.1),
    grip: Math.min(10, car.stats.grip + lvl("tires") * 0.3 + lvl("brakes") * 0.14),
    nitro: Math.min(10, car.stats.nitro + lvl("nitro") * 0.34),
    armor: lvl("armor"),
  };
}