const assert = require("node:assert/strict");
const test = require("node:test");
require("./helpers/register-typescript.cjs");

const { REGION_TRACKS } = require("../src/data/regions.ts");
const { ISTANBUL_BOGAZ_GECESI } = require("../src/game/track/istanbulBogazGecesi.ts");
const {
  createSplineTrack,
  validateTrackGeometry,
} = require("../src/game/track/splineTrack.ts");

test("the Istanbul course is a smooth, non-crossing 3 km loop", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const validation = validateTrackGeometry(track.samples, track.length, track.roadWidth);

  assert.ok(track.length >= 2500 && track.length <= 3500);
  assert.ok(track.samples.length >= 1000 && track.samples.length <= 2000);
  assert.deepEqual(validation.selfIntersections, []);
  assert.ok(validation.minimumSeparation >= validation.requiredSeparation);
  assert.ok(validation.minimumTurnRadius >= 35);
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
