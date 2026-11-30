import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ACHIEVEMENTS,
  getActiveSeasonalEvent,
  getChallengeDefinitions,
  getProgressEventByPeriodId,
  type AchievementMetric,
  type ChallengeDefinition,
  type ChallengeMetric,
  type SeasonalEventDefinition,
} from "../data/progression";
import { RACE_MODE_IDS, type RaceModeId } from "../data/raceModes";
import { REGION_CATALOG, REGION_TRACKS } from "../data/regions";
import { WEATHER_OPTIONS, TIME_OPTIONS, type TimeOfDay, type WeatherCondition } from "../game/track/environment";
import { awardRaceRewardOnce, type AwardedRaceReward } from "./garage";

const PLAYER_PROGRESS_KEY = "tulpar:player-progress:v1";
const MAX_RACE_HISTORY = 100;

export type RaceProgressInput = {
  id: string;
  trackId: string;
  regionId: string;
  modeId: RaceModeId;
  weather: WeatherCondition;
  timeOfDay: TimeOfDay;
  won: boolean;
  raceTimeSeconds: number;
  bestLapTimeSeconds: number | null;
  driftScore: number;
  damage: number;
  position: number;
  participantCount: number;
  nearMissCount: number;
  careerEventId: string | null;
  eventId: string | null;
  shortcutIdsUsed?: string[];
  playedAt?: string;
};

export type RaceProgressRecord = RaceProgressInput & {
  playedAt: string;
};

export type PlayerProgress = {
  schemaVersion: 1;
  login: {
    lastLoginDate: string | null;
    streakDays: number;
    totalDays: number;
    lastReward: { gold: number; experience: number } | null;
  };
  stats: {
    races: number;
    wins: number;
    podiums: number;
    bestDrift: number;
    totalDrift: number;
    nearMisses: number;
    cleanRaces: number;
    timeTrials: number;
    careerWins: number;
    trackIds: string[];
    modeIds: RaceModeId[];
    regionIds: string[];
    weatherTypes: WeatherCondition[];
  };
  daily: {
    periodKey: string;
    progress: Record<string, number>;
    claimedRewardIds: string[];
  };
  weekly: {
    periodKey: string;
    progress: Record<string, number>;
    claimedRewardIds: string[];
  };
  unlockedAchievements: Record<string, string>;
  claimedRewardIds: string[];
  completedEventIds: string[];
  discoveredShortcutIds: string[];
  races: RaceProgressRecord[];
};

export type ProgressRewardKind = "daily" | "weekly" | "achievement" | "event";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function isoWeekKey(date: Date): string {
  const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const weekday = (utcDate.getUTCDay() + 6) % 7;
  utcDate.setUTCDate(utcDate.getUTCDate() - weekday + 3);
  const year = utcDate.getUTCFullYear();
  const firstThursday = new Date(Date.UTC(year, 0, 4));
  const week = 1 + Math.round((utcDate.getTime() - firstThursday.getTime()) / 604_800_000);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

function createTaskPeriod(periodKey: string) {
  return { periodKey, progress: {}, claimedRewardIds: [] as string[] };
}

function createInitialProgress(now: Date): PlayerProgress {
  return {
    schemaVersion: 1,
    login: { lastLoginDate: null, streakDays: 0, totalDays: 0, lastReward: null },
    stats: {
      races: 0,
      wins: 0,
      podiums: 0,
      bestDrift: 0,
      totalDrift: 0,
      nearMisses: 0,
      cleanRaces: 0,
      timeTrials: 0,
      careerWins: 0,
      trackIds: [],
      modeIds: [],
      regionIds: [],
      weatherTypes: [],
    },
    daily: createTaskPeriod(localDateKey(now)),
    weekly: createTaskPeriod(isoWeekKey(now)),
    unlockedAchievements: {},
    claimedRewardIds: [],
    completedEventIds: [],
    discoveredShortcutIds: [],
    races: [],
  };
}

function parseTaskPeriod(value: unknown): PlayerProgress["daily"] {
  if (
    !isRecord(value) ||
    typeof value.periodKey !== "string" ||
    !isRecord(value.progress) ||
    !Object.values(value.progress).every(
      (amount) => Number.isSafeInteger(amount) && (amount as number) >= 0,
    ) ||
    !isStringArray(value.claimedRewardIds)
  ) {
    throw new Error("Görev ilerleme kaydı geçersiz.");
  }
  return {
    periodKey: value.periodKey,
    progress: value.progress as Record<string, number>,
    claimedRewardIds: value.claimedRewardIds,
  };
}

function isRaceProgressRecord(value: unknown): value is RaceProgressRecord {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.trackId === "string" &&
    typeof value.regionId === "string" &&
    typeof value.modeId === "string" &&
    RACE_MODE_IDS.includes(value.modeId as RaceModeId) &&
    typeof value.weather === "string" &&
    WEATHER_OPTIONS.some((item) => item.id === value.weather) &&
    typeof value.timeOfDay === "string" &&
    TIME_OPTIONS.some((item) => item.id === value.timeOfDay) &&
    typeof value.won === "boolean" &&
    Number.isFinite(value.raceTimeSeconds) &&
    (value.raceTimeSeconds as number) > 0 &&
    (value.bestLapTimeSeconds === null ||
      (Number.isFinite(value.bestLapTimeSeconds) && (value.bestLapTimeSeconds as number) > 0)) &&
    Number.isFinite(value.driftScore) &&
    (value.driftScore as number) >= 0 &&
    Number.isFinite(value.damage) &&
    (value.damage as number) >= 0 &&
    (value.damage as number) <= 100 &&
    Number.isSafeInteger(value.position) &&
    (value.position as number) >= 1 &&
    Number.isSafeInteger(value.participantCount) &&
    (value.participantCount as number) >= (value.position as number) &&
    Number.isSafeInteger(value.nearMissCount) &&
    (value.nearMissCount as number) >= 0 &&
    (value.careerEventId === null || typeof value.careerEventId === "string") &&
    (value.eventId === null || typeof value.eventId === "string") &&
    typeof value.playedAt === "string"
  );
}

function parsePlayerProgress(raw: string): PlayerProgress {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Sürücü ilerleme kaydı okunamadı.");
  }
  if (!isRecord(parsed) || parsed.schemaVersion !== 1) {
    throw new Error("Sürücü ilerleme kaydı geçersiz.");
  }

  const login = parsed.login;
  const stats = parsed.stats;
  const unlockedAchievements = parsed.unlockedAchievements;
  if (
    !isRecord(login) ||
    (login.lastLoginDate !== null && typeof login.lastLoginDate !== "string") ||
    !Number.isSafeInteger(login.streakDays) ||
    (login.streakDays as number) < 0 ||
    !Number.isSafeInteger(login.totalDays) ||
    (login.totalDays as number) < 0 ||
    (login.lastReward !== null &&
      (!isRecord(login.lastReward) ||
        !Number.isSafeInteger(login.lastReward.gold) ||
        !Number.isSafeInteger(login.lastReward.experience))) ||
    !isRecord(stats) ||
    !["races", "wins", "podiums", "bestDrift", "totalDrift", "nearMisses", "cleanRaces", "timeTrials", "careerWins"].every(
      (key) => Number.isFinite(stats[key]) && (stats[key] as number) >= 0,
    ) ||
    !isStringArray(stats.trackIds) ||
    !Array.isArray(stats.modeIds) ||
    stats.modeIds.some((id) => typeof id !== "string" || !RACE_MODE_IDS.includes(id as RaceModeId)) ||
    !isStringArray(stats.regionIds) ||
    !Array.isArray(stats.weatherTypes) ||
    stats.weatherTypes.some((weather) => !WEATHER_OPTIONS.some((item) => item.id === weather)) ||
    !isRecord(unlockedAchievements) ||
    !Object.values(unlockedAchievements).every((date) => typeof date === "string") ||
    !isStringArray(parsed.claimedRewardIds) ||
    !isStringArray(parsed.completedEventIds) ||
    (parsed.discoveredShortcutIds !== undefined &&
      !isStringArray(parsed.discoveredShortcutIds)) ||
    !Array.isArray(parsed.races) ||
    parsed.races.length > MAX_RACE_HISTORY ||
    !parsed.races.every(isRaceProgressRecord)
  ) {
    throw new Error("Sürücü ilerleme kaydı geçersiz.");
  }

  const lastReward = login.lastReward;
  return {
    schemaVersion: 1,
    login: {
      lastLoginDate: login.lastLoginDate as string | null,
      streakDays: login.streakDays as number,
      totalDays: login.totalDays as number,
      lastReward:
        lastReward === null
          ? null
          : {
              gold: lastReward.gold as number,
              experience: lastReward.experience as number,
            },
    },
    stats: {
      races: stats.races as number,
      wins: stats.wins as number,
      podiums: stats.podiums as number,
      bestDrift: stats.bestDrift as number,
      totalDrift: stats.totalDrift as number,
      nearMisses: stats.nearMisses as number,
      cleanRaces: stats.cleanRaces as number,
      timeTrials: stats.timeTrials as number,
      careerWins: stats.careerWins as number,
      trackIds: stats.trackIds,
      modeIds: stats.modeIds as RaceModeId[],
      regionIds: stats.regionIds,
      weatherTypes: stats.weatherTypes as WeatherCondition[],
    },
    daily: parseTaskPeriod(parsed.daily),
    weekly: parseTaskPeriod(parsed.weekly),
    unlockedAchievements: unlockedAchievements as Record<string, string>,
    claimedRewardIds: parsed.claimedRewardIds,
    completedEventIds: parsed.completedEventIds,
    discoveredShortcutIds: isStringArray(parsed.discoveredShortcutIds)
      ? parsed.discoveredShortcutIds
      : [],
    races: parsed.races,
  };
}

async function persist(progress: PlayerProgress): Promise<void> {
  await AsyncStorage.setItem(PLAYER_PROGRESS_KEY, JSON.stringify(progress));
}

function syncTaskPeriods(progress: PlayerProgress, now: Date): boolean {
  let changed = false;
  const dailyKey = localDateKey(now);
  const weeklyKey = isoWeekKey(now);
  if (progress.daily.periodKey !== dailyKey) {
    progress.daily = createTaskPeriod(dailyKey);
    changed = true;
  }
  if (progress.weekly.periodKey !== weeklyKey) {
    progress.weekly = createTaskPeriod(weeklyKey);
    changed = true;
  }
  return changed;
}

export async function loadPlayerProgress(now = new Date()): Promise<PlayerProgress> {
  const raw = await AsyncStorage.getItem(PLAYER_PROGRESS_KEY);
  if (raw === null) {
    const initial = createInitialProgress(now);
    await persist(initial);
    return initial;
  }
  const progress = parsePlayerProgress(raw);
  if (syncTaskPeriods(progress, now)) await persist(progress);
  return progress;
}

function metricValue(metric: AchievementMetric, progress: PlayerProgress): number {
  const stats = progress.stats;
  switch (metric) {
    case "races": return stats.races;
    case "wins": return stats.wins;
    case "bestDrift": return stats.bestDrift;
    case "totalDrift": return stats.totalDrift;
    case "nearMisses": return stats.nearMisses;
    case "cleanRaces": return stats.cleanRaces;
    case "timeTrials": return stats.timeTrials;
    case "podiums": return stats.podiums;
    case "uniqueTracks": return stats.trackIds.length;
    case "uniqueModes": return stats.modeIds.length;
    case "uniqueRegions": return stats.regionIds.length;
    case "weatherTypes": return stats.weatherTypes.length;
    case "careerWins": return stats.careerWins;
    case "loginStreak": return progress.login.streakDays;
  }
}

function unlockNewAchievements(progress: PlayerProgress, now: Date): void {
  const unlockedAt = now.toISOString();
  for (const achievement of ACHIEVEMENTS) {
    if (
      !progress.unlockedAchievements[achievement.id] &&
      metricValue(achievement.metric, progress) >= achievement.target
    ) {
      progress.unlockedAchievements[achievement.id] = unlockedAt;
    }
  }
}

function challengeIncrement(
  metric: ChallengeMetric,
  input: RaceProgressInput,
): number {
  switch (metric) {
    case "races": return 1;
    case "wins": return input.won ? 1 : 0;
    case "drift": return Math.floor(input.driftScore);
    case "nearMisses": return input.nearMissCount;
    case "cleanRaces": return input.damage <= 10 ? 1 : 0;
    case "timeTrials": return input.modeId === "time-trial" && input.won ? 1 : 0;
    case "podiums": return input.position <= 3 ? 1 : 0;
  }
}

function advanceChallenges(
  period: PlayerProgress["daily"],
  type: "daily" | "weekly",
  input: RaceProgressInput,
): void {
  for (const challenge of getChallengeDefinitions(type, period.periodKey)) {
    if (challenge.modeId && challenge.modeId !== input.modeId) continue;
    if (challenge.weather && challenge.weather !== input.weather) continue;
    const increment = challengeIncrement(challenge.metric, input);
    if (increment <= 0) continue;
    period.progress[challenge.id] = Math.min(
      challenge.target,
      (period.progress[challenge.id] ?? 0) + increment,
    );
  }
}

function meetsEventCondition(
  event: SeasonalEventDefinition,
  input: RaceProgressInput,
): boolean {
  if (
    input.trackId !== event.trackId ||
    input.regionId !== event.regionId ||
    input.modeId !== event.modeId ||
    input.weather !== event.weather ||
    input.timeOfDay !== event.timeOfDay
  ) {
    return false;
  }
  if (event.condition === "win") return input.won;
  if (event.condition === "drift") return input.driftScore >= event.target;
  return input.nearMissCount >= event.target;
}

export async function recordRaceProgress(input: RaceProgressInput): Promise<PlayerProgress> {
  if (
    input.id.length < 1 ||
    input.id.length > 200 ||
    !REGION_TRACKS.some((route) => route.track.id === input.trackId && route.region.id === input.regionId) ||
    !REGION_CATALOG.some((region) => region.id === input.regionId) ||
    !RACE_MODE_IDS.includes(input.modeId) ||
    !WEATHER_OPTIONS.some((item) => item.id === input.weather) ||
    !TIME_OPTIONS.some((item) => item.id === input.timeOfDay) ||
    !Number.isFinite(input.raceTimeSeconds) ||
    input.raceTimeSeconds <= 0 ||
    (input.bestLapTimeSeconds !== null &&
      (!Number.isFinite(input.bestLapTimeSeconds) || input.bestLapTimeSeconds <= 0)) ||
    !Number.isFinite(input.driftScore) ||
    input.driftScore < 0 ||
    !Number.isFinite(input.damage) ||
    input.damage < 0 ||
    input.damage > 100 ||
    !Number.isSafeInteger(input.position) ||
    input.position < 1 ||
    !Number.isSafeInteger(input.participantCount) ||
    input.position > input.participantCount ||
    !Number.isSafeInteger(input.nearMissCount) ||
    input.nearMissCount < 0 ||
    (input.shortcutIdsUsed !== undefined &&
      (!Array.isArray(input.shortcutIdsUsed) ||
        input.shortcutIdsUsed.some(
          (id) => typeof id !== "string" ||
            !REGION_TRACKS.some((route) =>
              route.track.shortcuts.some((shortcut) => shortcut.id === id),
            ),
        )))
  ) {
    throw new Error("Yarış ilerleme verisi geçersiz.");
  }

  const now = new Date(input.playedAt ?? Date.now());
  if (!Number.isFinite(now.getTime())) throw new Error("Yarış tarihi geçersiz.");
  const progress = await loadPlayerProgress(now);
  if (progress.races.some((race) => race.id === input.id)) return progress;

  const record: RaceProgressRecord = { ...input, playedAt: now.toISOString() };
  progress.races = [record, ...progress.races].slice(0, MAX_RACE_HISTORY);
  progress.stats.races += 1;
  progress.stats.wins += input.won ? 1 : 0;
  progress.stats.podiums += input.position <= 3 ? 1 : 0;
  progress.stats.bestDrift = Math.max(progress.stats.bestDrift, Math.floor(input.driftScore));
  progress.stats.totalDrift += Math.floor(input.driftScore);
  progress.stats.nearMisses += input.nearMissCount;
  progress.stats.cleanRaces += input.damage <= 10 ? 1 : 0;
  progress.stats.timeTrials += input.modeId === "time-trial" && input.won ? 1 : 0;
  progress.stats.careerWins += input.careerEventId && input.won ? 1 : 0;
  progress.stats.trackIds = [...new Set([...progress.stats.trackIds, input.trackId])];
  progress.stats.modeIds = [...new Set([...progress.stats.modeIds, input.modeId])];
  progress.stats.regionIds = [...new Set([...progress.stats.regionIds, input.regionId])];
  progress.stats.weatherTypes = [...new Set([...progress.stats.weatherTypes, input.weather])];

  advanceChallenges(progress.daily, "daily", input);
  advanceChallenges(progress.weekly, "weekly", input);

  if (input.eventId) {
    const event = getActiveSeasonalEvent(now);
    if (
      input.eventId === event.periodId &&
      !progress.completedEventIds.includes(event.periodId) &&
      meetsEventCondition(event, input)
    ) {
      progress.completedEventIds.push(event.periodId);
    }
  }
  const newShortcutIds = [...new Set(input.shortcutIdsUsed ?? [])].filter(
    (id) => !progress.discoveredShortcutIds.includes(id),
  );
  for (const id of newShortcutIds) {
    await awardRaceRewardOnce(`shortcut:${id}`, { gold: 100, experience: 60 });
    progress.discoveredShortcutIds.push(id);
  }
  unlockNewAchievements(progress, now);
  await persist(progress);
  return progress;
}

export async function recordDailyLogin(now = new Date()): Promise<PlayerProgress> {
  const progress = await loadPlayerProgress(now);
  const today = localDateKey(now);
  if (progress.login.lastLoginDate === today) return progress;

  const yesterdayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterday = localDateKey(yesterdayDate);
  const streakDays =
    progress.login.lastLoginDate === yesterday ? progress.login.streakDays + 1 : 1;
  const reward = {
    gold: 50 + Math.min(streakDays - 1, 6) * 25,
    experience: 25 + Math.min(streakDays - 1, 6) * 15,
  };

  await awardRaceRewardOnce(`login:${today}`, reward);
  progress.login = {
    lastLoginDate: today,
    streakDays,
    totalDays: progress.login.totalDays + 1,
    lastReward: reward,
  };
  unlockNewAchievements(progress, now);
  await persist(progress);
  return progress;
}

function findChallenge(
  progress: PlayerProgress,
  kind: "daily" | "weekly",
  id: string,
): ChallengeDefinition | null {
  const period = kind === "daily" ? progress.daily : progress.weekly;
  return (
    getChallengeDefinitions(kind, period.periodKey).find((challenge) => challenge.id === id) ?? null
  );
}

export function getClaimableSeasonalEvents(
  progress: PlayerProgress,
): ReturnType<typeof getActiveSeasonalEvent>[] {
  return progress.completedEventIds
    .filter((periodId) => !progress.claimedRewardIds.includes(`event:${periodId}`))
    .map(getProgressEventByPeriodId)
    .filter((event): event is ReturnType<typeof getActiveSeasonalEvent> => event !== null);
}

export async function claimProgressReward(
  kind: ProgressRewardKind,
  id: string,
): Promise<{ progress: PlayerProgress; reward: AwardedRaceReward | null }> {
  const progress = await loadPlayerProgress();
  let reward: { gold: number; experience: number } | null = null;
  let receiptId: string;

  if (kind === "daily" || kind === "weekly") {
    const period = kind === "daily" ? progress.daily : progress.weekly;
    const challenge = findChallenge(progress, kind, id);
    if (!challenge || (period.progress[id] ?? 0) < challenge.target) {
      throw new Error("Görev henüz tamamlanmadı.");
    }
    receiptId = `challenge:${id}`;
    reward = challenge.reward;
    if (period.claimedRewardIds.includes(id)) return { progress, reward: null };
  } else if (kind === "achievement") {
    const achievement = ACHIEVEMENTS.find((item) => item.id === id);
    if (!achievement || !progress.unlockedAchievements[id]) {
      throw new Error("Başarım henüz açılmadı.");
    }
    receiptId = `achievement:${id}`;
    reward = achievement.reward;
  } else {
    const event = getProgressEventByPeriodId(id);
    if (!event || !progress.completedEventIds.includes(id)) {
      throw new Error("Etkinlik henüz tamamlanmadı.");
    }
    receiptId = `event:${id}`;
    reward = event.reward;
  }

  if (progress.claimedRewardIds.includes(receiptId)) return { progress, reward: null };
  const awarded = await awardRaceRewardOnce(receiptId, reward);
  progress.claimedRewardIds.push(receiptId);
  if (kind === "daily" || kind === "weekly") {
    const period = kind === "daily" ? progress.daily : progress.weekly;
    if (!period.claimedRewardIds.includes(id)) period.claimedRewardIds.push(id);
  }
  await persist(progress);
  return { progress, reward: awarded };
}

export function getAchievementProgress(
  achievementMetric: AchievementMetric,
  progress: PlayerProgress,
): number {
  return metricValue(achievementMetric, progress);
}

