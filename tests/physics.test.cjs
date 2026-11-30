const assert = require("node:assert/strict");
const test = require("node:test");
require("./helpers/register-typescript.cjs");

const { ISTANBUL_BOGAZ_GECESI } = require("../src/game/track/istanbulBogazGecesi.ts");
const {
  calculateEngineTorque,
  resolveVehicleCollision,
  stepVehicleMotion,
} = require("../src/game/physics/arcadePhysics.ts");
const { createDriveControls, createVehicleMotion } = require("../src/game/vehicleMotion.ts");

test("engine torque remains positive and peaks near the tuned RPM", () => {
  const peak = calculateEngineTorque(4_250);
  assert.ok(peak > 0);
  assert.ok(peak > calculateEngineTorque(9_000));
});

test("throttle accelerates and braking reduces speed", () => {
  const motion = createVehicleMotion();
  const controls = createDriveControls();
  controls.throttle = true;
  for (let index = 0; index < 120; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60);
  }
  const acceleratedSpeed = motion.speedMps;
  assert.ok(acceleratedSpeed > 0);

  controls.throttle = false;
  controls.brake = true;
  for (let index = 0; index < 12; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60);
  }
  assert.ok(motion.speedMps < acceleratedSpeed);
  assert.ok(motion.speedMps >= 0);
});

test("large frame deltas are capped to a safe simulation step", () => {
  const longFrame = createVehicleMotion();
  const fixedFrame = createVehicleMotion();
  const controls = createDriveControls();
  controls.throttle = true;

  stepVehicleMotion(longFrame, controls, 1);
  stepVehicleMotion(fixedFrame, controls, 1 / 30);

  assert.equal(longFrame.speedMps, fixedFrame.speedMps);
});

test("collisions apply bounded damage and reduce speed", () => {
  const motion = createVehicleMotion();
  motion.speedMps = 30;
  resolveVehicleCollision(motion, { impactSpeedMps: 18, lateralImpulse: 2 });

  assert.ok(motion.damage > 0 && motion.damage <= 100);
  assert.ok(motion.speedMps < 30);
  assert.ok(motion.collisionCooldown > 0);
});

test("crossing the start line records the lap and the final lap finishes", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const controls = createDriveControls();
  const motion = createVehicleMotion();
  motion.raceStarted = true;
  motion.speedMps = 30;
  motion.distanceAlongTrack = track.length - 0.3;
  motion.lapTimeSeconds = 24;
  motion.lapsCompleted = track.lapCount - 1;

  stepVehicleMotion(motion, controls, 1 / 30, track);

  assert.equal(motion.lapsCompleted, track.lapCount);
  assert.equal(motion.finished, true);
  assert.ok(motion.bestLapTimeSeconds >= 24);
  assert.equal(motion.lapTimeSeconds, 0);
});

test("a hidden shortcut advances course progress and restores nitro", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const shortcut = track.shortcuts[0];
  assert.ok(shortcut);
  const controls = createDriveControls();
  const motion = createVehicleMotion();
  motion.raceStarted = true;
  motion.speedMps = 32;
  motion.nitroCharge = 0.35;
  controls.throttle = true;
  motion.distanceAlongTrack = shortcut.entryDistance - 1;
  motion.lateralOffset =
    shortcut.side * ((shortcut.minimumLateralOffset + shortcut.maximumLateralOffset) / 2);

  for (let index = 0; index < 1200; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60, track);
    if (motion.shortcutPulseSeconds > 0) break;
  }

  assert.ok(motion.shortcutIdsUsed.includes(shortcut.id));
  assert.ok(motion.shortcutDistanceSavedMeters > 0);
  assert.ok(motion.nitroCharge > 0.35);
  assert.equal(motion.activeShortcutId, null);
});

test("a hidden shortcut does not activate from the normal racing line", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const shortcut = track.shortcuts[0];
  assert.ok(shortcut);
  const controls = createDriveControls();
  const motion = createVehicleMotion();
  motion.raceStarted = true;
  motion.speedMps = 24;
  motion.distanceAlongTrack = shortcut.entryDistance - 1;

  for (let index = 0; index < 60; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60, track);
  }

  assert.deepEqual(motion.shortcutIdsUsed, []);
  assert.equal(motion.shortcutDistanceSavedMeters, 0);
});
