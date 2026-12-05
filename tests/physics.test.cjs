const assert = require("node:assert/strict");
const test = require("node:test");
require("./helpers/register-typescript.cjs");

const { ISTANBUL_BOGAZ_GECESI } = require("../src/game/track/istanbulBogazGecesi.ts");
const { VEHICLES } = require("../src/data/vehicles.ts");
const {
  calculateEngineTorque,
  resolveVehicleCollision,
  stepVehicleMotion,
} = require("../src/game/physics/arcadePhysics.ts");
const {
  createDriveControls,
  createVehicleMotion,
  getVehicleForwardVector,
  getVehicleModelYaw,
  getVehicleVelocityVector,
  getSteeringAngle,
} = require("../src/game/vehicleMotion.ts");
const { createInitialTrackMotion } = require("../src/game/track/raceStart.ts");
const {
  getTrackBarrierLimit,
  sampleTrackAtDistance,
} = require("../src/game/track/splineTrack.ts");
const { calculateTireDynamics } = require("../src/game/physics/tireDynamics.ts");

test("engine torque remains positive and peaks near the tuned RPM", () => {
  const peak = calculateEngineTorque(4_250);
  assert.ok(peak > 0);
  assert.ok(peak > calculateEngineTorque(9_000));
});

test("front and rear tire limits produce distinct understeer and oversteer behavior", () => {
  const input = {
    massKg: 1280,
    wheelbaseM: 2.75,
    speedMps: 20,
    lateralSpeedMps: 8,
    yawRateRadiansPerSecond: 0.2,
    steeringAngleRadians: 0.18,
    longitudinalAccelerationMps2: 0,
    tireGrip: 1,
    frontGripMultiplier: 1,
    rearGripMultiplier: 1,
    handbrake: false,
  };
  const balanced = calculateTireDynamics(input);
  const understeer = calculateTireDynamics({
    ...input,
    frontGripMultiplier: 0.1,
    rearGripMultiplier: 1.1,
  });
  const oversteer = calculateTireDynamics({
    ...input,
    frontGripMultiplier: 1.1,
    rearGripMultiplier: 0.1,
  });
  const handbrakeDrift = calculateTireDynamics({ ...input, handbrake: true });

  assert.ok(Math.abs(understeer.frontLateralForceN) < Math.abs(balanced.frontLateralForceN));
  assert.ok(Math.abs(oversteer.rearLateralForceN) < Math.abs(balanced.rearLateralForceN));
  assert.ok(Math.abs(handbrakeDrift.rearLateralForceN) < Math.abs(balanced.rearLateralForceN));
  assert.ok(Number.isFinite(balanced.yawAccelerationRadiansPerSecondSquared));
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

test("weight transfer pitches the nose up under acceleration and down under braking", () => {
  const motion = createVehicleMotion();
  const controls = createDriveControls();
  controls.throttle = true;

  for (let index = 0; index < 30; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60);
  }
  assert.ok(motion.bodyPitch > 0, "acceleration should lift the nose");

  controls.throttle = false;
  controls.brake = true;
  for (let index = 0; index < 12; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60);
  }
  assert.ok(motion.bodyPitch < 0, "braking should dip the nose");
});

test("engine braking is stronger in a lower gear when the throttle is released", () => {
  const lowGear = createVehicleMotion();
  const highGear = createVehicleMotion();
  lowGear.speedMps = 18;
  highGear.speedMps = 18;
  lowGear.gear = 1;
  highGear.gear = 6;
  const controls = createDriveControls();

  stepVehicleMotion(lowGear, controls, 1 / 60);
  stepVehicleMotion(highGear, controls, 1 / 60);

  assert.ok(lowGear.speedMps < highGear.speedMps);
});

test("two seconds of throttle move forward along the heading and match the model nose", () => {
  for (const heading of [0, Math.PI / 3, -Math.PI / 2]) {
    const motion = createVehicleMotion();
    const controls = createDriveControls();
    const start = { x: motion.x, z: motion.z };
    const forward = getVehicleForwardVector(heading);
    motion.heading = heading;
    controls.throttle = true;

    for (let index = 0; index < 120; index += 1) {
      stepVehicleMotion(motion, controls, 1 / 60);
    }

    const displacementX = motion.x - start.x;
    const displacementZ = motion.z - start.z;
    assert.ok(
      displacementX * forward.x + displacementZ * forward.z > 0,
      `heading ${heading} should move in the forward direction`,
    );
    assert.ok(motion.speedMps > 0);

    const modelYaw = getVehicleModelYaw(heading);
    const modelNoseX = -Math.sin(modelYaw);
    const modelNoseZ = -Math.cos(modelYaw);
    assert.ok(Math.abs(modelNoseX - forward.x) < 1e-10);
    assert.ok(Math.abs(modelNoseZ - forward.z) < 1e-10);
    const velocity = getVehicleVelocityVector(motion);
    assert.ok(velocity.x * forward.x + velocity.z * forward.z > 0);
  }
});

test("braking stops the car without engaging reverse (reverse needs a separate key)", () => {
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
  let steps = 0;
  while (motion.speedMps > 0 && steps < 240) {
    stepVehicleMotion(motion, controls, 1 / 60);
    steps += 1;
    if (motion.speedMps === 0) {
      assert.equal(motion.reverse, false);
      break;
    }
  }
  assert.equal(motion.speedMps, 0);
  assert.equal(motion.reverse, false);
  stepVehicleMotion(motion, controls, 1 / 60);
  assert.equal(motion.reverse, false, "fren durgunlukta geri vitese geçmez; ayrı reverse tuşu gerekli");
  assert.equal(motion.speedMps, 0);
});

test("forward throttle takes priority over a lingering brake input", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const motion = createInitialTrackMotion({}, track);
  const controls = createDriveControls();
  const startingDistance = motion.distanceAlongTrack;
  controls.throttle = true;
  controls.brake = true;

  for (let index = 0; index < 120; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60, track);
  }

  assert.equal(motion.reverse, false);
  assert.ok(motion.speedMps > 0);
  assert.ok(motion.distanceAlongTrack > startingDistance);
});

test("gaz geri vitede geri itirir, ileri almaz (geriye çıkış reverse tuşunu bırakıp durgunlukta olur)", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const motion = createInitialTrackMotion({}, track);
  const controls = createDriveControls();
  const startingDistance = motion.distanceAlongTrack;
  motion.reverse = true;
  motion.speedMps = 8;
  controls.throttle = true;

  for (let index = 0; index < 120; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60, track);
  }

  assert.equal(motion.reverse, true, "gaz geri vitede geri vitesten çıkarmaz");
  assert.ok(motion.speedMps >= 8, "gaz geri vitede geri itirir");
  const velocity = getVehicleVelocityVector(motion);
  assert.ok(velocity.z < 0, "geri hareket başlangıç yönünden -Z'ye doğru gider");
});

test("throttle moves the player forward along the selected track", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const motion = createInitialTrackMotion({}, track);
  const controls = createDriveControls();
  const startingDistance = motion.distanceAlongTrack;
  controls.throttle = true;

  for (let index = 0; index < 120; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60, track);
  }

  assert.equal(motion.reverse, false);
  assert.ok(motion.speedMps > 0);
  assert.ok(motion.distanceAlongTrack > startingDistance);
});

test("holding brake from a stop does not engage reverse (reverse needs a separate key)", () => {
  const motion = createVehicleMotion();
  const controls = createDriveControls();
  controls.brake = true;

  for (let index = 0; index < 60; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60);
  }

  assert.equal(motion.reverse, false, "fren durgunlukta geri vitese geçmez");
  assert.equal(motion.speedMps, 0);
});

test("separate reverse key engages reverse only from a stop", () => {
  const motion = createVehicleMotion();
  const controls = createDriveControls();

  // Reverse tuşu durgunlukta basıldığında geri vitese girer.
  controls.reverse = true;
  stepVehicleMotion(motion, controls, 1 / 60);
  assert.equal(motion.reverse, true);

  // Geri 이동: gaz basınca geri harekete geçer.
  controls.throttle = true;
  for (let index = 0; index < 30; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60);
  }
  assert.ok(motion.speedMps > 0);
  assert.equal(motion.reverse, true);

  // Fren geri harekette yavaşlatır.
  controls.throttle = false;
  controls.brake = true;
  for (let index = 0; index < 60; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60);
    if (motion.speedMps === 0) break;
  }
  assert.equal(motion.speedMps, 0);
  assert.equal(motion.reverse, true, "frenle durunca geri vites kalır");

  // Reverse tuşu bırakıldığında durukta geri virten çıkılır.
  controls.reverse = false;
  controls.brake = false;
  stepVehicleMotion(motion, controls, 1 / 60);
  assert.equal(motion.reverse, false);
});

test("throttle reaches 100 km/h in about 4 to 5 seconds", () => {
  const motion = createVehicleMotion();
  const controls = createDriveControls();
  controls.throttle = true;

  let elapsedSeconds = 0;
  while (motion.speedMps * 3.6 < 100 && elapsedSeconds < 8) {
    stepVehicleMotion(motion, controls, 1 / 60);
    elapsedSeconds += 1 / 60;
  }

  assert.ok(elapsedSeconds >= 4 && elapsedSeconds <= 5, `${elapsedSeconds.toFixed(2)} seconds`);
});

test("steering smooths in and recenters, with less wheel angle at speed", () => {
  const motion = createVehicleMotion();
  const controls = createDriveControls();
  motion.speedMps = 18;
  controls.steer = -1;

  for (let index = 0; index < 6; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60);
  }
  assert.ok(motion.steeringInput < 0 && motion.steeringInput > -1);
  assert.ok(motion.heading < 0);
  assert.ok(getSteeringAngle(45, 1) < getSteeringAngle(15, 1));

  controls.steer = 0;
  for (let index = 0; index < 45; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60);
  }
  assert.ok(Math.abs(motion.steeringInput) < 0.01);
});

test("analog steering turns and recenters after release", () => {
  const motion = createVehicleMotion();
  const controls = createDriveControls();
  motion.speedMps = 18;
  controls.steer = -0.8;

  for (let index = 0; index < 8; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60);
  }
  assert.ok(motion.steeringInput < 0);
  assert.ok(motion.heading < 0);

  controls.steer = 0;
  for (let index = 0; index < 60; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60);
  }
  assert.ok(Math.abs(motion.steeringInput) < 0.01);
});

test("the default car reaches 200 km/h and nitro adds a 35 percent speed reserve", () => {
  const motion = createVehicleMotion();
  const controls = createDriveControls();
  controls.throttle = true;
  for (let index = 0; index < 60 * 70; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60);
  }
  assert.ok(motion.speedMps * 3.6 >= 200);

  motion.speedMps = motion.tuning.maxSpeedMps;
  motion.nitroCharge = 1;
  controls.nitro = true;
  for (let index = 0; index < 60 * 4; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60);
  }
  assert.ok(motion.speedMps <= motion.tuning.maxSpeedMps * 1.35);
  assert.ok(motion.speedMps > motion.tuning.maxSpeedMps * 1.25);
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
  motion.heading = sampleTrackAtDistance(track, motion.distanceAlongTrack).heading;
  motion.lapTimeSeconds = 24;
  motion.lapsCompleted = track.lapCount - 1;
  motion.checkpointIndex = track.checkpoints.length;
  motion.startLineCrossed = true;

  stepVehicleMotion(motion, controls, 1 / 30, track);

  assert.equal(motion.lapsCompleted, track.lapCount);
  assert.equal(motion.finished, true);
  assert.ok(motion.bestLapTimeSeconds >= 24);
  assert.equal(motion.lapTimeSeconds, 0);
});

test("Tulpar reaches 150 km/h and sixth gear within ten seconds on the Istanbul track", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const motion = createInitialTrackMotion(VEHICLES[0], track);
  const controls = createDriveControls();
  controls.throttle = true;

  for (let index = 0; index < 10 * 60; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60, track);
  }

  const trackPoint = sampleTrackAtDistance(track, motion.distanceAlongTrack);
  assert.ok(motion.speedMps * 3.6 >= 150, `${(motion.speedMps * 3.6).toFixed(1)} km/h`);
  assert.equal(motion.gear, 6);
  assert.ok(motion.damage < 10, `${motion.damage.toFixed(1)}% damage`);
  assert.equal(motion.height, 0);
  assert.equal(motion.airborne, false);
  assert.ok(Math.abs(motion.trackElevation - trackPoint.elevation) < 1e-6);
  assert.ok(Math.abs(motion.lateralOffset) <= getTrackBarrierLimit(track));
});

test("track gates count in order and only a valid forward lap updates the best lap", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const motion = createInitialTrackMotion({}, track, 0);
  const controls = createDriveControls();
  motion.raceStarted = true;
  motion.startLineCrossed = true;
  motion.speedMps = 30;

  for (let index = 0; index < track.checkpoints.length; index += 1) {
    const checkpoint = track.checkpoints[index];
    assert.ok(checkpoint);
    motion.distanceAlongTrack = checkpoint.distance - 0.2;
    motion.heading = sampleTrackAtDistance(track, motion.distanceAlongTrack).heading;
    stepVehicleMotion(motion, controls, 1 / 60, track);
    assert.equal(motion.checkpointIndex, index + 1);
  }

  motion.distanceAlongTrack = track.length - 0.2;
  motion.heading = sampleTrackAtDistance(track, motion.distanceAlongTrack).heading;
  stepVehicleMotion(motion, controls, 1 / 60, track);
  assert.equal(motion.lapsCompleted, 1);
  assert.ok(motion.bestLapTimeSeconds > 0);

  const invalidLap = createInitialTrackMotion({}, track, 0);
  invalidLap.raceStarted = true;
  invalidLap.startLineCrossed = true;
  invalidLap.checkpointIndex = track.checkpoints.length - 1;
  invalidLap.distanceAlongTrack = track.length - 0.2;
  invalidLap.speedMps = 30;
  invalidLap.heading = sampleTrackAtDistance(track, invalidLap.distanceAlongTrack).heading;
  stepVehicleMotion(invalidLap, controls, 1 / 60, track);
  assert.equal(invalidLap.lapsCompleted, 0);
  assert.equal(invalidLap.checkpointIndex, 0);
  assert.equal(invalidLap.bestLapTimeSeconds, null);
});

test("the first start-line crossing starts lap one without completing it", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const motion = createInitialTrackMotion({}, track, 0);
  const controls = createDriveControls();
  motion.distanceAlongTrack = -0.2;
  motion.speedMps = 30;
  motion.heading = sampleTrackAtDistance(track, motion.distanceAlongTrack).heading;

  stepVehicleMotion(motion, controls, 1 / 60, track);

  assert.equal(motion.startLineCrossed, true);
  assert.equal(motion.lapsCompleted, 0);
  assert.equal(motion.checkpointIndex, 0);
});

test("out-of-order gates and reverse movement cannot advance a lap", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const controls = createDriveControls();
  const motion = createInitialTrackMotion({}, track, 0);
  motion.raceStarted = true;
  motion.startLineCrossed = true;
  motion.distanceAlongTrack = track.checkpoints[1].distance - 0.2;
  motion.speedMps = 30;
  motion.heading = sampleTrackAtDistance(track, motion.distanceAlongTrack).heading;
  stepVehicleMotion(motion, controls, 1 / 60, track);
  assert.equal(motion.checkpointIndex, 0);

  motion.checkpointIndex = track.checkpoints.length;
  motion.distanceAlongTrack = track.length + 0.02;
  motion.speedMps = 5;
  motion.reverse = true;
  motion.heading = sampleTrackAtDistance(track, motion.distanceAlongTrack).heading;
  stepVehicleMotion(motion, controls, 1 / 30, track);
  assert.equal(motion.lapsCompleted, 0);
  assert.equal(motion.checkpointIndex, track.checkpoints.length);
});

test("a stopped race car recovers to the nearest track point after five seconds", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const motion = createInitialTrackMotion({}, track, 0);
  motion.raceStarted = true;
  motion.distanceAlongTrack = 100;
  motion.lateralOffset = 30;
  motion.speedMps = 0;
  motion.height = 1;
  motion.verticalSpeed = 0;
  motion.heading = 2.5;
  const controls = createDriveControls();

  for (let index = 0; index < 305; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60, track);
  }

  const point = sampleTrackAtDistance(track, motion.distanceAlongTrack);
  assert.equal(motion.speedMps, 0);
  assert.equal(motion.lateralOffset, 0);
  assert.equal(motion.height, 0);
  assert.equal(motion.airborne, false);
  assert.ok(Math.abs(motion.heading - point.heading) < 1e-6);
  assert.ok(Math.abs(motion.x - point.x) < 1e-6);
  assert.ok(Math.abs(motion.z - point.z) < 1e-6);
});

test("invalid physics values return the vehicle to a finite safe state", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const motion = createInitialTrackMotion({}, track, 0);
  motion.speedMps = Number.NaN;
  motion.distanceAlongTrack = Number.POSITIVE_INFINITY;
  motion.damage = Number.POSITIVE_INFINITY;

  stepVehicleMotion(motion, createDriveControls(), 1 / 60, track);

  for (const value of Object.values(motion)) {
    if (typeof value === "number") assert.ok(Number.isFinite(value));
  }
  assert.equal(motion.speedMps, 0);
  assert.equal(motion.damage, 0);
  assert.equal(motion.nitroCharge, 1);
  assert.equal(motion.distanceAlongTrack, 0);
});

test("nitro starts full, drains only while active, and stays within bounds", () => {
  const motion = createVehicleMotion();
  const controls = createDriveControls();
  assert.equal(motion.nitroCharge, 1);

  motion.nitroCharge = 0.5;
  motion.speedMps = 10;
  controls.nitro = true;
  stepVehicleMotion(motion, controls, 1 / 60);
  const afterBoost = motion.nitroCharge;
  assert.ok(afterBoost < 0.5);
  assert.equal(motion.nitroActive, true);

  controls.nitro = false;
  stepVehicleMotion(motion, controls, 1 / 60);
  assert.equal(motion.nitroCharge, afterBoost);
  assert.ok(motion.nitroCharge >= 0 && motion.nitroCharge <= 1);
});

test("creating a fresh race motion resets damage, nitro, speed, and lap state", () => {
  const usedMotion = createInitialTrackMotion(VEHICLES[0], ISTANBUL_BOGAZ_GECESI);
  usedMotion.damage = 72;
  usedMotion.nitroCharge = 0.18;
  usedMotion.speedMps = 34;
  usedMotion.lapsCompleted = 2;
  usedMotion.checkpointIndex = 3;

  const freshMotion = createInitialTrackMotion(VEHICLES[0], ISTANBUL_BOGAZ_GECESI);
  assert.equal(freshMotion.damage, 0);
  assert.equal(freshMotion.nitroCharge, 1);
  assert.equal(freshMotion.speedMps, 0);
  assert.equal(freshMotion.gear, 1);
  assert.equal(freshMotion.lapsCompleted, 0);
  assert.equal(freshMotion.checkpointIndex, 0);
  assert.equal(freshMotion.startLineCrossed, false);
});

test("a hidden shortcut advances course progress and restores nitro", () => {
  const originalTrack = ISTANBUL_BOGAZ_GECESI;
  const originalShortcut = originalTrack.shortcuts[0];
  assert.ok(originalShortcut);
  const shortcut = {
    ...originalShortcut,
    entryDistance: originalTrack.length * 0.28,
    exitDistance: originalTrack.length * 0.32,
  };
  const track = {
    ...originalTrack,
    shortcuts: [shortcut],
  };
  assert.ok(shortcut);
  const controls = createDriveControls();
  const motion = createVehicleMotion();
  motion.raceStarted = true;
  motion.speedMps = 32;
  motion.nitroCharge = 0.35;
  controls.throttle = true;
  motion.distanceAlongTrack = shortcut.entryDistance - 1;
  motion.heading = sampleTrackAtDistance(track, motion.distanceAlongTrack).heading;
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
  motion.heading = sampleTrackAtDistance(track, motion.distanceAlongTrack).heading;

  for (let index = 0; index < 60; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60, track);
  }

  assert.deepEqual(motion.shortcutIdsUsed, []);
  assert.equal(motion.shortcutDistanceSavedMeters, 0);
});

test("a shortcut cannot count a checkpoint or finish-line crossing it skips", () => {
  const originalTrack = ISTANBUL_BOGAZ_GECESI;
  const checkpoint = originalTrack.checkpoints[0];
  const originalShortcut = originalTrack.shortcuts[0];
  assert.ok(checkpoint && originalShortcut);
  const shortcut = {
    ...originalShortcut,
    entryDistance: checkpoint.distance - 0.2,
    exitDistance: checkpoint.distance + 2,
    progressMultiplier: 4,
  };
  const track = { ...originalTrack, shortcuts: [shortcut] };
  const motion = createVehicleMotion();
  const controls = createDriveControls();
  motion.raceStarted = true;
  motion.startLineCrossed = true;
  motion.speedMps = 30;
  motion.distanceAlongTrack = shortcut.entryDistance - 0.1;
  motion.heading = sampleTrackAtDistance(track, motion.distanceAlongTrack).heading;
  motion.lateralOffset =
    shortcut.side * ((shortcut.minimumLateralOffset + shortcut.maximumLateralOffset) / 2);
  controls.throttle = true;

  for (let index = 0; index < 3; index += 1) {
    stepVehicleMotion(motion, controls, 1 / 60, track);
  }

  assert.equal(motion.checkpointIndex, 0);
  assert.equal(motion.lapsCompleted, 0);
});

test("a track ramp boosts the car and launches it along the ramp slope", () => {
  const baseTrack = ISTANBUL_BOGAZ_GECESI;
  const ramp = {
    id: "test-jump",
    distance: 0.5,
    length: 10,
    width: 10,
    height: Math.tan((18 * Math.PI) / 180) * 10,
    launchAngleRadians: (18 * Math.PI) / 180,
  };
  const track = { ...baseTrack, ramps: [ramp] };
  const motion = createVehicleMotion();
  const controls = createDriveControls();
  motion.distanceAlongTrack = 0.3;
  motion.speedMps = 20;
  motion.heading = sampleTrackAtDistance(track, motion.distanceAlongTrack).heading;
  controls.throttle = true;

  stepVehicleMotion(motion, controls, 1 / 60, track);

  assert.ok(motion.speedMps > 20, "the ramp should add forward speed");
  assert.ok(motion.airborne, "the ramp should lift the car");
  assert.ok(motion.verticalSpeed > 0);
  assert.ok(motion.bodyPitch > 0, "the nose should pitch upward at takeoff");
  assert.ok(motion.rampBoostSeconds > 0);
});

test("a steep ramp launches higher than a shallow ramp and misses outside its width", () => {
  const baseTrack = ISTANBUL_BOGAZ_GECESI;
  const launch = (angleDegrees, lateralOffset = 0) => {
    const angle = (angleDegrees * Math.PI) / 180;
    const ramp = {
      id: `slope-${angleDegrees}`,
      distance: 0.5,
      length: 10,
      width: 8,
      height: Math.tan(angle) * 10,
      launchAngleRadians: angle,
    };
    const track = { ...baseTrack, ramps: [ramp] };
    const motion = createVehicleMotion();
    motion.distanceAlongTrack = 0.3;
    motion.lateralOffset = lateralOffset;
    motion.speedMps = 20;
    motion.heading = sampleTrackAtDistance(track, motion.distanceAlongTrack).heading;
    stepVehicleMotion(motion, createDriveControls(), 1 / 60, track);
    return motion;
  };

  const shallow = launch(10);
  const steep = launch(24);
  const missed = launch(18, 3.1);

  assert.ok(steep.verticalSpeed > shallow.verticalSpeed);
  assert.equal(missed.airborne, false);
  assert.equal(missed.rampBoostSeconds, 0);
});
