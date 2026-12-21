import * as THREE from "three";
import { CAMERA_MODES } from "./config";
import { clamp, damp } from "./utils";

const PRESETS = [
  { dist: 7.6, height: 3.05, look: 8, lookH: 1.15, fovBase: 60, fovGain: 18 },
  { dist: 11.6, height: 4.7, look: 10, lookH: 1.25, fovBase: 62, fovGain: 14 },
  { dist: 0, height: 1.28, look: 30, lookH: 1.15, fovBase: 66, fovGain: 12 },
];

export default class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.mode = 0;
    this.pos = new THREE.Vector3(0, 6, -12);
    this.look = new THREE.Vector3();
    this.fov = 60;
    this.shake = 0;
    this.roll = 0;
    this.shakePhase = 0;
    this.orbit = 0;
    this.initialized = false;
    this._target = new THREE.Vector3();
    this._lookTarget = new THREE.Vector3();
    this._fwd = new THREE.Vector3();
  }

  get modeName() {
    return CAMERA_MODES[this.mode];
  }

  cycle() {
    this.mode = (this.mode + 1) % PRESETS.length;
    return this.modeName;
  }

  addShake(amount) {
    this.shake = Math.min(1.2, this.shake + amount);
  }

  snap(car) {
    this._fwd.set(Math.sin(car.yaw), 0, Math.cos(car.yaw));
    const p = PRESETS[this.mode];
    this.pos.copy(car.pos).addScaledVector(this._fwd, -p.dist).setY(p.height);
    this.look.copy(car.pos).setY(p.lookH);
    this.initialized = true;
  }

  update(dt, car, { speed = 0, cinematic = false } = {}) {
    const p = PRESETS[this.mode];
    this._fwd.set(Math.sin(car.yaw), 0, Math.cos(car.yaw));

    if (!this.initialized) this.snap(car);

    if (cinematic) {
      this.orbit += dt * 0.55;
      const radius = 13;
      this._target.set(
        car.pos.x + Math.sin(this.orbit) * radius,
        4.2 + Math.sin(this.orbit * 0.7) * 1.1,
        car.pos.z + Math.cos(this.orbit) * radius
      );
      this.pos.x = damp(this.pos.x, this._target.x, 4, dt);
      this.pos.y = damp(this.pos.y, this._target.y, 4, dt);
      this.pos.z = damp(this.pos.z, this._target.z, 4, dt);
      this._lookTarget.copy(car.pos).setY(0.9);
      this.look.x = damp(this.look.x, this._lookTarget.x, 6, dt);
      this.look.y = damp(this.look.y, this._lookTarget.y, 6, dt);
      this.look.z = damp(this.look.z, this._lookTarget.z, 6, dt);
    } else if (this.mode === 2) {
      this._target
        .copy(car.pos)
        .addScaledVector(this._fwd, 0.75)
        .setY(0);
      this._target.y = p.height;
      this.pos.x = damp(this.pos.x, this._target.x, 22, dt);
      this.pos.y = damp(this.pos.y, this._target.y, 22, dt);
      this.pos.z = damp(this.pos.z, this._target.z, 22, dt);
      this._lookTarget.copy(car.pos).addScaledVector(this._fwd, p.look);
      this._lookTarget.y = p.lookH;
      this.look.x = damp(this.look.x, this._lookTarget.x, 18, dt);
      this.look.y = damp(this.look.y, this._lookTarget.y, 18, dt);
      this.look.z = damp(this.look.z, this._lookTarget.z, 18, dt);
    } else {
      const speedStretch = clamp(Math.abs(speed) / 72, 0, 1) * 1.45;
      const lateralDrift = clamp((car.vSide || 0) * 0.035, -1.25, 1.25);
      this._target.copy(car.pos).addScaledVector(this._fwd, -(p.dist + speedStretch));
      this._target.x += Math.cos(car.yaw) * lateralDrift;
      this._target.z -= Math.sin(car.yaw) * lateralDrift;
      this._target.y = p.height;
      const k = 4.6 + clamp(Math.abs(speed), 0, 72) * 0.09;
      this.pos.x = damp(this.pos.x, this._target.x, k, dt);
      this.pos.y = damp(this.pos.y, this._target.y, k * 0.8, dt);
      this.pos.z = damp(this.pos.z, this._target.z, k, dt);
      this._lookTarget.copy(car.pos).addScaledVector(this._fwd, p.look * 0.55);
      this._lookTarget.x += Math.cos(car.yaw) * lateralDrift * 0.28;
      this._lookTarget.z -= Math.sin(car.yaw) * lateralDrift * 0.28;
      // Anticipate the corner from steering input so the camera reveals more
      // of the exit instead of waiting for the chassis to yaw into the turn.
      const steeringLook = -clamp(car.steer || 0, -1, 1) * clamp(Math.abs(speed) / 45, 0, 1) * 0.9;
      this._lookTarget.x += Math.cos(car.yaw) * steeringLook;
      this._lookTarget.z -= Math.sin(car.yaw) * steeringLook;
      this._lookTarget.y = p.lookH;
      this.look.x = damp(this.look.x, this._lookTarget.x, k * 1.4, dt);
      this.look.y = damp(this.look.y, this._lookTarget.y, k * 1.4, dt);
      this.look.z = damp(this.look.z, this._lookTarget.z, k * 1.4, dt);
    }

    // Yolun altına / aracın içine girmesin
    const minY = this.mode === 2 ? 1.1 : 1.35;
    if (this.pos.y < minY) this.pos.y = minY;
    const dx = this.pos.x - car.pos.x;
    const dz = this.pos.z - car.pos.z;
    const flat = Math.hypot(dx, dz);
    if (!cinematic && this.mode !== 2 && flat < 3.1) {
      const inv = 1 / (flat || 1);
      this.pos.x = car.pos.x + dx * inv * 3.1;
      this.pos.z = car.pos.z + dz * inv * 3.1;
    }

    this.shake *= Math.exp(-5.5 * dt);
    this.shakePhase += dt * (8 + Math.abs(speed) * 0.12);
    const shakeAmt = this.shake * 0.11;
    // Smooth, deterministic micro-vibration: random per-frame offsets look like
    // a broken camera and make the entire car appear to flicker/jitter.
    const shakeX = Math.sin(this.shakePhase * 1.13) * shakeAmt;
    const shakeY = Math.sin(this.shakePhase * 1.71 + 0.8) * shakeAmt * 0.42;
    const shakeZ = Math.cos(this.shakePhase * 0.87) * shakeAmt;
    this.camera.position.set(this.pos.x + shakeX, this.pos.y + shakeY, this.pos.z + shakeZ);
    this.camera.lookAt(this.look.x, this.look.y, this.look.z);
    const targetRoll = cinematic ? 0 : clamp(-(car.vSide || 0) * 0.0018, -0.035, 0.035);
    this.roll = damp(this.roll, targetRoll, 5.5, dt);
    this.camera.rotation.z += this.roll;

    const targetFov = p.fovBase + p.fovGain * clamp(Math.abs(speed) / 72, 0, 1);
    this.fov = damp(this.fov, targetFov, 3.2, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.05) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }
  }
}