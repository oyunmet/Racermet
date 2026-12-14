const KEY = "apex_anadolu_save_v1";

export const DEFAULT_SAVE = {
  gold: 0,
  xp: 0,
  races: 0,
  wins: 0,
  bestLap: null,
  paint: 0,
  upgrades: { engine: 0, tires: 0, nitro: 0 },
  settings: {
    mode: "classic",
    difficulty: 1,
    timeOfDay: "night",
    quality: "auto",
    rain: false,
    volume: 0.7,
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

export const MODES = [
  { id: "classic", name: "Klasik", desc: "8 araç, 3 tur" },
  { id: "timetrial", name: "Zamana Karşı", desc: "Hayalet araç" },
  { id: "drift", name: "Drift", desc: "Puan avı" },
  { id: "elimination", name: "Eleme", desc: "Sonuncu elenir" },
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
    upgrades: { ...base.upgrades, ...(patch.upgrades || {}) },
    settings: { ...base.settings, ...(patch.settings || {}) },
  };
}

export function loadSave() {
  if (typeof window === "undefined") return { ...DEFAULT_SAVE };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    return merge(DEFAULT_SAVE, JSON.parse(raw));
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

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !isFinite(seconds)) return "--:--.---";
  const total = Math.max(0, seconds);
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const ms = Math.floor((total % 1) * 1000);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}