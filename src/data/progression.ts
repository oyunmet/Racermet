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
};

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

export function getActiveSeasonalEvent(now = new Date()): ActiveSeasonalEvent {
  const month = now.getMonth();
  const season = SEASONS.find((item) => item.months.some((seasonMonth: number) => seasonMonth === month));
  if (!season) throw new Error("Bu tarih için sezon etkinliği tanımlanmamış.");
  const route = REGION_TRACKS.find((item) => item.region.id === season.regionId);
  if (!route) throw new Error(`Sezon etkinliği için ${season.regionId} pisti bulunamadı.`);
  return {
    ...season,
    trackId: route.track.id,
    trackName: route.track.name,
    periodId: `${now.getFullYear()}-${season.key}`,
    seasonLabel: season.label,
  };
}
