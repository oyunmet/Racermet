export const PAINTS = [
  { id: "gold", name: "Anadolu Altını", body: "#e8b23a", accent: "#1a1c22" },
  { id: "turkuaz", name: "Ege Turkuazı", body: "#2de1c2", accent: "#12202a" },
  { id: "bogaz", name: "Boğaz Gecesi", body: "#3b6bf6", accent: "#0d1220" },
  { id: "kor", name: "Kor Kırmızı", body: "#e8384f", accent: "#1a1013" },
  { id: "inci", name: "İnci Beyazı", body: "#eef2f7", accent: "#20242c" },
  { id: "gece", name: "Mat Gece", body: "#2a2f3a", accent: "#0e1116" },
  { id: "mor", name: "Efsane Moru", body: "#9b5cff", accent: "#160f22" },
  { id: "yesil", name: "Zeytin Yeşili", body: "#7fa650", accent: "#141a10" },
  { id: "krom", name: "Krom Gümüş", body: "#cfd8e6", accent: "#1b2029" },
  { id: "karbon", name: "Karbon Siyah", body: "#3a4150", accent: "#0d1015" },
  { id: "safir", name: "Safir Mavi", body: "#2f5bff", accent: "#0a1230" },
  { id: "alev", name: "Alev Turuncu", body: "#ff7a1a", accent: "#1a0d08" },
];

export const CARS = [
  {
    id: "tulpar",
    name: "TULPAR GT",
    tag: "Başlangıç",
    price: 0,
    defaultPaint: "gold",
    desc: "Dengeli bir Anadolu yarışçısı. Öğrenmesi kolay, affedici.",
    stats: { speed: 58, accel: 62, grip: 66, nitro: 60 },
  },
  {
    id: "kayra",
    name: "KAYRA RS",
    tag: "Çevik",
    price: 2400,
    defaultPaint: "turkuaz",
    desc: "Hafif gövde, keskin dönüşler. Virajlarda rakipsiz.",
    stats: { speed: 64, accel: 70, grip: 82, nitro: 64 },
  },
  {
    id: "bozkurt",
    name: "BOZKURT V8",
    tag: "Güç",
    price: 4200,
    defaultPaint: "bogaz",
    desc: "Kaba kuvvet. Düzlükte herkesi yutar.",
    stats: { speed: 82, accel: 74, grip: 60, nitro: 68 },
  },
  {
    id: "sultan",
    name: "SULTAN X",
    tag: "Zırhlı",
    price: 6800,
    defaultPaint: "inci",
    desc: "Ağır ama kararlı. Çarpışmalara dayanıklı şasi.",
    stats: { speed: 76, accel: 66, grip: 74, nitro: 72 },
  },
  {
    id: "efsane",
    name: "EFSANE ONE",
    tag: "Prototip",
    price: 11000,
    defaultPaint: "mor",
    desc: "Karbon monokok. Nitro deposu neredeyse dipsiz.",
    stats: { speed: 88, accel: 86, grip: 80, nitro: 92 },
  },
  {
    id: "tulparx",
    name: "TULPAR X",
    tag: "Efsane",
    price: 18000,
    defaultPaint: "kor",
    desc: "Efsanenin son hali. Her şeyi fazlasıyla yapar.",
    stats: { speed: 94, accel: 92, grip: 88, nitro: 94 },
  },
  {
    id: "anka",
    name: "ANKA HYPER",
    tag: "Hiper",
    price: 24000,
    defaultPaint: "safir",
    desc: "Aktif aero ve karbon kanatlar. Yüksek hızda yere yapışır.",
    stats: { speed: 97, accel: 95, grip: 92, nitro: 95 },
  },
  {
    id: "semruk",
    name: "SEMRUK V12",
    tag: "Süper",
    price: 32000,
    defaultPaint: "krom",
    desc: "On iki silindirli el yapımı canavar. Ara hızlanması vahşi.",
    stats: { speed: 99, accel: 97, grip: 94, nitro: 97 },
  },
  {
    id: "tulparxr",
    name: "TULPAR XR",
    tag: "Efsane+",
    price: 42000,
    defaultPaint: "alev",
    desc: "Takımın amiral gemisi. Her parkurun rekorunu elinde tutuyor.",
    stats: { speed: 100, accel: 99, grip: 97, nitro: 100 },
  },
];

export const getCar = (id) => CARS.find((c) => c.id === id) || CARS[0];

export const getPaint = (id) => PAINTS.find((p) => p.id === id) || PAINTS[0];

export const carPerformance = (car) => ({
  maxSpeed: (190 + car.stats.speed * 1.55) / 3.6, // m/s
  accel: 9 + car.stats.accel * 0.17,
  steer: 0.92 + car.stats.grip * 0.0075,
  nitroPower: 1.14 + car.stats.nitro * 0.0034,
  nitroTank: 90 + car.stats.nitro * 0.6,
});