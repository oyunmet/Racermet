const assert = require("node:assert/strict");
const test = require("node:test");
const { memoryStorage } = require("./helpers/register-typescript.cjs");

const { calculateRaceReward, getDriverRank } = require("../src/data/economy.ts");
const { CAREER_EVENTS } = require("../src/data/career.ts");
const {
  loadCareerProgress,
  saveCareerResult,
} = require("../src/store/careerProgress.ts");

test("driver rank changes at each documented experience threshold", () => {
  assert.equal(getDriverRank(0).title, "Çırak");
  assert.equal(getDriverRank(349).title, "Çırak");
  assert.equal(getDriverRank(350).title, "Usta");
  assert.equal(getDriverRank(900).title, "Sokak Yıldızı");
  assert.equal(getDriverRank(1_800).title, "Şampiyon");
  assert.equal(getDriverRank(3_200).title, "Efsane");
  assert.throws(() => getDriverRank(-1), /deneyim/);
});

test("race reward includes placement, drift and clean-run bonuses", () => {
  assert.deepEqual(
    calculateRaceReward({
      won: true,
      driftScore: 2_000,
      damage: 5,
      position: 1,
      participantCount: 8,
    }),
    { gold: 360, experience: 292 },
  );
  assert.throws(
    () =>
      calculateRaceReward({
        won: false,
        driftScore: -1,
        damage: 0,
        position: 1,
        participantCount: 8,
      }),
    /geçersiz/,
  );
});

test("career result saves stars once while keeping a faster replay", async () => {
  memoryStorage.reset();
  const firstEvent = CAREER_EVENTS[0];
  assert.ok(firstEvent);

  const first = await saveCareerResult(firstEvent.id, true, 120);
  assert.equal(first.newlyCompleted, true);
  assert.equal(first.starsAwarded, firstEvent.rewardStars);

  const replay = await saveCareerResult(firstEvent.id, false, 118);
  assert.equal(replay.newlyCompleted, false);
  assert.equal(replay.starsAwarded, 0);
  assert.equal(replay.progress.bestTimesSeconds[firstEvent.id], 118);
  assert.equal(replay.progress.stars, first.progress.stars);
});

test("legacy career saves restore prerequisites and earned stars", async () => {
  memoryStorage.reset();
  const legacyBoss = CAREER_EVENTS.find((event) => event.type === "boss");
  assert.ok(legacyBoss);
  await memoryStorage.setItem(
    "tulpar:career:progress:v1",
    JSON.stringify({
      completedEventIds: [legacyBoss.id],
      stars: 0,
      bestTimesSeconds: { [legacyBoss.id]: 95 },
    }),
  );

  const migrated = await loadCareerProgress();
  assert.ok(migrated.completedEventIds.includes(legacyBoss.id));
  assert.ok(migrated.completedEventIds.length > 1);
  assert.ok(migrated.stars >= legacyBoss.rewardStars);
  assert.equal(migrated.schemaVersion, 2);
});
