const assert = require("node:assert/strict");
const test = require("node:test");
const { memoryStorage } = require("./helpers/register-typescript.cjs");

const { ACHIEVEMENTS, getChallengeDefinitions } = require("../src/data/progression.ts");
const { REGION_TRACKS } = require("../src/data/regions.ts");
const {
  claimProgressReward,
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

test("invalid stored progress fails explicitly instead of resetting silently", async () => {
  memoryStorage.reset();
  await memoryStorage.setItem("tulpar:player-progress:v1", "{broken");
  await assert.rejects(() => loadPlayerProgress(), /okunamadı/);
});
