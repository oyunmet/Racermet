const assert = require("node:assert/strict");
const test = require("node:test");
require("./helpers/register-typescript.cjs");

const { getRegionTrack } = require("../src/data/regions.ts");

test("the default Istanbul race opens in clear daylight", () => {
  const route = getRegionTrack("istanbul-bogaz-gecesi");

  assert.equal(route.recommendedWeather, "clear");
  assert.equal(route.defaultTime, "day");
});
