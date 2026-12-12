// ANADOLU KUPASI — şampiyona modeli, rakipler, madalyalar ve rütbeler.
import { getTrack } from "./catalog";

export const SEASON_NAME = "ANADOLU KUPASI";
export const SEASON_YEAR = 2026;
export const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

export const RIVALS = [
  { id: "r1", name: "Kerem Aydın", team: "Boğaz Racing", rating: 91, color: "#b8332a" },
  { id: "r2", name: "Selin Demir", team: "Ege Motorsport", rating: 88, color: "#1f4e79" },
  { id: "r3", name: "Baran Yılmaz", team: "Kapadokya GT", rating: 86, color: "#b07c34" },
  { id: "r4", name: "Deniz Kara", team: "Karadeniz Speed", rating: 84, color: "#2f6b4f" },
  { id: "r5", name: "Efe Şahin", team: "Erzurum Buz", rating: 82, color: "#8c9bb0" },
  { id: "r6", name: "Mira Öztürk", team: "Anadolu Racing", rating: 80, color: "#8a4a6b" },
  { id: "r7", name: "Alp Kaya", team: "Bağımsız", rating: 78, color: "#6b6f76" },
];

export const SEASON_EVENTS = [
  { id: "s01", round: 1, tier: "Bölgesel", name: "Boğaz Açılışı", trackId: "bogaz", laps: 2, opponents: 4, difficulty: 1, reward: 900, note: "Sezonun ilk startı. Temiz bir yarış, temiz bir başlangıç." },
  { id: "s02", round: 2, tier: "Bölgesel", name: "Ege Sprinti", trackId: "ege", laps: 2, opponents: 5, difficulty: 1, reward: 1100, note: "Uzun düzlükler, sıcak asfalt. Fren noktalarını erken seç." },
  { id: "s03", round: 3, tier: "Bölgesel", name: "Vadi Geçidi", trackId: "kapadokya", laps: 2, opponents: 5, difficulty: 2, reward: 1400, note: "Dar hat, zıplamalar. Araç dengesi burada belli olur." },
  { id: "s04", round: 4, tier: "Bölgesel", name: "Yayla Rüzgârı", trackId: "karadeniz", laps: 2, opponents: 5, difficulty: 2, reward: 1700, note: "Islak asfalt ve sis. Tutuşun sınırını öğren." },
  { id: "s05", round: 5, tier: "Ulusal", name: "Buz Sınavı", trackId: "erzurum", laps: 2, opponents: 5, difficulty: 2, reward: 2000, note: "Soğuk zemin, kısa fren mesafesi. Gazı hisset." },
  { id: "s06", round: 6, tier: "Ulusal", name: "Sahil Duvarı", trackId: "bogaz", laps: 3, opponents: 6, difficulty: 3, reward: 2400, note: "Bariyer bir metre uzakta. Hata affedilmez." },
  { id: "s07", round: 7, tier: "Ulusal", name: "Peri Bacaları", trackId: "kapadokya", laps: 3, opponents: 6, difficulty: 3, reward: 2800, note: "Üç tur, tek çizgi. Apex'i kaçıran geride kalır." },
  { id: "s08", round: 8, tier: "Ulusal", name: "Zeytin Hattı", trackId: "ege", laps: 3, opponents: 6, difficulty: 3, reward: 3200, note: "Rüzgâr ve uzun virajlar. Sabırlı sürüş podyum getirir." },
  { id: "s09", round: 9, tier: "Şampiyona", name: "Sis Perdesi", trackId: "karadeniz", laps: 3, opponents: 6, difficulty: 3, reward: 3600, note: "Görüş azaldı, baskı arttı. Soğukkanlı kal." },
  { id: "s10", round: 10, tier: "Şampiyona", name: "Zirve Etabı", trackId: "erzurum", laps: 3, opponents: 7, difficulty: 4, reward: 4200, note: "Şampiyonanın en kaygan üç turu." },
  { id: "s11", round: 11, tier: "Şampiyona", name: "Boğaz Gecesi", trackId: "bogaz", laps: 3, opponents: 7, difficulty: 4, reward: 4800, note: "Liderlik için son düzlük. Her saniye konuşulur." },
  { id: "s12", round: 12, tier: "Şampiyona", name: "Anadolu Finali", trackId: "kapadokya", laps: 4, opponents: 7, difficulty: 4, reward: 6000, note: "Şampiyon burada belirlenir. Dört tur, tek hedef." },
];

export const SEASON_MAP = SEASON_EVENTS.reduce((acc, e) => {
  acc[e.id] = e;
  return acc;
}, {});

export function getSeasonEvent(id) {
  return SEASON_MAP[id] || null;
}

// --- Deterministik rakip sıralaması -----------------------------------------

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rivalOrder(event) {
  const seed = hash(event.id) + event.round * 37;
  return RIVALS.map((r) => {
    const noise = Math.sin(seed * 0.0007 + r.rating * 12.9) * 6.5;
    const form = Math.cos(seed * 0.0011 + r.rating * 3.3) * 4;
    return { id: r.id, score: r.rating + noise + form };
  })
    .sort((a, b) => b.score - a.score)
    .map((r) => r.id);
}

export function computeStandings(save) {
  const results = save?.season?.results || {};
  const table = new Map();
  table.set("player", {
    id: "player",
    name: save?.driverName || "SEN",
    team: "Özel Takım",
    color: "#d3ab5e",
    isPlayer: true,
    points: 0,
    wins: 0,
    podiums: 0,
    finishes: 0,
  });
  for (const r of RIVALS) {
    table.set(r.id, { ...r, isPlayer: false, points: 0, wins: 0, podiums: 0, finishes: 0 });
  }

  for (const event of SEASON_EVENTS) {
    const playerPos = results[event.id];
    if (!playerPos) continue;
    const order = rivalOrder(event);
    order.splice(Math.min(playerPos - 1, order.length), 0, "player");
    order.forEach((id, index) => {
      const row = table.get(id);
      if (!row) return;
      row.points += POINTS[index] || 0;
      row.finishes += 1;
      if (index === 0) row.wins += 1;
      if (index < 3) row.podiums += 1;
    });
  }

  return Array.from(table.values()).sort(
    (a, b) =>
      b.points - a.points ||
      b.wins - a.wins ||
      b.podiums - a.podiums ||
      (a.isPlayer ? 1 : -1)
  );
}

export function playerStanding(save) {
  const table = computeStandings(save);
  const index = table.findIndex((r) => r.isPlayer);
  return { index, of: table.length, row: table[index], table };
}

export function completedEvents(save) {
  const results = save?.season?.results || {};
  return SEASON_EVENTS.filter((e) => results[e.id]).length;
}

export function eventState(save, index) {
  const results = save?.season?.results || {};
  const event = SEASON_EVENTS[index];
  if (results[event.id]) return "done";
  const prev = SEASON_EVENTS[index - 1];
  if (!prev || results[prev.id]) return "next";
  return "locked";
}

export function nextEvent(save) {
  const index = SEASON_EVENTS.findIndex((e) => !(save?.season?.results || {})[e.id]);
  if (index === -1) return null;
  return { event: SEASON_EVENTS[index], index };
}

export function seasonFinished(save) {
  return completedEvents(save) >= SEASON_EVENTS.length;
}

export function isChampion(save) {
  return seasonFinished(save) && playerStanding(save).index === 0;
}

// --- Madalyalar -------------------------------------------------------------

const PAR_SPEED = 34; // m/s — referans ortalama tur hızı

export function medalTimes(trackId) {
  const track = getTrack(trackId);
  const length = track.lengthM || 1600;
  const par = (length / PAR_SPEED) * 1000;
  return {
    gold: Math.round(par * 0.985),
    silver: Math.round(par * 1.075),
    bronze: Math.round(par * 1.19),
  };
}

export function medalFor(trackId, bestLapMs) {
  if (!bestLapMs) return null;
  const t = medalTimes(trackId);
  if (bestLapMs <= t.gold) return "gold";
  if (bestLapMs <= t.silver) return "silver";
  if (bestLapMs <= t.bronze) return "bronze";
  return null;
}

export const MEDALS = {
  gold: { label: "Altın", color: "#d3ab5e", rank: 3 },
  silver: { label: "Gümüş", color: "#c3c8ce", rank: 2 },
  bronze: { label: "Bronz", color: "#a97c50", rank: 1 },
};

export function medalCount(save) {
  let gold = 0;
  let silver = 0;
  let bronze = 0;
  for (const track of ["bogaz", "kapadokya", "karadeniz", "ege", "erzurum"]) {
    const m = medalFor(track, save?.best?.[track]);
    if (m === "gold") gold++;
    else if (m === "silver") silver++;
    else if (m === "bronze") bronze++;
  }
  return { gold, silver, bronze, total: gold + silver + bronze };
}

// --- Rütbe (XP) -------------------------------------------------------------

export const RANKS = [
  { xp: 0, title: "Çaylak", short: "R1" },
  { xp: 600, title: "Bölge Sürücüsü", short: "R2" },
  { xp: 1600, title: "Ulusal Sürücü", short: "R3" },
  { xp: 3200, title: "Profesyonel", short: "R4" },
  { xp: 5600, title: "Fabrika Sürücüsü", short: "R5" },
  { xp: 9000, title: "Anadolu Efsanesi", short: "R6" },
];

export function rankFromXp(xp = 0) {
  let index = 0;
  for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i].xp) index = i;
  const current = RANKS[index];
  const next = RANKS[index + 1] || null;
  const span = next ? next.xp - current.xp : 1;
  const progress = next ? Math.min(1, (xp - current.xp) / span) : 1;
  return { index, title: current.title, short: current.short, next, progress, xp };
}

export function xpForRace(result) {
  let xp = 25;
  if (result.position === 1) xp += 90;
  else if (result.position === 2) xp += 55;
  else if (result.position === 3) xp += 35;
  xp += Math.min(40, Math.round((result.drift || 0) / 250));
  xp += Math.min(30, (result.takedowns || 0) * 6);
  return xp;
}