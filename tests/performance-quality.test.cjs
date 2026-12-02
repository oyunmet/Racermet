const test = require("node:test");
const assert = require("node:assert/strict");
require("./helpers/register-typescript.cjs");
const {
  advanceAdaptiveQuality,
  createAdaptiveQualityState,
  getNextGraphicsQualityMode,
  GRAPHICS_QUALITY_PRESETS,
} = require("../src/game/performanceQuality.ts");

test("graphics quality presets stay under a 2x pixel ratio and bound shadow maps", () => {
  for (const preset of Object.values(GRAPHICS_QUALITY_PRESETS)) {
    assert.ok(preset.dpr <= 2);
    assert.ok(preset.shadowMapSize <= 1024);
  }
  assert.equal(GRAPHICS_QUALITY_PRESETS.low.weatherParticles, 120);
  assert.ok(GRAPHICS_QUALITY_PRESETS.low.sceneryDistance < GRAPHICS_QUALITY_PRESETS.high.sceneryDistance);
});

test("automatic quality steps down after FPS stays below 40", () => {
  let state = createAdaptiveQualityState("high");
  state = advanceAdaptiveQuality(state, 39, 1);
  assert.equal(state.tier, "high");
  state = advanceAdaptiveQuality(state, 39, 0.6);
  assert.equal(state.tier, "medium");
  state = advanceAdaptiveQuality(state, 39, 1.5);
  assert.equal(state.tier, "low");
});

test("automatic quality recovers slowly and ignores short FPS spikes", () => {
  let state = createAdaptiveQualityState("low");
  state = advanceAdaptiveQuality(state, 60, 2);
  assert.equal(state.tier, "low");
  state = advanceAdaptiveQuality(state, 60, 6);
  assert.equal(state.tier, "medium");
  state = advanceAdaptiveQuality(state, 60, 8);
  assert.equal(state.tier, "high");
});

test("automatic quality resets its timers in the 40 to 55 FPS stability band", () => {
  let state = createAdaptiveQualityState("medium");
  state = advanceAdaptiveQuality(state, 39, 1);
  state = advanceAdaptiveQuality(state, 48, 1);
  assert.equal(state.lowFrameSeconds, 0);
  assert.equal(state.highFrameSeconds, 0);
});

test("quality selector cycles through automatic and all manual tiers", () => {
  assert.deepEqual(
    ["auto", "low", "medium", "high"].map(getNextGraphicsQualityMode),
    ["low", "medium", "high", "auto"],
  );
});
