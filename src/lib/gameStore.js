import { useCallback, useEffect, useState } from "react";
import { getSeasonEvent, playerStanding, seasonFinished, xpForRace } from "@/game/season";
import { addMetrics, dailyObjectives, normalizeDaily } from "@/game/objectives";

export const SAVE_KEY = "tulpar.save.v1";
export const SAVE_VERSION = 4;

export const UPGRADE_KEYS = ["engine", "nitro", "tires", "brakes"];
export const UPGRADE_LABELS = {
  engine: "Motor",
  nitro: "Nitro",
  tires: "Lastik",
  brakes: "Fren",
};
export const MAX_UPGRADE = 5;

export function upgradeCost(level) {
  return Math.round(600 * Math.pow(1.7, level));
}

function blankUpgrades() {
  return { engine: 0, nitro: 0, tires: 0, brakes: 0 };
}

export function defaultSave() {
  return {
    version: SAVE_VERSION,
    gold: 1500,
    cars: ["tulpar"],
    activeCar: "tulpar",
    paints: { tulpar: "turkuaz" },
    finish: { tulpar: "metalik" },
    upgrades: { tulpar: blankUpgrades() },
    best: {},
    career: { done: [], stars: {} },
    xp: 0,
    driverName: "SEN",
    season: { results: {}, champion: false },
    daily: { key: "", progress: {}, claimed: [] },
    settings: {
      quality: "medium",
      music: 0.3,
      sfx: 0.7,
      sound: true,
      shake: true,
      sensitivity: 1,
      steerMode: "touch",
      devHud: false,
    },
    stats: { races: 0, wins: 0, drift: 0, takedowns: 0 },
  };
}

export function migrate(raw) {
  const base = defaultSave();
  if (!raw || typeof raw !== "object") return base;

  const save = { ...base, ...raw };
  save.version = SAVE_VERSION;
  save.settings = { ...base.settings, ...(raw.settings || {}) };
  save.career = {
    done: Array.isArray(raw?.career?.done) ? raw.career.done : [],
    stars: { ...(raw?.career?.stars || {}) },
  };
  save.stats = { ...base.stats, ...(raw.stats || {}) };
  save.best = { ...(raw.best || {}) };
  save.season = {
    results: { ...(raw?.season?.results || {}) },
    champion: Boolean(raw?.season?.champion),
  };
  save.daily = normalizeDaily(raw?.daily);
  save.xp = Math.max(0, Math.round(Number(raw.xp) || 0));
  save.driverName = raw.driverName || base.driverName;
  save.paints = { ...(raw.paints || {}) };
  save.finish = { ...(raw.finish || {}) };
  save.upgrades = { ...(raw.upgrades || {}) };

  if (!Array.isArray(save.cars) || save.cars.length === 0) save.cars = ["tulpar"];
  if (!save.cars.includes(save.activeCar)) save.activeCar = save.cars[0];

  for (const id of save.cars) {
    save.upgrades[id] = { ...blankUpgrades(), ...(save.upgrades[id] || {}) };
    if (!save.paints[id]) save.paints[id] = "turkuaz";
    if (!save.finish[id]) save.finish[id] = "metalik";
  }

  save.gold = Math.max(0, Math.round(Number(save.gold) || 0));
  return save;
}

export function loadSave() {
  if (typeof window === "undefined") return defaultSave();
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    return migrate(raw ? JSON.parse(raw) : null);
  } catch {
    return defaultSave();
  }
}

export function persist(save) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    /* kota dolu olabilir */
  }
}

export function clearSave() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SAVE_KEY);
}

export function useSave() {
  const [save, setSave] = useState(null);

  useEffect(() => {
    setSave(loadSave());
  }, []);

  const update = useCallback((mutator) => {
    setSave((prev) => {
      const base = prev ? { ...prev } : loadSave();
      const next = mutator(base) || base;
      persist(next);
      return next;
    });
  }, []);

  return [save, update];
}

// --- Yardımcı işlemler ---

export function carUpgrades(save, carId) {
  return { ...blankUpgrades(), ...((save?.upgrades || {})[carId] || {}) };
}

export function carPaintId(save, carId) {
  return (save?.paints || {})[carId] || "turkuaz";
}

export function buyCar(save, car) {
  if (save.cars.includes(car.id)) return save;
  if (save.gold < car.price) return save;
  return {
    ...save,
    gold: save.gold - car.price,
    cars: [...save.cars, car.id],
    activeCar: car.id,
    paints: { ...save.paints, [car.id]: "turkuaz" },
    finish: { ...save.finish, [car.id]: "metalik" },
    upgrades: { ...save.upgrades, [car.id]: blankUpgrades() },
  };
}

export function setPaint(save, carId, paintId) {
  return { ...save, paints: { ...save.paints, [carId]: paintId } };
}

export function buyUpgrade(save, carId, key) {
  const current = carUpgrades(save, carId);
  const level = current[key] || 0;
  if (level >= MAX_UPGRADE) return save;
  const cost = upgradeCost(level);
  if (save.gold < cost) return save;
  return {
    ...save,
    gold: save.gold - cost,
    upgrades: {
      ...save.upgrades,
      [carId]: { ...current, [key]: level + 1 },
    },
  };
}

export function recordRace(save, result) {
  const {
    trackId,
    position,
    total,
    timeMs,
    bestLapMs,
    gold = 0,
    stars = 0,
    takedowns = 0,
    drift = 0,
    eventId = null,
    clean = false,
    laps = 0,
  } = result;

  const best = { ...save.best };
  const previousBest = best[trackId];
  const improved = Boolean(bestLapMs && (!previousBest || bestLapMs < previousBest));
  if (improved) best[trackId] = bestLapMs;

  const done = new Set(save.career.done);
  const starMap = { ...save.career.stars };
  if (eventId && position <= 3) done.add(eventId);
  if (eventId) starMap[eventId] = Math.max(starMap[eventId] || 0, stars);

  const isSeasonEvent = Boolean(eventId && getSeasonEvent(eventId));
  const seasonResults = { ...(save.season?.results || {}) };
  if (isSeasonEvent) {
    const prev = seasonResults[eventId];
    seasonResults[eventId] = prev ? Math.min(prev, position) : position;
  }

  const daily = addMetrics(save.daily, {
    races: 1,
    wins: position === 1 ? 1 : 0,
    podiums: position <= 3 ? 1 : 0,
    drift: Math.round(drift || 0),
    takedowns: takedowns || 0,
    clean: clean ? 1 : 0,
    records: improved ? 1 : 0,
    seasonRaces: isSeasonEvent ? 1 : 0,
    laps: Math.round(laps || 0),
  });

  const next = {
    ...save,
    gold: save.gold + Math.max(0, Math.round(gold)),
    best,
    career: { done: Array.from(done), stars: starMap },
    season: { ...(save.season || {}), results: seasonResults },
    daily,
    xp: (save.xp || 0) + xpForRace({ position, drift, takedowns }),
    stats: {
      races: save.stats.races + 1,
      wins: save.stats.wins + (position === 1 ? 1 : 0),
      drift: save.stats.drift + Math.round(drift || 0),
      takedowns: save.stats.takedowns + (takedowns || 0),
    },
    meta: { lastPosition: position, lastTotal: total, lastTime: timeMs },
  };

  // Sezon tamamlandıysa ve oyuncu lider ise şampiyonluk ödülü bir kez verilir.
  if (!next.season.champion && seasonFinished(next) && playerStanding(next).index === 0) {
    next.season = { ...next.season, champion: true };
    next.gold += 8000;
  }

  return next;
}

// Günlük görev ödülünü alır; tamamlanmamış veya alınmışsa kayıt değişmez.
export function claimObjective(save, objectiveId) {
  const daily = normalizeDaily(save.daily);
  const objective = dailyObjectives(daily).find((o) => o.id === objectiveId);
  if (!objective || !objective.done || objective.claimed) return save;
  return {
    ...save,
    gold: save.gold + objective.reward,
    daily: { ...daily, claimed: [...daily.claimed, objective.id] },
  };
}