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
