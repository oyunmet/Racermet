// Günlük görevler — oyuncuyu her gün geri getiren kısa hedefler.
import { dailyKey } from "./objectivesDate";

export { dailyKey };

export const OBJECTIVE_POOL = [
  { id: "races3", metric: "races", target: 3, title: "Üç start", desc: "3 yarış tamamla", reward: 700 },
  { id: "win1", metric: "wins", target: 1, title: "Zafer", desc: "1 yarış kazan", reward: 900 },
  { id: "podium2", metric: "podiums", target: 2, title: "Podyum avcısı", desc: "2 kez ilk üçe gir", reward: 1000 },
  { id: "drift1500", metric: "drift", target: 1500, title: "Kayış ustası", desc: "1500 m drift yap", reward: 800 },
  { id: "takedown4", metric: "takedowns", target: 4, title: "Temas", desc: "4 rakibi saf dışı bırak", reward: 850 },
  { id: "clean1", metric: "clean", target: 1, title: "Temiz sürüş", desc: "Hasar almadan bir yarış bitir", reward: 1100 },
  { id: "record1", metric: "records", target: 1, title: "Rekor", desc: "Bir pistte tur rekorunu geliştir", reward: 1200 },
  { id: "season1", metric: "seasonRaces", target: 1, title: "Şampiyona", desc: "Bir şampiyona etabını bitir", reward: 750 },
  { id: "laps6", metric: "laps", target: 6, title: "Tur makinesi", desc: "6 tur tamamla", reward: 650 },
];

function seedFromKey(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Tarih anahtarına göre deterministik üç görev seçer.
export function pickObjectives(key, count = 3) {
  const pool = [...OBJECTIVE_POOL];
  let seed = seedFromKey(key);
  const picked = [];
  while (picked.length < Math.min(count, pool.length)) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const index = seed % pool.length;
    picked.push(pool.splice(index, 1)[0]);
  }
  return picked;
}

export function emptyDaily(key = dailyKey()) {
  return { key, progress: {}, claimed: [] };
}

export function normalizeDaily(daily) {
  const key = dailyKey();
  if (!daily || daily.key !== key) return emptyDaily(key);
  return {
    key,
    progress: { ...(daily.progress || {}) },
    claimed: Array.isArray(daily.claimed) ? daily.claimed : [],
  };
}

export function addMetrics(daily, metrics) {
  const base = normalizeDaily(daily);
  const progress = { ...base.progress };
  for (const [metric, value] of Object.entries(metrics || {})) {
    if (!value) continue;
    progress[metric] = (progress[metric] || 0) + value;
  }
  return { ...base, progress };
}

export function dailyObjectives(daily) {
  const state = normalizeDaily(daily);
  return pickObjectives(state.key).map((objective) => {
    const value = Math.min(state.progress[objective.metric] || 0, objective.target);
    return {
      ...objective,
      value,
      done: value >= objective.target,
      claimed: state.claimed.includes(objective.id),
    };
  });
}