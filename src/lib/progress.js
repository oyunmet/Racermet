import { base44 } from "@/api/base44Client";
import { DEFAULT_PROFILE } from "@/game/catalog";

const KEY = "apex_profile_v1";

export function loadLocal() {
  if (typeof window === "undefined") return { ...DEFAULT_PROFILE };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      upgrades: parsed.upgrades || {},
      damage: parsed.damage || {},
      owned_cars: Array.isArray(parsed.owned_cars) && parsed.owned_cars.length ? parsed.owned_cars : ["vw-golf-r"],
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveLocal(profile) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    /* yok say */
  }
}

export async function loadCloud() {
  try {
    const page = await base44.entities.PlayerProfile.list({ sort: "-created_date", limit: 1 });
    const items = Array.isArray(page) ? page : page?.items || [];
    return items[0] || null;
  } catch {
    return null;
  }
}

export function mergeCloud(local, record) {
  if (!record) return local;
  return {
    ...local,
    ...record,
    id: record.id,
    upgrades: record.upgrades || local.upgrades || {},
    damage: record.damage || local.damage || {},
    owned_cars:
      Array.isArray(record.owned_cars) && record.owned_cars.length ? record.owned_cars : local.owned_cars,
    gold: typeof record.gold === "number" ? record.gold : local.gold,
  };
}

export async function saveCloud(recordId, profile) {
  const data = {
    display_name: profile.display_name || "",
    gold: Math.round(profile.gold),
    gems: Math.round(profile.gems),
    level: profile.level,
    xp: Math.round(profile.xp),
    owned_cars: profile.owned_cars,
    active_car: profile.active_car,
    upgrades: profile.upgrades,
    damage: profile.damage,
    chapter_index: profile.chapter_index,
    best_distance: Math.round(profile.best_distance),
    total_races: profile.total_races,
    total_score: Math.round(profile.total_score),
  };
  try {
    if (recordId) return await base44.entities.PlayerProfile.update(recordId, data);
    return await base44.entities.PlayerProfile.create(data);
  } catch {
    return null;
  }
}

export async function submitScore({ playerName, carName, chapter, score, distance, topSpeed }) {
  try {
    await base44.entities.RaceResult.create({
      player_name: playerName || "Sürücü",
      car_name: carName,
      chapter,
      score: Math.round(score),
      distance: Math.round(distance),
      top_speed: Math.round(topSpeed || 0),
    });
  } catch {
    /* giriş yapılmamışsa sessizce geç */
  }
}

export async function fetchLeaderboard() {
  try {
    const page = await base44.entities.RaceResult.list({ sort: "-score", limit: 10 });
    const items = Array.isArray(page) ? page : page?.items || [];
    return items;
  } catch {
    return [];
  }
}