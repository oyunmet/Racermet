import { useEffect, useState } from "react";
import { CUPS } from "@/game/career";

const KEY = "tulpar.save.v1";

export const DEFAULT_PROFILE = {
  coins: 1800,
  stars: {},
  ownedCars: ["tulpar"],
  selectedCar: "tulpar",
  paints: { tulpar: "gold" },
  best: {},
  settings: {
    steering: "touch", // touch | tilt
    quality: "medium", // low | medium | high
    autoAccel: false,
  },
  races: 0,
};

function read() {
  if (typeof window === "undefined") return DEFAULT_PROFILE;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw);
    const settings = { ...DEFAULT_PROFILE.settings, ...(parsed.settings || {}) };
    if (!parsed.controlsV2) settings.autoAccel = false;
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      settings,
      controlsV2: true,
      stars: parsed.stars || {},
      paints: parsed.paints || {},
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

let state = read();
const listeners = new Set();

export function getProfile() {
  return state;
}

export function setProfile(updater) {
  state = typeof updater === "function" ? updater(state) : { ...state, ...updater };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full / blocked */
    }
  }
  listeners.forEach((fn) => fn());
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useProfile() {
  const [profile, setLocal] = useState(state);
  useEffect(() => {
    setLocal(state);
    return subscribe(() => setLocal(state));
  }, []);
  return profile;
}

export const totalStars = (profile) =>
  Object.values(profile.stars || {}).reduce((a, b) => a + (b || 0), 0);

export const cupStars = (profile, cup) =>
  cup.events.reduce((a, e) => a + (profile.stars?.[e.id] || 0), 0);

export const cupUnlocked = (profile, cup) => totalStars(profile) >= (cup.requiredStars || 0);

export function addCoins(amount) {
  setProfile((p) => ({ ...p, coins: Math.max(0, p.coins + amount) }));
}

export function buyCar(car) {
  let ok = false;
  setProfile((p) => {
    if (p.ownedCars.includes(car.id) || p.coins < car.price) return p;
    ok = true;
    return {
      ...p,
      coins: p.coins - car.price,
      ownedCars: [...p.ownedCars, car.id],
      selectedCar: car.id,
      paints: { ...p.paints, [car.id]: p.paints[car.id] || car.defaultPaint },
    };
  });
  return ok;
}

export function selectCar(id) {
  setProfile((p) => ({ ...p, selectedCar: id }));
}

export function setPaint(carId, paintId) {
  setProfile((p) => ({ ...p, paints: { ...p.paints, [carId]: paintId } }));
}

export function updateSettings(patch) {
  setProfile((p) => ({ ...p, settings: { ...p.settings, ...patch } }));
}

export function recordResult({ mode, trackId, eventId, position, time, stars, coins }) {
  setProfile((p) => {
    const next = { ...p, coins: p.coins + coins, races: (p.races || 0) + 1 };
    if (eventId) {
      next.stars = { ...p.stars, [eventId]: Math.max(p.stars?.[eventId] || 0, stars) };
    }
    const bestKey = eventId || trackId;
    const prev = p.best?.[bestKey];
    if (!prev || time < prev) next.best = { ...p.best, [bestKey]: time };
    return next;
  });
}

export function resetProgress() {
  setProfile({ ...DEFAULT_PROFILE });
}

export function allEvents() {
  return CUPS.flatMap((c) => c.events.map((e) => ({ ...e, cupId: c.id })));
}