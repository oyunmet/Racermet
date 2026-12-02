const assert = require("node:assert/strict");
const test = require("node:test");
require("./helpers/register-typescript.cjs");

const { VEHICLES } = require("../src/data/vehicles.ts");
const {
  VEHICLE_MODEL_FILES,
  getVehicleModelId,
} = require("../src/data/vehicleModels.ts");

test("all fourteen garage vehicles have distinct tuning and a valid GLB model", () => {
  assert.equal(VEHICLES.length, 14);
  const tuningProfiles = new Set();

  for (const vehicle of VEHICLES) {
    const tuning = [
      vehicle.maxSpeedMps,
      vehicle.accelerationMultiplier,
      vehicle.brakingMultiplier,
      vehicle.gripMultiplier,
      vehicle.nitroMultiplier,
      vehicle.massKg,
    ].join(":");
    assert.ok(!tuningProfiles.has(tuning), `${vehicle.name} duplicates another tuning`);
    tuningProfiles.add(tuning);

    const modelId = getVehicleModelId(vehicle);
    assert.ok(VEHICLE_MODEL_FILES[modelId], `${vehicle.name} has no GLB model`);
  }

  assert.equal(tuningProfiles.size, VEHICLES.length);
});
