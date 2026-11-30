const assert = require("node:assert/strict");
const test = require("node:test");
const { memoryStorage } = require("./helpers/register-typescript.cjs");

const {
  ACHIEVEMENTS,
  getActiveSeasonalEvent,
  getChallengeDefinitions,
  getProgressEventByPeriodId,
} = require("../src/data/progression.ts");
const { REGION_TRACKS } = require("../src/data/regions.ts");
const {
  claimProgressReward,
  getClaimableSeasonalEvents,
  loadPlayerProgress,
  recordDailyLogin,
  recordRaceProgress,
} = require("../src/store/playerProgress.ts");

test("daily and weekly task sets are three items and stable for their period", () => {
  assert.equal(getChallengeDefinitions("daily", "2026-11-30").length, 3);
  assert.equal(getChallengeDefinitions("weekly", "2026-W49").length, 3);
  assert.deepEqual(
    getChallengeDefinitions("daily", "2026-11-30"),
    getChallengeDefinitions("daily", "2026-11-30"),
  );
  assert.ok(ACHIEVEMENTS.length >= 50);
});

test("calendar events cover holidays, national days, and the local midnight window", () => {
  const holidayStart = getActiveSeasonalEvent(new Date(2027, 2, 9, 12));
  const holidayEnd = getActiveSeasonalEvent(new Date(2027, 2, 11, 12));
  assert.equal(holidayStart.kind, "bayram");
  assert.equal(holidayStart.periodId, holidayEnd.periodId);
  assert.equal(holidayStart.decoration, "bayram");

  const republicDay = getActiveSeasonalEvent(new Date(2026, 9, 29, 12));
  const victoryDay = getActiveSeasonalEvent(new Date(2026, 7, 30, 12));
  assert.equal(republicDay.kind, "national");
  assert.equal(republicDay.decoration, "national");
  assert.equal(victoryDay.kind, "national");
  assert.equal(victoryDay.decoration, "national");

  const lateNight = getActiveSeasonalEvent(new Date(2026, 10, 30, 23, 30));
  const afterMidnight = getActiveSeasonalEvent(new Date(2026, 11, 1, 1, 30));
  assert.equal(lateNight.kind, "midnight");
  assert.equal(lateNight.periodId, afterMidnight.periodId);
  assert.equal(getActiveSeasonalEvent(new Date(2026, 11, 1, 2, 1)).kind, "seasonal");
  assert.equal(getProgressEventByPeriodId(lateNight.periodId)?.title, "Gece Yarısı Yarışı");
});

test("daily login reward is idempotent and consecutive dates extend the streak", async () => {
  memoryStorage.reset();
  const firstDay = new Date(2026, 0, 1, 12);
  const first = await recordDailyLogin(firstDay);
  const balanceAfterFirst = JSON.parse(
    await memoryStorage.getItem("tulpar:garage:progress:v1"),
  );
  assert.equal(first.login.streakDays, 1);
  assert.equal(balanceAfterFirst.gold, first.login.lastReward.gold);

  const repeated = await recordDailyLogin(firstDay);
  const balanceAfterRepeat = JSON.parse(
    await memoryStorage.getItem("tulpar:garage:progress:v1"),
  );
  assert.equal(repeated.login.totalDays, 1);
  assert.equal(balanceAfterRepeat.gold, balanceAfterFirst.gold);

  const nextDay = await recordDailyLogin(new Date(2026, 0, 2, 12));
  assert.equal(nextDay.login.streakDays, 2);
});

test("race results update local stats once and can claim an event reward once", async () => {
  memoryStorage.reset();
  const route = REGION_TRACKS[0];
  assert.ok(route);
  const playedAt = new Date(2026, 0, 10, 12).toISOString();
  const input = {
    id: "unit-race-1",
    trackId: route.track.id,
    regionId: route.region.id,
    modeId: "classic",
    weather: "clear",
    timeOfDay: "day",
    won: true,
    raceTimeSeconds: 90,
    bestLapTimeSeconds: 40,
    driftScore: 1_200,
    damage: 4,
    position: 1,
    participantCount: 8,
    nearMissCount: 2,
    careerEventId: null,
    eventId: null,
    playedAt,
  };

  const saved = await recordRaceProgress(input);
  assert.equal(saved.stats.races, 1);
  assert.equal(saved.stats.wins, 1);
  assert.equal(saved.stats.podiums, 1);
  assert.ok(saved.stats.nearMisses >= 2);
  assert.ok(Object.values(saved.daily.progress).some((value) => value > 0));

  const duplicate = await recordRaceProgress(input);
  assert.equal(duplicate.stats.races, 1);
  assert.equal(duplicate.races.length, 1);

  const progress = await loadPlayerProgress();
  assert.ok(progress.unlockedAchievements["races-1"]);
});

test("a date event can be completed and its reward claimed only once", async () => {
  memoryStorage.reset();
  const event = getActiveSeasonalEvent(new Date(2027, 2, 10, 12));
  const saved = await recordRaceProgress({
    id: "calendar-race-1",
    trackId: event.trackId,
    regionId: event.regionId,
    modeId: event.modeId,
    weather: event.weather,
    timeOfDay: event.timeOfDay,
    won: true,
    raceTimeSeconds: 90,
    bestLapTimeSeconds: 40,
    driftScore: 0,
    damage: 2,
    position: 1,
    participantCount: 1,
    nearMissCount: 0,
    careerEventId: null,
    eventId: event.periodId,
    playedAt: new Date(2027, 2, 10, 12).toISOString(),
  });
  assert.ok(saved.completedEventIds.includes(event.periodId));
  assert.ok(getClaimableSeasonalEvents(saved).some((item) => item.periodId === event.periodId));

  const first = await claimProgressReward("event", event.periodId);
  const second = await claimProgressReward("event", event.periodId);
  assert.ok(first.reward);
  assert.equal(second.reward, null);
});

test("shortcut discoveries persist and award first-discovery gold once", async () => {
  memoryStorage.reset();
  const route = REGION_TRACKS[0];
  assert.ok(route);
  const shortcut = route.track.shortcuts[0];
  assert.ok(shortcut);
  const input = {
    id: "shortcut-race-1",
    trackId: route.track.id,
    regionId: route.region.id,
    modeId: "classic",
    weather: "clear",
    timeOfDay: "day",
    won: true,
    raceTimeSeconds: 90,
    bestLapTimeSeconds: 40,
    driftScore: 0,
    damage: 0,
    position: 1,
    participantCount: 8,
    nearMissCount: 0,
    careerEventId: null,
    eventId: null,
    shortcutIdsUsed: [shortcut.id],
    playedAt: new Date(2026, 10, 30, 12).toISOString(),
  };

  const first = await recordRaceProgress(input);
  assert.ok(first.discoveredShortcutIds.includes(shortcut.id));
  const savedGarage = JSON.parse(
    await memoryStorage.getItem("tulpar:garage:progress:v1"),
  );
  assert.equal(savedGarage.gold, 100);
  const duplicate = await recordRaceProgress({ ...input, id: "shortcut-race-2" });
  const garageAfterRepeat = JSON.parse(
    await memoryStorage.getItem("tulpar:garage:progress:v1"),
  );
  assert.ok(duplicate.discoveredShortcutIds.includes(shortcut.id));
  assert.equal(garageAfterRepeat.gold, 100);
});

test("invalid stored progress fails explicitly instead of resetting silently", async () => {
  memoryStorage.reset();
  await memoryStorage.setItem("tulpar:player-progress:v1", "{broken");
  await assert.rejects(() => loadPlayerProgress(), /okunamadı/);
});
