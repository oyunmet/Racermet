const KEY = "apex_anadolu_save_v2";
const LEGACY_KEY = "apex_anadolu_save_v1";

import { MODES } from "@/game/config";

export { MODES };

export const DEFAULT_SAVE = {
  money: 14000,
  diamonds: 25,
  xp: 0,
  races: 0,
  wins: 0,
  bestLap: null,
  carId: "sedan-sports",
  ownedCars: ["sedan-sports"],
  paint: 0,
  accessories: { spoiler: false, rims: false, tint: false, neon: false },
  upgrades: { engine: 0, turbo: 0, tires: 0, body: 0, nitro: 0 },
  settings: {
    mode: "classic",
    difficulty: 1,
    timeOfDay: "day",
    quality: "auto",
    rain: false,
    volume: 0.7,
    musicVolume: 0.42,
    sfxVolume: 0.8,
    muted: false,
  },
};

export const PAINTS = [
  { name: "Alev Kırmızı", hex: 0xd0141c },
  { name: "Boğaz Lacivert", hex: 0x1b3f8f },
  { name: "Gece Siyahı", hex: 0x121417 },
  { name: "Ay Beyazı", hex: 0xe8e9ec },
  { name: "Altın Sarısı", hex: 0xe0a52a },
  { name: "Zümrüt Yeşili", hex: 0x0f7a4f },
  { name: "Mor Sis", hex: 0x5b2a86 },
  { name: "Bakır", hex: 0xa55a2b },
];

export const DIFFICULTIES = [
  { id: 0, name: "Çaylak", factor: 0.9 },
  { id: 1, name: "Usta", factor: 1 },
  { id: 2, name: "Efsane", factor: 1.09 },
];

function merge(base, patch) {
  return {
    ...base,
    ...patch,
    ownedCars: patch.ownedCars || base.ownedCars,
    upgrades: { ...base.upgrades, ...(patch.upgrades || {}) },
    accessories: { ...base.accessories, ...(patch.accessories || {}) },
    settings: { ...base.settings, ...(patch.settings || {}) },
  };
}

function migrate(raw) {
  if (!raw) return null;
  const next = { ...raw };
  if (next.money === undefined) next.money = next.gold ?? DEFAULT_SAVE.money;
  if (!next.ownedCars) next.ownedCars = ["sedan-sports"];
  if (!next.carId) next.carId = "sedan-sports";
  if (!next.upgrades) next.upgrades = {};
  if (!next.accessories) next.accessories = {};
  if (next.settings && next.settings.timeOfDay === "night") next.settings.timeOfDay = "day";
  return next;
}

export function loadSave() {
  if (typeof window === "undefined") return { ...DEFAULT_SAVE };
  try {
    const raw = window.localStorage.getItem(KEY) || window.localStorage.getItem(LEGACY_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    return merge(DEFAULT_SAVE, migrate(JSON.parse(raw)) || {});
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function writeSave(patch) {
  const next = merge(loadSave(), patch || {});
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked */
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("apex-save", { detail: next }));
  }
  return next;
}

export function levelFromXp(xp) {
  return Math.floor((xp || 0) / 1200) + 1;
}

export function xpProgress(xp) {
  return Math.min(1, ((xp || 0) % 1200) / 1200);
}

export function formatGold(value) {
  return new Intl.NumberFormat("tr-TR").format(Math.round(value || 0));
}

export const formatMoney = formatGold;

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !isFinite(seconds)) return "--:--.---";
  const total = Math.max(0, seconds);
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const ms = Math.floor((total % 1) * 1000);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}

export function modeConfig(id) {
  return MODES.find((m) => m.id === id) || MODES[0];
}