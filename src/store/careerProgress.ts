import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  CAREER_EVENTS,
  isCareerEventUnlocked,
  type CareerEvent,
} from "../data/career";

const CAREER_PROGRESS_KEY = "tulpar:career:progress:v1";
const CAREER_STARS_KEY = "tulpar:career:stars:v1";
const CAREER_INTRO_KEY = "tulpar:career:story-intro:v1";
const CAREER_PROGRESS_VERSION = 2;
const EVENT_IDS = new Set(CAREER_EVENTS.map((event) => event.id));

export type CareerProgress = {
  schemaVersion: 2;
  completedEventIds: string[];
  stars: number;
  bestTimesSeconds: Record<string, number>;
};

export type CareerResultSave = {
  progress: CareerProgress;
  event: CareerEvent;
  newlyCompleted: boolean;
  starsAwarded: number;
};

function parseStars(value: string | null): number {
  if (value === null) return 0;
  const stars = Number(value);
  if (!Number.isSafeInteger(stars) || stars < 0) {
    throw new Error("Kayıtlı kariyer yıldızları geçersiz.");
  }
  return stars;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function includeLegacyPrerequisites(eventIds: readonly string[]): string[] {
  const completed = new Set(eventIds);
  let changed = true;
  while (changed) {
    const previousSize = completed.size;
    for (const eventId of completed) {
      const event = CAREER_EVENTS.find((item) => item.id === eventId);
      if (event?.dependsOnEventId) completed.add(event.dependsOnEventId);
    }
    changed = completed.size !== previousSize;
  }
  return CAREER_EVENTS.filter((event) => completed.has(event.id)).map((event) => event.id);
}

function parseProgress(value: string, legacyStars: string | null): CareerProgress {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error("Kayıtlı kariyer ilerlemesi okunamadı.");
  }
  if (!isRecord(parsed)) throw new Error("Kayıtlı kariyer ilerlemesi geçersiz.");

  const completed = parsed.completedEventIds;
  const stars = parsed.stars;
  const bestTimes = parsed.bestTimesSeconds;
  const schemaVersion = parsed.schemaVersion;
  if (
    (schemaVersion !== undefined && schemaVersion !== CAREER_PROGRESS_VERSION) ||
    !Array.isArray(completed) ||
    completed.some((id) => typeof id !== "string" || !EVENT_IDS.has(id)) ||
    new Set(completed).size !== completed.length ||
    !Number.isSafeInteger(stars) ||
    (stars as number) < 0 ||
    !isRecord(bestTimes)
  ) {
    throw new Error("Kayıtlı kariyer ilerlemesi geçersiz.");
  }

  const rawCompletedEventIds = completed as string[];
  const completedEventIds =
    schemaVersion === undefined
      ? includeLegacyPrerequisites(rawCompletedEventIds)
      : rawCompletedEventIds;
  for (const eventId of completedEventIds) {
    const event = CAREER_EVENTS.find((item) => item.id === eventId)!;
    if (!isCareerEventUnlocked(event, completedEventIds)) {
      throw new Error("Kayıtlı kariyer sıralaması geçersiz.");
    }
  }

  const bestTimesSeconds: Record<string, number> = {};
  for (const [eventId, time] of Object.entries(bestTimes)) {
    if (
      !EVENT_IDS.has(eventId) ||
      typeof time !== "number" ||
      !Number.isFinite(time) ||
      time <= 0
    ) {
      throw new Error("Kayıtlı kariyer süreleri geçersiz.");
    }
    bestTimesSeconds[eventId] = time;
  }

  const earnedStars = CAREER_EVENTS.reduce(
    (total, event) => total + (completedEventIds.includes(event.id) ? event.rewardStars : 0),
    0,
  );
  return {
    schemaVersion: CAREER_PROGRESS_VERSION,
    completedEventIds,
    stars: Math.max(stars as number, parseStars(legacyStars), earnedStars),
    bestTimesSeconds,
  };
}

export async function loadCareerProgress(): Promise<CareerProgress> {
  const entries = await AsyncStorage.multiGet([
    CAREER_PROGRESS_KEY,
    CAREER_STARS_KEY,
  ]);
  const storedProgress = entries[0]?.[1] ?? null;
  const storedStars = entries[1]?.[1] ?? null;
  if (storedProgress === null) {
    return {
      schemaVersion: CAREER_PROGRESS_VERSION,
      completedEventIds: [],
      stars: parseStars(storedStars),
      bestTimesSeconds: {},
    };
  }
  const progress = parseProgress(storedProgress, storedStars);
  const normalizedProgress = JSON.stringify(progress);
  if (normalizedProgress !== storedProgress) {
    await AsyncStorage.multiSet([
      [CAREER_PROGRESS_KEY, normalizedProgress],
      [CAREER_STARS_KEY, String(progress.stars)],
    ]);
  }
  return progress;
}

export async function loadCareerIntroSeen(): Promise<boolean> {
  const value = await AsyncStorage.getItem(CAREER_INTRO_KEY);
  if (value === null) return false;
  if (value !== "seen") throw new Error("Kariyer hikâye kaydı geçersiz.");
  return true;
}

export async function saveCareerIntroSeen(): Promise<void> {
  await AsyncStorage.setItem(CAREER_INTRO_KEY, "seen");
}

export async function saveCareerResult(
  eventId: string,
  won: boolean,
  raceTimeSeconds: number,
): Promise<CareerResultSave> {
  const event = CAREER_EVENTS.find((item) => item.id === eventId);
  if (!event) throw new Error(`Bilinmeyen kariyer etkinliği: ${eventId}`);
  if (!Number.isFinite(raceTimeSeconds) || raceTimeSeconds <= 0) {
    throw new Error("Yarış süresi kaydedilemedi.");
  }

  const progress = await loadCareerProgress();
  if (
    !progress.completedEventIds.includes(eventId) &&
    !isCareerEventUnlocked(event, progress.completedEventIds)
  ) {
    throw new Error("Kariyer etkinliği henüz açılmadı.");
  }

  const previousBest = progress.bestTimesSeconds[eventId];
  if (previousBest === undefined || raceTimeSeconds < previousBest) {
    progress.bestTimesSeconds[eventId] = raceTimeSeconds;
  }

  const newlyCompleted = won && !progress.completedEventIds.includes(eventId);
  const starsAwarded = newlyCompleted ? event.rewardStars : 0;
  if (newlyCompleted) {
    progress.completedEventIds.push(eventId);
    progress.stars += starsAwarded;
  }

  await AsyncStorage.multiSet([
    [CAREER_PROGRESS_KEY, JSON.stringify(progress)],
    [CAREER_STARS_KEY, String(progress.stars)],
  ]);
  return { progress, event, newlyCompleted, starsAwarded };
}
