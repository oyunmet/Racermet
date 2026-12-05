const assert = require("node:assert/strict");
const test = require("node:test");
require("./helpers/register-typescript.cjs");

const {
  accumulateSteeringWheelRotation,
  createDriveInputState,
  readDriveInput,
  resetDriveInput,
  setDriveInputSource,
} = require("../src/game/input.ts");

const { STEERING_WHEEL_ROTATION_LIMIT } = require("../src/game/input.ts");

test("drive input exposes only the five normalized vehicle controls", () => {
  const frame = readDriveInput(createDriveInputState());
  assert.deepEqual(Object.keys(frame).sort(), [
    "brake",
    "handbrake",
    "nitro",
    "reverse",
    "steer",
    "throttle",
  ]);
  assert.deepEqual(frame, {
    steer: 0,
    throttle: false,
    brake: false,
    handbrake: false,
    nitro: false,
    reverse: false,
  });
});

test("independent input sources combine for simultaneous steering and pedals", () => {
  const input = createDriveInputState();
  setDriveInputSource(input, "wheel:4", { steer: 0.72 });
  setDriveInputSource(input, "touch:throttle:7", { throttle: true });
  setDriveInputSource(input, "touch:nitro:9", { nitro: true });

  assert.deepEqual(readDriveInput(input), {
    steer: 0.72,
    throttle: true,
    brake: false,
    handbrake: false,
    nitro: true,
    reverse: false,
  });
});

test("reverse input from a separate source combines independently of throttle and brake", () => {
  const input = createDriveInputState();
  setDriveInputSource(input, "keyboard:r", { reverse: true });
  setDriveInputSource(input, "touch:throttle:7", { throttle: true });

  assert.deepEqual(readDriveInput(input), {
    steer: 0,
    throttle: true,
    brake: false,
    handbrake: false,
    nitro: false,
    reverse: true,
  });
});

test("steering wheel rotation wraps across the top and clamps at plus or minus 450 degrees", () => {
  const nearlyFullTurn = (Math.PI * 2.4);
  assert.ok(
    accumulateSteeringWheelRotation(nearlyFullTurn, 3.05, -3.05) > nearlyFullTurn,
    "crossing the angle boundary must continue rotating in the same direction",
  );
  assert.equal(
    accumulateSteeringWheelRotation(STEERING_WHEEL_ROTATION_LIMIT - 0.01, 0, 1),
    STEERING_WHEEL_ROTATION_LIMIT,
  );
  assert.equal(
    accumulateSteeringWheelRotation(-STEERING_WHEEL_ROTATION_LIMIT + 0.01, 0, -1),
    -STEERING_WHEEL_ROTATION_LIMIT,
  );
});

test("releasing one touch ID does not release another touch on the same control", () => {
  const input = createDriveInputState();
  setDriveInputSource(input, "touch:throttle:1", { throttle: true });
  setDriveInputSource(input, "touch:throttle:2", { throttle: true });
  setDriveInputSource(input, "touch:throttle:1", null);

  assert.equal(readDriveInput(input).throttle, true);
  setDriveInputSource(input, "touch:throttle:2", null);
  assert.equal(readDriveInput(input).throttle, false);
});

test("keyboard steering, gyro steering, and touch steering clamp together", () => {
  const input = createDriveInputState();
  setDriveInputSource(input, "keyboard:a", { steer: -1 });
  setDriveInputSource(input, "gyro", { steer: -0.5 });
  assert.equal(readDriveInput(input).steer, -1);
  setDriveInputSource(input, "keyboard:d", { steer: 0.4 });
  assert.equal(readDriveInput(input).steer, -1);
  setDriveInputSource(input, "gyro", null);
  assert.equal(readDriveInput(input).steer, -0.6);
});

test("input reset releases every held control source", () => {
  const input = createDriveInputState();
  setDriveInputSource(input, "keyboard:w", { throttle: true });
  setDriveInputSource(input, "touch:handbrake:2", { handbrake: true });

  assert.deepEqual(resetDriveInput(input), {
    steer: 0,
    throttle: false,
    brake: false,
    handbrake: false,
    nitro: false,
    reverse: false,
  });
});
