import { REGION_TRACKS } from "./regions";
import type { RaceModeId } from "./raceModes";
import type { TimeOfDay, WeatherCondition } from "../game/track/environment";

export type ChallengeMetric =
  | "races"
  | "wins"
  | "drift"
  | "nearMisses"
  | "cleanRaces"
  | "timeTrials"
  | "podiums";

export type ChallengeDefinition = {
  id: string;
  title: string;
  description: string;
  metric: ChallengeMetric;
  target: number;
  reward: { gold: number; experience: number };
  modeId?: RaceModeId;
  weather?: WeatherCondition;
};

type ChallengePreset = Omit<ChallengeDefinition, "id"> & { key: string };

const DAILY_PRESETS: readonly ChallengePreset[] = [
  {
    key: "drive-once",
    title: "Kontak Açık",
    description: "Bir yarışı tamamla.",
    metric: "races",
    target: 1,
    reward: { gold: 70, experience: 35 },
  },
  {
    key: "one-victory",
    title: "Günün Zaferi",
    description: "Bir yarış kazan.",
    metric: "wins",
    target: 1,
    reward: { gold: 110, experience: 65 },
  },
  {
    key: "drift-2500",
    title: "Viraj Ustası",
    description: "Toplam 2.500 drift puanı topla.",
    metric: "drift",
    target: 2_500,
    reward: { gold: 95, experience: 55 },
  },
  {
    key: "near-misses",
    title: "Ayna Kontrolü",
    description: "Üç yakın geçiş yap.",
    metric: "nearMisses",
    target: 3,
    reward: { gold: 85, experience: 45 },
  },
  {
    key: "clean-run",
    title: "Temiz Çizgi",
    description: "Yüzde 10 veya daha az hasarla bitir.",
    metric: "cleanRaces",
    target: 1,
    reward: { gold: 100, experience: 60 },
  },
  {
    key: "time-trial",
    title: "Kronometre",
    description: "Zamana karşı yarışını tamamla.",
    metric: "timeTrials",
    target: 1,
    modeId: "time-trial",
    reward: { gold: 105, experience: 70 },
  },
  {
    key: "podium",
    title: "Podyum Günü",
    description: "İlk üçte bitir.",
    metric: "podiums",
    target: 1,
    reward: { gold: 95, experience: 60 },
  },
  {
    key: "two-races",
    title: "Isınma Turu",
    description: "İki yarışı tamamla.",
    metric: "races",
    target: 2,
    reward: { gold: 125, experience: 75 },
  },
  {
    key: "snow-drive",
    title: "Kış Sürüşü",
    description: "Karlı havada bir yarışı tamamla.",
    metric: "races",
    target: 1,
    weather: "snow",
    reward: { gold: 115, experience: 70 },
  },
];

const WEEKLY_PRESETS: readonly ChallengePreset[] = [
  {
    key: "weekly-races",
    title: "Haftalık Rota",
    description: "Sekiz yarışı tamamla.",
    metric: "races",
    target: 8,
    reward: { gold: 420, experience: 240 },
  },
  {
    key: "weekly-wins",
    title: "Galibiyet Serisi",
    description: "Dört yarış kazan.",
    metric: "wins",
    target: 4,
    reward: { gold: 520, experience: 320 },
  },
  {
    key: "weekly-drift",
    title: "Dumanlı Hafta",
    description: "Toplam 25.000 drift puanına ulaş.",
    metric: "drift",
    target: 25_000,
    reward: { gold: 480, experience: 300 },
  },
  {
    key: "weekly-near-misses",
    title: "Trafik Dansı",
    description: "Yirmi yakın geçiş yap.",
    metric: "nearMisses",
    target: 20,
    reward: { gold: 390, experience: 250 },
  },
  {
    key: "weekly-clean",
    title: "Usta Sürüş",
    description: "Beş yarışı yüzde 10 veya daha az hasarla bitir.",
    metric: "cleanRaces",
    target: 5,
    reward: { gold: 460, experience: 280 },
  },
  {
    key: "weekly-time-trials",
    title: "Zamanın Peşinde",
    description: "Üç zamana karşı yarışı tamamla.",
    metric: "timeTrials",
    target: 3,
    modeId: "time-trial",
    reward: { gold: 410, experience: 300 },
  },
  {
    key: "weekly-podiums",
    title: "Podyum Avcısı",
    description: "Dört kez ilk üçte bitir.",
    metric: "podiums",
    target: 4,
    reward: { gold: 450, experience: 270 },
  },
  {
    key: "weekly-wet",
    title: "Islak Asfalt",
    description: "Yağmurlu havada üç yarışı tamamla.",
    metric: "races",
    target: 3,
    weather: "rain",
    reward: { gold: 400, experience: 260 },
  },
];

function hash(value: string): number {
  let result = 2166136261;
  for (const character of value) {
    result ^= character.charCodeAt(0);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

export function getChallengeDefinitions(
  period: "daily" | "weekly",
  periodKey: string,
): ChallengeDefinition[] {
  const presets = period === "daily" ? DAILY_PRESETS : WEEKLY_PRESETS;
  const startIndex = hash(`${period}:${periodKey}`) % presets.length;
  return Array.from({ length: 3 }, (_, index) => {
    const preset = presets[(startIndex + index) % presets.length]!;
    return { ...preset, id: `${period}:${periodKey}:${preset.key}` };
  });
}

export type AchievementMetric =
  | "races"
  | "wins"
  | "bestDrift"
  | "totalDrift"
  | "nearMisses"
  | "cleanRaces"
  | "timeTrials"
  | "podiums"
  | "uniqueTracks"
  | "uniqueModes"
  | "uniqueRegions"
  | "weatherTypes"
  | "careerWins"
  | "loginStreak";

export type AchievementDefinition = {
  id: string;
  title: string;
  description: string;
  metric: AchievementMetric;
  target: number;
  secret: boolean;
  reward: { gold: number; experience: number };
};

const ACHIEVEMENT_GROUPS: readonly {
  metric: AchievementMetric;
  title: string;
  unit: string;
  targets: readonly number[];
  secret?: boolean;
}[] = [
  { metric: "races", title: "Yol Arkadaşı", unit: "yarış tamamla", targets: [1, 5, 10, 25, 50, 100] },
  { metric: "wins", title: "Finiş Çizgisi", unit: "yarış kazan", targets: [1, 5, 10, 25, 50] },
  { metric: "bestDrift", title: "Tek Driftte", unit: "tek yarış drift puanına ulaş", targets: [1_000, 5_000, 10_000, 25_000, 50_000], secret: true },
  { metric: "totalDrift", title: "Lastik Dumanı", unit: "toplam drift puanı topla", targets: [10_000, 50_000, 100_000, 250_000, 500_000] },
  { metric: "nearMisses", title: "Kıl Payı", unit: "yakın geçiş yap", targets: [10, 25, 50, 100] },
  { metric: "cleanRaces", title: "Temiz Sürüş", unit: "yarışı yüzde 10 veya az hasarla bitir", targets: [1, 5, 10, 25] },
  { metric: "timeTrials", title: "Kronometre", unit: "zamana karşı yarışı bitir", targets: [1, 5, 10, 25] },
  { metric: "podiums", title: "Podyum", unit: "ilk üçte bitir", targets: [1, 5, 10, 25, 50] },
  { metric: "uniqueTracks", title: "Yeni Ufuklar", unit: "farklı pistte yarış", targets: [1, 4, 8, 16] },
  { metric: "uniqueModes", title: "Çok Yönlü Pilot", unit: "farklı yarış modu dene", targets: [3, 6, 12], secret: true },
  { metric: "uniqueRegions", title: "Anadolu Yolcusu", unit: "farklı bölgede yarış", targets: [3, 5, 8], secret: true },
  { metric: "weatherTypes", title: "Her Hava Koşulunda", unit: "farklı hava koşulunda yarış", targets: [3, 5] },
  { metric: "careerWins", title: "Kariyer Etabı", unit: "kariyer etkinliği kazan", targets: [1, 10, 25, 56] },
  { metric: "loginStreak", title: "Her Gün Direksiyonda", unit: "günlük giriş serisine ulaş", targets: [3, 7, 14, 30], secret: true },
];

const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V", "VI"] as const;

export const ACHIEVEMENTS: readonly AchievementDefinition[] = ACHIEVEMENT_GROUPS.flatMap(
  (group) =>
    group.targets.map((target, index) => ({
      id: `${group.metric}-${target}`,
      title: `${group.title} ${ROMAN_NUMERALS[index] ?? String(index + 1)}`,
      description: `${target.toLocaleString("tr-TR")} ${group.unit}.`,
      metric: group.metric,
      target,
      secret: group.secret ?? false,
      reward: {
        gold: Math.min(2_500, 50 + Math.round(target * 0.12)),
        experience: Math.min(2_500, 35 + Math.round(target * 0.18)),
      },
    })),
);

export type SeasonalEventCondition = "win" | "drift" | "nearMisses";

export type SeasonalEventDefinition = {
  key: string;
  title: string;
  description: string;
  regionId: string;
  trackId: string;
  trackName: string;
  modeId: RaceModeId;
  weather: WeatherCondition;
  timeOfDay: TimeOfDay;
  condition: SeasonalEventCondition;
  target: number;
  reward: { gold: number; experience: number };
};

export type ActiveSeasonalEvent = SeasonalEventDefinition & {
  periodId: string;
  seasonLabel: string;
  kind: "seasonal" | "midnight" | "bayram" | "national";
  decoration: "bayram" | "national" | null;
  availabilityLabel?: string;
};

type HolidaySchedule = {
  key: string;
  label: string;
  startDate: string;
  endDate: string;
};

const NATIONAL_DAY_EVENTS = [
  {
    key: "victory-day",
    month: 7,
    day: 30,
    title: "Zafer Kupası",
    description: "Ankara pistinde kısa ve temiz bir sprint kazan.",
    regionId: "ankara",
    modeId: "sprint",
    reward: { gold: 500, experience: 300 },
  },
  {
    key: "republic-day",
    month: 9,
    day: 29,
    title: "Cumhuriyet Kupası",
    description: "Ankara çevre yolunda bir klasik yarışı kazan.",
    regionId: "ankara",
    modeId: "classic",
    reward: { gold: 600, experience: 360 },
  },
] as const;

// Diyanet's published 2026–2030 dates keep these offline events aligned with the local calendar.
const BAYRAM_SCHEDULES: readonly HolidaySchedule[] = [
  { key: "ramadan-2026", label: "BAYRAM ROTASI", startDate: "2026-03-20", endDate: "2026-03-22" },
  { key: "sacrifice-2026", label: "BAYRAM ROTASI", startDate: "2026-05-27", endDate: "2026-05-30" },
  { key: "ramadan-2027", label: "BAYRAM ROTASI", startDate: "2027-03-09", endDate: "2027-03-11" },
  { key: "sacrifice-2027", label: "BAYRAM ROTASI", startDate: "2027-05-16", endDate: "2027-05-19" },
  { key: "ramadan-2028", label: "BAYRAM ROTASI", startDate: "2028-02-26", endDate: "2028-02-28" },
  { key: "sacrifice-2028", label: "BAYRAM ROTASI", startDate: "2028-05-05", endDate: "2028-05-08" },
  { key: "ramadan-2029", label: "BAYRAM ROTASI", startDate: "2029-02-14", endDate: "2029-02-16" },
  { key: "sacrifice-2029", label: "BAYRAM ROTASI", startDate: "2029-04-24", endDate: "2029-04-27" },
  { key: "ramadan-2030", label: "BAYRAM ROTASI", startDate: "2030-02-04", endDate: "2030-02-06" },
  { key: "sacrifice-2030", label: "BAYRAM ROTASI", startDate: "2030-04-13", endDate: "2030-04-16" },
];

const SEASONS = [
  {
    key: "winter",
    label: "KIŞ SERİSİ",
    months: [11, 0, 1],
    title: "Karlı Drift Kupası",
    description: "İstanbul pistinde karda 5.000 drift puanına ulaş.",
    regionId: "istanbul",
    modeId: "drift",
    weather: "snow",
    timeOfDay: "night",
    condition: "drift",
    target: 5_000,
    reward: { gold: 650, experience: 420 },
  },
  {
    key: "spring",
    label: "BAHAR SERİSİ",
    months: [2, 3, 4],
    title: "Kapadokya İlkbahar Sprinti",
    description: "Açık havada Kapadokya sprintini kazan.",
    regionId: "cappadocia",
    modeId: "sprint",
    weather: "clear",
    timeOfDay: "sunset",
    condition: "win",
    target: 1,
    reward: { gold: 600, experience: 400 },
  },
  {
    key: "summer",
    label: "YAZ SERİSİ",
    months: [5, 6, 7],
    title: "Ege Gece Kronometresi",
    description: "Ege pistinde gece zamana karşı yarışını bitir.",
    regionId: "aegean",
    modeId: "time-trial",
    weather: "clear",
    timeOfDay: "night",
    condition: "win",
    target: 1,
    reward: { gold: 700, experience: 460 },
  },
  {
    key: "autumn",
    label: "SONBAHAR SERİSİ",
    months: [8, 9, 10],
    title: "Boğaz Trafik Meydan Okuması",
    description: "Yağmurlu Boğaz pistinde beş yakın geçiş yap.",
    regionId: "istanbul",
    modeId: "traffic-run",
    weather: "rain",
    timeOfDay: "sunset",
    condition: "nearMisses",
    target: 5,
    reward: { gold: 680, experience: 440 },
  },
] as const;

function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getRoute(regionId: string) {
  const route = REGION_TRACKS.find((item) => item.region.id === regionId);
  if (!route) throw new Error(`Etkinlik için ${regionId} pisti bulunamadı.`);
  return route;
}

function createCalendarEvent(
  template: Omit<SeasonalEventDefinition, "trackId" | "trackName">,
  options: {
    periodId: string;
    seasonLabel: string;
    kind: ActiveSeasonalEvent["kind"];
    decoration: ActiveSeasonalEvent["decoration"];
    availabilityLabel?: string;
  },
): ActiveSeasonalEvent {
  const route = getRoute(template.regionId);
  return {
    ...template,
    trackId: route.track.id,
    trackName: route.track.name,
    ...options,
  };
}

function getDatedEvent(now: Date): ActiveSeasonalEvent | null {
  const date = formatLocalDate(now);
  const nationalDay = NATIONAL_DAY_EVENTS.find(
    (event) => now.getMonth() === event.month && now.getDate() === event.day,
  );
  if (nationalDay) {
    const periodId = `calendar:${date}:${nationalDay.key}`;
    return createCalendarEvent(
      {
        ...nationalDay,
        description: nationalDay.description,
        weather: "clear",
        timeOfDay: "day",
        condition: "win",
        target: 1,
      },
      {
        periodId,
        seasonLabel: nationalDay.key === "victory-day" ? "ZAFER BAYRAMI" : "CUMHURİYET BAYRAMI",
        kind: "national",
        decoration: "national",
      },
    );
  }

  const holiday = BAYRAM_SCHEDULES.find(
    (schedule) => date >= schedule.startDate && date <= schedule.endDate,
  );
  if (!holiday) return null;
  return createCalendarEvent(
    {
      key: holiday.key,
      title: "Bayram Yol Buluşması",
      description: "Güneydoğu rotasında konvoy yarışını tamamla.",
      regionId: "southeast",
      modeId: "convoy",
      weather: "clear",
      timeOfDay: "day",
      condition: "win",
      target: 1,
      reward: { gold: 520, experience: 320 },
    },
    {
      periodId: `calendar:${holiday.startDate}:${holiday.key}`,
      seasonLabel: holiday.label,
      kind: "bayram",
      decoration: "bayram",
    },
  );
}

function getMidnightEvent(now: Date): ActiveSeasonalEvent | null {
  const hour = now.getHours();
  if (hour < 22 && hour >= 2) return null;
  const startDate = new Date(now);
  if (hour < 2) startDate.setDate(startDate.getDate() - 1);
  const date = formatLocalDate(startDate);
  return createCalendarEvent(
    {
      key: "midnight",
      title: "Gece Yarısı Yarışı",
      description: "İstanbul'da gece koşullarında bir düello kazan.",
      regionId: "istanbul",
      modeId: "duel",
      weather: "clear",
      timeOfDay: "night",
      condition: "win",
      target: 1,
      reward: { gold: 580, experience: 360 },
    },
    {
      periodId: `calendar:${date}:midnight`,
      seasonLabel: "GECE YARIŞI · 22.00–02.00",
      kind: "midnight",
      decoration: null,
      availabilityLabel: "22.00–02.00",
    },
  );
}

export function getActiveSeasonalEvent(now = new Date()): ActiveSeasonalEvent {
  const datedEvent = getDatedEvent(now);
  if (datedEvent) return datedEvent;
  const midnightEvent = getMidnightEvent(now);
  if (midnightEvent) return midnightEvent;

  const month = now.getMonth();
  const season = SEASONS.find((item) => item.months.some((seasonMonth: number) => seasonMonth === month));
  if (!season) throw new Error("Bu tarih için sezon etkinliği tanımlanmamış.");
  const route = getRoute(season.regionId);
  return {
    ...season,
    trackId: route.track.id,
    trackName: route.track.name,
    periodId: `${now.getFullYear()}-${season.key}`,
    seasonLabel: season.label,
    kind: "seasonal",
    decoration: null,
  };
}

export function getProgressEventByPeriodId(
  periodId: string,
): ActiveSeasonalEvent | null {
  const seasonalMatch = /^(\d{4})-(winter|spring|summer|autumn)$/.exec(periodId);
  if (seasonalMatch) {
    const year = Number(seasonalMatch[1]);
    const month = seasonalMatch[2] === "winter" ? 11 : seasonalMatch[2] === "spring" ? 2 : seasonalMatch[2] === "summer" ? 5 : 8;
    const event = getActiveSeasonalEvent(new Date(year, month, 15, 12));
    return event.kind === "seasonal" && event.periodId === periodId ? event : null;
  }

  const calendarMatch = /^calendar:(\d{4}-\d{2}-\d{2}):([a-z0-9-]+)$/.exec(periodId);
  if (!calendarMatch) return null;
  const [, date, key] = calendarMatch;
  if (!date || !key) return null;

  if (key === "midnight") {
    const startDate = new Date(`${date}T23:00:00`);
    const event = getMidnightEvent(startDate);
    return event?.periodId === periodId ? event : null;
  }

  const eventDate = new Date(`${date}T12:00:00`);
  if (!Number.isFinite(eventDate.getTime()) || formatLocalDate(eventDate) !== date) return null;
  const event = getDatedEvent(eventDate);
  return event?.periodId === periodId ? event : null;
}
