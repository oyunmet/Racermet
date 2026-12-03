const assert = require("node:assert/strict");
const test = require("node:test");
require("./helpers/register-typescript.cjs");

const { ISTANBUL_BOGAZ_GECESI } = require("../src/game/track/istanbulBogazGecesi.ts");
const {
  createRaceField,
  getPlayerRaceGap,
  getPlayerRacePosition,
  stepRaceField,
} = require("../src/game/ai/raceField.ts");
const { createDriveControls, createVehicleMotion } = require("../src/game/vehicleMotion.ts");
const { AI_RACERS } = require("../src/data/aiRacers.ts");
const {
  PLAYER_GRID_DISTANCE_M,
  PLAYER_GRID_LATERAL_OFFSET_M,
  RACE_GRID_COLUMN_OFFSET_M,
  RACE_GRID_ROW_SPACING_M,
  createInitialTrackMotion,
} = require("../src/game/track/raceStart.ts");

test("race field advances AI and traffic without invalid values", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const field = createRaceField();
  const player = createVehicleMotion();

  for (let index = 0; index < 60; index += 1) {
    stepRaceField(field, track, player, 1 / 60, createDriveControls());
  }

  assert.equal(field.racers.length, 7);
  assert.equal(field.traffic.length, 3);
  assert.ok(field.racers.every((racer) => Number.isFinite(racer.distance) && racer.speedMps > 0));
  assert.ok(field.traffic.every((vehicle) => Number.isFinite(vehicle.distance)));
  assert.ok(getPlayerRacePosition(player, field) >= 1);
  assert.ok(getPlayerRacePosition(player, field) <= 8);
});

test("the seven named AI racers have unique car models, colors, and numbers", () => {
  assert.equal(AI_RACERS.length, 7);
  assert.equal(new Set(AI_RACERS.map((racer) => racer.modelId)).size, 7);
  assert.equal(new Set(AI_RACERS.map((racer) => racer.name)).size, 7);
  assert.equal(new Set(AI_RACERS.map((racer) => racer.color)).size, 7);
  assert.deepEqual(
    AI_RACERS.map((racer) => racer.number).sort((a, b) => a - b),
    [1, 2, 3, 4, 5, 6, 7],
  );
});

test("the seven AI cars and player occupy a matching four-row starting grid", () => {
  const field = createRaceField(AI_RACERS, { trafficCount: 0 });
  const player = createInitialTrackMotion({}, ISTANBUL_BOGAZ_GECESI);

  assert.equal(field.racers.length + 1, 8);
  field.racers.forEach((racer, index) => {
    const row = Math.floor(index / 2);
    const side = index % 2 === 0 ? -1 : 1;
    assert.equal(racer.distance, -RACE_GRID_ROW_SPACING_M * (row + 1));
    assert.equal(racer.lateralOffset, side * RACE_GRID_COLUMN_OFFSET_M);
    assert.equal(racer.speedMps, 0);
    assert.equal(racer.finished, false);
  });
  assert.equal(player.distanceAlongTrack, PLAYER_GRID_DISTANCE_M);
  assert.equal(player.lateralOffset, PLAYER_GRID_LATERAL_OFFSET_M);
  assert.ok(Math.abs(player.distanceAlongTrack - field.racers.at(-1).distance) < 1);
});

test("aggressive racers move out of lane to pass a slower car", () => {
  const field = createRaceField(AI_RACERS, { racerCount: 2, trafficCount: 0 });
  const aggressive = field.racers[0];
  const slower = field.racers[1];
  const player = createVehicleMotion();
  assert.ok(aggressive && slower);

  aggressive.distance = 100;
  aggressive.speedMps = 20;
  aggressive.preferredLane = 1;
  aggressive.lateralOffset = RACE_GRID_COLUMN_OFFSET_M;
  slower.distance = 111;
  slower.speedMps = 10;
  slower.lateralOffset = RACE_GRID_COLUMN_OFFSET_M;
  player.distanceAlongTrack = -200;

  for (let index = 0; index < 30; index += 1) {
    stepRaceField(field, ISTANBUL_BOGAZ_GECESI, player, 1 / 60);
  }

  assert.ok(aggressive.targetLateralOffset > RACE_GRID_COLUMN_OFFSET_M);
  assert.ok(aggressive.skidStrength > 0.34);
  assert.ok(aggressive.skidMarks.some((mark) => mark.remainingSeconds > 0));
});

test("overlapping AI cars exchange a collision pulse and separate", () => {
  const field = createRaceField(AI_RACERS, { racerCount: 2, trafficCount: 0 });
  const [left, right] = field.racers;
  const player = createVehicleMotion();
  assert.ok(left && right);
  left.distance = 100;
  right.distance = 100.1;
  left.speedMps = 20;
  right.speedMps = 20;
  left.lateralOffset = 0;
  right.lateralOffset = 0.2;
  left.preferredLane = 1;
  right.preferredLane = 1;
  player.distanceAlongTrack = -200;

  stepRaceField(field, ISTANBUL_BOGAZ_GECESI, player, 1 / 60);

  assert.ok(left.collisionPulseSeconds > 0);
  assert.ok(right.collisionPulseSeconds > 0);
  assert.ok(left.speedMps < 20);
  assert.ok(right.speedMps < 20);
  assert.ok(Math.abs(left.lateralOffset - right.lateralOffset) > 0.2);
});

test("a player contact slows and visibly unsettles the AI car", () => {
  const field = createRaceField(AI_RACERS, { racerCount: 1, trafficCount: 0 });
  const racer = field.racers[0];
  const player = createVehicleMotion();
  assert.ok(racer);
  player.distanceAlongTrack = 100;
  player.lateralOffset = 0;
  player.speedMps = 24;
  racer.distance = 100.5;
  racer.lateralOffset = 0;
  racer.speedMps = 12;

  stepRaceField(field, ISTANBUL_BOGAZ_GECESI, player, 1 / 60);

  assert.ok(player.collisionCooldown > 0);
  assert.ok(racer.speedMps < 12);
  assert.ok(racer.collisionPulseSeconds > 0);
  assert.ok(racer.skidStrength > 0);
});

test("HUD race gap identifies the car ahead or the player's lead", () => {
  const field = createRaceField();
  const player = createVehicleMotion();
  const firstRacer = field.racers[0];
  assert.ok(firstRacer);
  firstRacer.distance = 112;
  firstRacer.speedMps = 20;
  player.distanceAlongTrack = 100;
  player.speedMps = 20;

  assert.deepEqual(getPlayerRaceGap(player, field), {
    racerName: firstRacer.name,
    seconds: 0.6,
    kind: "to-ahead",
  });

  player.distanceAlongTrack = 130;
  const lead = getPlayerRaceGap(player, field);
  assert.equal(lead?.kind, "lead-over");
  assert.equal(lead?.racerName, firstRacer.name);
});

test("a close traffic pass sets one near-miss boost", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const field = createRaceField([], { racerCount: 0, trafficCount: 1 });
  const player = createVehicleMotion();
  const controls = createDriveControls();
  const traffic = field.traffic[0];
  assert.ok(traffic);

  player.speedMps = 20;
  player.distanceAlongTrack = 100;
  player.lateralOffset = 0;
  traffic.distance = 105;
  traffic.speedMps = 10;
  traffic.cruiseSpeedMps = 10;
  traffic.lateralOffset = 2.5;
  traffic.targetLateralOffset = 2.5;

  stepRaceField(field, track, player, 1 / 60, controls);

  assert.equal(controls.nearMissBoost, 1);
  assert.ok(field.nearMissPulseSeconds > 0);
  assert.ok(field.nearMissCooldownSeconds > 0);
});
