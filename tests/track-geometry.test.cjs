const assert = require("node:assert/strict");
const test = require("node:test");
require("./helpers/register-typescript.cjs");

const { REGION_TRACKS } = require("../src/data/regions.ts");
const { ISTANBUL_BOGAZ_GECESI } = require("../src/game/track/istanbulBogazGecesi.ts");
const {
  createSplineTrack,
  validateTrackGeometry,
} = require("../src/game/track/splineTrack.ts");
const { createRampGeometry } = require("../src/game/track/rampGeometry.ts");

test("the Istanbul course is a smooth, non-crossing 3 km loop", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const validation = validateTrackGeometry(track.samples, track.length, track.roadWidth);

  assert.ok(track.length >= 2500 && track.length <= 3500);
  assert.ok(track.samples.length >= 1000 && track.samples.length <= 2000);
  assert.deepEqual(validation.selfIntersections, []);
  assert.ok(validation.minimumSeparation >= validation.requiredSeparation);
  assert.ok(validation.minimumTurnRadius >= 35);
});

test("Istanbul jump ramps have visible geometry and progressively steeper launch slopes", () => {
  const ramps = ISTANBUL_BOGAZ_GECESI.ramps;
  assert.equal(ramps.length, 3);
  assert.ok(ramps[0].launchAngleRadians < ramps[1].launchAngleRadians);
  assert.ok(ramps[1].launchAngleRadians < ramps[2].launchAngleRadians);

  for (const ramp of ramps) {
    const geometry = createRampGeometry(ramp);
    const positions = geometry.getAttribute("position");
    const normals = geometry.getAttribute("normal");
    geometry.computeBoundingBox();

    assert.ok(positions.count > 0);
    assert.ok(Math.abs(geometry.boundingBox.max.y - ramp.height) < 1e-5);
    for (let index = 0; index < 6; index += 1) {
      assert.ok(normals.getY(index) > 0.8, "ramp top normals should face upward");
    }
    geometry.dispose();
  }
});

test("all regional courses meet the loop clearance and sampling requirements", () => {
  for (const { track } of REGION_TRACKS) {
    const validation = validateTrackGeometry(track.samples, track.length, track.roadWidth);
    assert.ok(track.length >= 2500 && track.length <= 3500, `${track.id} length`);
    assert.ok(track.samples.length >= 1000 && track.samples.length <= 2000, `${track.id} samples`);
    assert.deepEqual(validation.selfIntersections, [], `${track.id} crossings`);
    assert.ok(
      validation.minimumSeparation >= validation.requiredSeparation,
      `${track.id} clearance`,
    );
    assert.ok(validation.minimumTurnRadius >= 35, `${track.id} turn radius`);
  }
});

test("track creation rejects a centerline that crosses itself", () => {
  assert.throws(
    () =>
      createSplineTrack({
        id: "crossing-test",
        name: "Crossing test",
        subtitle: "Test",
        roadWidth: 14,
        lapCount: 1,
        samplesPerSegment: 32,
        controlPoints: [
          { x: -100, z: -100 },
          { x: 100, z: 100 },
          { x: -100, z: 100 },
          { x: 100, z: -100 },
        ],
      }),
    /centerline intersects/,
  );
});

test("track creation rejects nearby parallel sections without a bridge", () => {
  assert.throws(
    () =>
      createSplineTrack({
        id: "clearance-test",
        name: "Clearance test",
        subtitle: "Test",
        roadWidth: 14,
        lapCount: 1,
        samplesPerSegment: 48,
        controlPoints: [
          { x: -200, z: -12 },
          { x: 0, z: -12 },
          { x: 200, z: -12 },
          { x: 280, z: -80 },
          { x: 330, z: 0 },
          { x: 280, z: 80 },
          { x: 200, z: 12 },
          { x: 0, z: 12 },
          { x: -200, z: 12 },
          { x: -280, z: 80 },
          { x: -330, z: 0 },
          { x: -280, z: -80 },
        ],
      }),
    /sections are only/,
  );
});
