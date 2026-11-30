import AsyncStorage from "@react-native-async-storage/async-storage";
import type { GhostSample, TimeTrialRecord } from "../game/modes/raceModeEngine";

function timeTrialKey(trackId: string): string {
  if (!/^[a-z0-9-]+$/i.test(trackId)) {
    throw new Error("Zamana karşı kaydı için pist kimliği geçersiz.");
  }
  return `tulpar:time-trial:v1:${trackId}`;
}

function isGhostSample(value: unknown): value is GhostSample {
  if (!value || typeof value !== "object") return false;
  const sample = value as Partial<GhostSample>;
  return (
    Number.isFinite(sample.timeSeconds) &&
    Number.isFinite(sample.distance) &&
    Number.isFinite(sample.lateralOffset)
  );
}

function parseTimeTrialRecord(value: string): TimeTrialRecord {
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Zamana karşı kaydı okunamadı.");
  }
  const record = parsed as Partial<TimeTrialRecord>;
  if (
    !Number.isFinite(record.timeSeconds) ||
    !Array.isArray(record.samples) ||
    record.samples.length < 2 ||
    record.samples.length > 2_000 ||
    !record.samples.every(isGhostSample)
  ) {
    throw new Error("Zamana karşı hayalet kaydı geçersiz.");
  }
  for (let index = 1; index < record.samples.length; index += 1) {
    if (record.samples[index]!.timeSeconds < record.samples[index - 1]!.timeSeconds) {
      throw new Error("Zamana karşı hayalet sıralaması geçersiz.");
    }
  }
  return { timeSeconds: record.timeSeconds!, samples: record.samples };
}

export async function loadTimeTrialRecord(trackId: string): Promise<TimeTrialRecord | null> {
  const stored = await AsyncStorage.getItem(timeTrialKey(trackId));
  return stored === null ? null : parseTimeTrialRecord(stored);
}

export async function saveTimeTrialRecord(
  trackId: string,
  record: TimeTrialRecord,
): Promise<boolean> {
  if (
    !Number.isFinite(record.timeSeconds) ||
    record.timeSeconds <= 0 ||
    record.samples.length < 2 ||
    record.samples.length > 2_000 ||
    !record.samples.every(isGhostSample)
  ) {
    throw new Error("Yeni hayalet tur kaydı geçersiz.");
  }
  const current = await loadTimeTrialRecord(trackId);
  if (current && current.timeSeconds <= record.timeSeconds) return false;
  await AsyncStorage.setItem(timeTrialKey(trackId), JSON.stringify(record));
  return true;
}
