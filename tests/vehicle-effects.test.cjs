const assert = require("node:assert/strict");
const test = require("node:test");
require("./helpers/register-typescript.cjs");

const { getSpeedLineOpacity } = require("../src/game/vehicleEffects.ts");

test("speed lines stay hidden at normal speeds and appear at high speed", () => {
  assert.equal(getSpeedLineOpacity(24, 60, false), 0);
  assert.ok(getSpeedLineOpacity(48, 60, false) > 0);
});

test("nitro enables speed lines and their opacity remains bounded", () => {
  assert.ok(getSpeedLineOpacity(5, 60, true) > 0);
  assert.ok(getSpeedLineOpacity(60, 60, true) <= 0.4);
});
