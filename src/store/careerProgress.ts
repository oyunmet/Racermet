import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  CAREER_EVENTS,
  isCareerEventUnlocked,
  type CareerEvent,
} from "../data/career";

const CAREER_PROGRESS_KEY = "tulpar:career:progress:v1";
const CAREER_STARS_KEY = "tulpar:career:stars:v1";
const EVENT_IDS = new Set(CAREER_EVENTS.map((event) => event.id));

export type CareerProgress = {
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
  if (
    !Array.isArray(completed) ||
    completed.some((id) => typeof id !== "string" || !EVENT_IDS.has(id)) ||
    new Set(completed).size !== completed.length ||
    !Number.isSafeInteger(stars) ||
    (stars as number) < 0 ||
    !isRecord(bestTimes)
  ) {
    throw new Error("Kayıtlı kariyer ilerlemesi geçersiz.");
  }

  const completedEventIds = completed as string[];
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

  return {
    completedEventIds,
    stars: Math.max(stars as number, parseStars(legacyStars)),
    bestTimesSeconds,
  };
}

export async function loadCareerProgress(): Promise<CareerProgress> {
  const [storedProgress, storedStars] = await AsyncStorage.multiGet([
    CAREER_PROGRESS_KEY,
    CAREER_STARS_KEY,
  ]).then((entries) => entries.map(([, value]) => value));
  if (storedProgress === null) {
    return {
      completedEventIds: [],
      stars: parseStars(storedStars),
      bestTimesSeconds: {},
    };
  }
  return parseProgress(storedProgress, storedStars);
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
