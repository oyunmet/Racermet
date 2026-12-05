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
const { stepVehicleMotion } = require("../src/game/physics/arcadePhysics.ts");
const { AI_RACERS } = require("../src/data/aiRacers.ts");
const { VEHICLES } = require("../src/data/vehicles.ts");
const { getRaceMode } = require("../src/data/raceModes.ts");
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

test("the player fills the next two-wide grid slot for every race size", () => {
  for (const racerCount of [0, 1, 2, 3, 5, 7]) {
    const field = createRaceField(AI_RACERS, { racerCount, trafficCount: 0 });
    const player = createInitialTrackMotion({}, ISTANBUL_BOGAZ_GECESI, racerCount);
    const row = Math.floor(racerCount / 2);
    const side = racerCount % 2 === 0 ? -1 : 1;

    assert.equal(player.distanceAlongTrack, -RACE_GRID_ROW_SPACING_M * (row + 1));
    assert.equal(player.lateralOffset, side * RACE_GRID_COLUMN_OFFSET_M);
    assert.equal(getPlayerRacePosition(player, field), racerCount + 1);
    field.racers.forEach((racer, index) => {
      assert.equal(racer.distance, -RACE_GRID_ROW_SPACING_M * (Math.floor(index / 2) + 1));
      assert.equal(
        racer.lateralOffset,
        (index % 2 === 0 ? -1 : 1) * RACE_GRID_COLUMN_OFFSET_M,
      );
    });
  }
});

test("classic Istanbul race lets the starter Tulpar reach sixth gear without a launch pileup", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const mode = getRaceMode("classic");
  const player = createInitialTrackMotion(VEHICLES[0], track, mode.racerCount);
  const field = createRaceField(AI_RACERS, {
    racerCount: mode.racerCount,
    trafficCount: mode.trafficCount,
  });
  const controls = createDriveControls();
  controls.throttle = true;

  for (let index = 0; index < 10 * 60; index += 1) {
    stepVehicleMotion(player, controls, 1 / 60, track);
    stepRaceField(field, track, player, 1 / 60, controls);
  }

  assert.ok(player.speedMps * 3.6 >= 150, `${(player.speedMps * 3.6).toFixed(1)} km/h`);
  assert.equal(player.gear, 6);
  assert.ok(player.damage < 10, `${player.damage.toFixed(1)}% damage`);
  assert.equal(field.racers.length, mode.racerCount);
  assert.ok(field.racers.every((racer) => racer.speedMps > 0));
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

test("starting-grid race gap skips a car in the same row", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const field = createRaceField(AI_RACERS, { racerCount: 7, trafficCount: 0 });
  const player = createInitialTrackMotion({}, track, 7);
  field.trackLength = track.length;
  field.checkpointDistances = track.checkpoints.map(({ distance }) => distance);

  assert.equal(getPlayerRacePosition(player, field), 8);
  const gap = getPlayerRaceGap(player, field);
  assert.ok(gap);
  assert.ok(gap.seconds > 0);
  assert.notEqual(gap.racerName, field.racers[6]?.name);
});

test("race-gap target stays stable until a new opponent is clearly closer", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const field = createRaceField(AI_RACERS, { racerCount: 2, trafficCount: 0 });
  const player = createVehicleMotion();
  const [previousTarget, closerRacer] = field.racers;
  assert.ok(previousTarget && closerRacer);
  field.trackLength = track.length;
  field.checkpointDistances = track.checkpoints.map(({ distance }) => distance);
  player.startLineCrossed = true;
  player.distanceAlongTrack = 100;
  player.speedMps = 20;
  previousTarget.distance = 115;
  previousTarget.speedMps = 20;
  closerRacer.distance = 113;
  closerRacer.speedMps = 20;
  field.playerGapRacerId = previousTarget.id;
  field.playerGapKind = "to-ahead";

  assert.equal(getPlayerRaceGap(player, field)?.racerName, previousTarget.name);

  closerRacer.distance = 109;
  assert.equal(getPlayerRaceGap(player, field)?.racerName, closerRacer.name);
});

test("standings use lap, checkpoint, and track progress with position hysteresis", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const field = createRaceField(AI_RACERS, { racerCount: 1, trafficCount: 0 });
  const player = createVehicleMotion();
  const racer = field.racers[0];
  assert.ok(racer);
  field.trackLength = track.length;
  field.checkpointDistances = track.checkpoints.map(({ distance }) => distance);

  player.startLineCrossed = true;
  player.lapsCompleted = 1;
  player.checkpointIndex = 1;
  player.distanceAlongTrack = track.length + track.checkpoints[0].distance + 10;
  racer.distance = player.distanceAlongTrack + 1;
  assert.equal(getPlayerRacePosition(player, field), 2);

  racer.distance = player.distanceAlongTrack - 4;
  assert.equal(getPlayerRacePosition(player, field), 1);

  racer.distance = player.distanceAlongTrack + 1;
  assert.equal(getPlayerRacePosition(player, field), 1);
  racer.distance = player.distanceAlongTrack + 4;
  assert.equal(getPlayerRacePosition(player, field), 2);
});

test("invalid participant positions never produce invalid standings or gaps", () => {
  const field = createRaceField(AI_RACERS, { racerCount: 1, trafficCount: 0 });
  const player = createVehicleMotion();
  const racer = field.racers[0];
  assert.ok(racer);
  player.distanceAlongTrack = Number.NaN;
  racer.distance = Number.POSITIVE_INFINITY;

  const position = getPlayerRacePosition(player, field);
  const gap = getPlayerRaceGap(player, field);
  assert.ok(Number.isInteger(position) && position >= 1 && position <= 2);
  assert.equal(gap, null);
});

test("race-gap estimates use opponent speed and change smoothly", () => {
  const field = createRaceField(AI_RACERS, { racerCount: 1, trafficCount: 0 });
  const player = createVehicleMotion();
  const controls = createDriveControls();
  const racer = field.racers[0];
  assert.ok(racer);
  field.trackLength = ISTANBUL_BOGAZ_GECESI.length;
  field.checkpointDistances = ISTANBUL_BOGAZ_GECESI.checkpoints.map(({ distance }) => distance);
  player.startLineCrossed = true;
  player.distanceAlongTrack = 100;
  player.speedMps = 20;
  racer.distance = 112;
  racer.speedMps = 20;

  stepRaceField(field, ISTANBUL_BOGAZ_GECESI, player, 1 / 60, controls);
  const firstGap = getPlayerRaceGap(player, field);
  assert.ok(firstGap);
  assert.ok(Math.abs(firstGap.seconds - 0.6) < 0.1);

  racer.distance = 120;
  stepRaceField(field, ISTANBUL_BOGAZ_GECESI, player, 1 / 60, controls);
  const secondGap = getPlayerRaceGap(player, field);
  assert.ok(secondGap);
  assert.ok(Math.abs(secondGap.seconds - firstGap.seconds) < 0.1);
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
