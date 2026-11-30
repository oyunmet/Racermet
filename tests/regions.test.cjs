const assert = require("node:assert/strict");
const test = require("node:test");
require("./helpers/register-typescript.cjs");

const { REGION_CATALOG, getRegionTrack } = require("../src/data/regions.ts");
const { getRegionSky, TIME_OPTIONS, WEATHER_OPTIONS } = require("../src/game/track/environment.ts");

test("the default Istanbul race opens in clear daylight", () => {
  const route = getRegionTrack("istanbul-bogaz-gecesi");

  assert.equal(route.recommendedWeather, "clear");
  assert.equal(route.defaultTime, "day");
});

test("region skies stay bright through every time and weather setting", () => {
  for (const region of REGION_CATALOG) {
    for (const weather of WEATHER_OPTIONS) {
      let firstSky;
      for (const time of TIME_OPTIONS) {
        const sky = getRegionSky(region, time.id, weather.id);
        const channels = sky.slice(1).match(/.{2}/g)?.map((channel) => Number.parseInt(channel, 16));
        assert.ok(channels && channels.reduce((sum, channel) => sum + channel, 0) >= 360);
        firstSky ??= sky;
        assert.equal(sky, firstSky);
      }
    }
  }
});
