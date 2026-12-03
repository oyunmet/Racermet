const assert = require("node:assert/strict");
const test = require("node:test");
require("./helpers/register-typescript.cjs");

const { REGION_TRACKS } = require("../src/data/regions.ts");
const { ISTANBUL_BOGAZ_GECESI } = require("../src/game/track/istanbulBogazGecesi.ts");
const {
  createSplineTrack,
  sampleTrackAtDistance,
  validateTrackGeometry,
} = require("../src/game/track/splineTrack.ts");
const { createRampGeometry } = require("../src/game/track/rampGeometry.ts");
const {
  createPitLaneGeometry,
  createPitLaneMarkingGeometry,
  createTerrainHeightfieldGeometry,
  createTrackRunoffGeometry,
} = require("../src/game/track/courseGeometry.ts");
const {
  createBillboardAnchors,
  createDistanceBoardAnchors,
  createSpectatorPlacements,
} = require("../src/game/track/tracksideLayout.ts");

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
    assert.ok(track.pitLane, `${track.id} pit lane`);
    assert.ok(track.samples.every((point) => Number.isFinite(point.elevation)));
  }
});

test("Istanbul track elevation and slope are sampled along the closed course", () => {
  const elevations = ISTANBUL_BOGAZ_GECESI.samples.map((point) => point.elevation);
  const elevationRange = Math.max(...elevations) - Math.min(...elevations);
  assert.ok(elevationRange > 20, "the route should have visible climbs and descents");
  assert.ok(ISTANBUL_BOGAZ_GECESI.samples.some((point) => point.slopeRadians > 0.01));
  assert.ok(ISTANBUL_BOGAZ_GECESI.samples.some((point) => point.slopeRadians < -0.01));

  for (const fraction of [0, 0.1, 0.25, 0.5, 0.75, 0.99]) {
    const point = sampleTrackAtDistance(ISTANBUL_BOGAZ_GECESI, fraction * ISTANBUL_BOGAZ_GECESI.length);
    assert.ok(Number.isFinite(point.elevation));
    assert.ok(Number.isFinite(point.slopeRadians));
  }
});

test("trackside boards, billboards, and crowds adapt to the quality tier", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  assert.equal(createDistanceBoardAnchors(track).length, track.checkpoints.length * 3);
  assert.equal(createBillboardAnchors(track).length, track.checkpoints.length);
  assert.ok(
    createSpectatorPlacements(track, "low").length <
      createSpectatorPlacements(track, "medium").length,
  );
  assert.ok(
    createSpectatorPlacements(track, "medium").length <
      createSpectatorPlacements(track, "high").length,
  );
});

test("elevated courses generate finite runoff, pit-lane, markings, and terrain meshes", () => {
  const track = ISTANBUL_BOGAZ_GECESI;
  const geometries = [
    createTrackRunoffGeometry(track, -1),
    createTrackRunoffGeometry(track, 1),
    createPitLaneGeometry(track),
    createPitLaneMarkingGeometry(track, -1),
    createPitLaneMarkingGeometry(track, 1),
    createTerrainHeightfieldGeometry(track),
  ];

  for (const geometry of geometries) {
    assert.ok(geometry);
    const positions = geometry.getAttribute("position");
    assert.ok(positions.count > 0);
    for (let index = 0; index < positions.count * 3; index += 1) {
      assert.ok(Number.isFinite(positions.array[index]), `position ${index} is finite`);
    }
    geometry.dispose();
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

test("track creation rejects non-finite elevation values", () => {
  assert.throws(
    () =>
      createSplineTrack({
        id: "invalid-elevation",
        name: "Invalid elevation",
        subtitle: "Test",
        roadWidth: 14,
        lapCount: 1,
        controlPoints: [
          { x: -100, z: -100, elevation: 0 },
          { x: 100, z: -100, elevation: Number.NaN },
          { x: 100, z: 100, elevation: 0 },
          { x: -100, z: 100, elevation: 0 },
        ],
      }),
    /finite coordinates/,
  );
});
