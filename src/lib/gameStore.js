import { useEffect, useState } from "react";
import { CUPS } from "@/game/career";
import { upgradeCost } from "@/game/upgrades";
const KEY = "tulpar.save.v1";
const CURRENT_VERSION = 2;
export const DEFAULT_PROFILE = {
 version: CURRENT_VERSION,
 coins: 1800,
 stars: {},
 ownedCars: ["tulpar"],
 selectedCar: "tulpar",
 paints: { tulpar: "gold" },
 upgrades: {},
 accessories: {},
 best: {},
 settings: {
 steering: "touch", // touch | tilt
 quality: "medium", // low | medium | high
 autoAccel: false,
 },
 races: 0,
 controlsV2: true,
};
const MIGRATIONS = {
 2: (p) => ({ ...p, upgrades: p.upgrades || {}, accessories: p.accessories || {} }),
};
function migrate(parsed) {
 let p = parsed;
 const from = p.version || 1;
 for (let v = from + 1; v <= CURRENT_VERSION; v++) {
 if (MIGRATIONS[v]) p = MIGRATIONS[v](p);
 }
 p.version = CURRENT_VERSION;
 return p;
}
function read() {
if (typeof window === "undefined") return DEFAULT_PROFILE;
 try {
 const raw = window.localStorage.getItem(KEY);
 if (!raw) return DEFAULT_PROFILE;
 const parsed = migrate(JSON.parse(raw));
 const settings = { ...DEFAULT_PROFILE.settings, ...(parsed.settings || {}) };
 if (!parsed.controlsV2) settings.autoAccel = false;
 return {
 ...DEFAULT_PROFILE,
 ...parsed,
 settings,
 controlsV2: true,
 stars: parsed.stars || {},
 paints: parsed.paints || {},
 upgrades: parsed.upgrades || {},
 accessories: parsed.accessories || {},
 };
 } catch {
 // bozuk kaydı yedekle, oyuncu kilitlenmesin
 try {
 const bad = window.localStorage.getItem(KEY);
 if (bad) window.localStorage.setItem(KEY + ".corrupt", bad);
 } catch {
 /* ignore */
 }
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
  /* storage dolu/engelli */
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
export const cupUnlocked = (profile, cup) =>
 totalStars(profile) >= (cup.requiredStars || 0);
export function addCoins(amount) {
 setProfile((p) => ({ ...p, coins: Math.max(0, p.coins + amount) }));
}
export function spendGold(amount) {
 let ok = false;
 setProfile((p) => {
 if (p.coins < amount) return p;
 ok = true;
 return { ...p, coins: p.coins - amount };
 });
 return ok;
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
export function selectCar(carId) {
 setProfile((p) => (p.ownedCars.includes(carId) ? { ...p, selectedCar: carId } : p));
}
export function setPaint(carId, paintId) {
 setProfile((p) => ({ ...p, paints: { ...p.paints, [carId]: paintId } }));
}
export function buyUpgrade(carId, key) {
 let ok = false;
 setProfile((p) => {
 const cur = p.upgrades?.[carId]?.[key] || 0;
 if (cur >= 5) return p;
 const cost = upgradeCost(cur);
 if (p.coins < cost) return p;
 ok = true;
 return {
 ...p,
 coins: p.coins - cost,
 upgrades: {
 ...p.upgrades,
 [carId]: { ...(p.upgrades?.[carId] || {}), [key]: cur + 1 },
 },
 };
 });
return ok;
}
export const repairCost = (damageRatio) => Math.max(60, Math.round(damageRatio * 300));
export function recordResult({ eventId, trackId, position, time, stars, coins } = {}) {
 setProfile((p) => {
 const next = { ...p, races: (p.races || 0) + 1 };
 next.coins = Math.max(0, (p.coins || 0) + (coins || 0));
 if (eventId && stars != null) {
 const prev = p.stars?.[eventId] || 0;
 next.stars = { ...p.stars, [eventId]: Math.max(prev, stars) };
 }
 if (trackId && time != null && isFinite(time)) {
 const prevBest = p.best?.[trackId];
 if (prevBest == null || time < prevBest) next.best = { ...p.best, [trackId]: time
};
 }
 return next;
 });
}
export function updateSettings(patch) {
 setProfile((p) => ({ ...p, settings: { ...p.settings, ...patch } }));
}
export function resetProgress() {
 setProfile(() => ({ ...DEFAULT_PROFILE }));
}