import * as THREE from 'three';
import { input } from '../input';
import { CAR } from '../config';

const OFF_TRACK_MAX_SPEED_FACTOR = 0.4;
const MIN_STEERING_SPEED = 1;

function safeNumber(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

function isValidVector(v: THREE.Vector3): boolean {
  return Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
}

export interface CarPhysicsState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  yaw: number;
  speed: number;
  steerAngle: number;
  nitro: number;
}

export class CarPhysics {
  public state: CarPhysicsState = {
    position: new THREE.Vector3(0, 1, 0),
    velocity: new THREE.Vector3(0, 0, 0),
    yaw: 0,
    speed: 0,
    steerAngle: 0,
    nitro: 100,
  };

  public surfaceFactor = 1;

  public setSurface(factor: number) {
    const safeFactor = safeNumber(factor, 1);
    this.surfaceFactor = Math.max(0.1, Math.min(1, safeFactor));
  }

  public update(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0) return;

    if (!isValidVector(this.state.position)) this.state.position.set(0, 1, 0);
    if (!isValidVector(this.state.velocity)) this.state.velocity.set(0, 0, 0);
    this.state.yaw = safeNumber(this.state.yaw);
    this.state.speed = safeNumber(this.state.speed);
    this.state.steerAngle = safeNumber(this.state.steerAngle);
    this.state.nitro = Math.max(0, Math.min(100, safeNumber(this.state.nitro, 100)));
    this.surfaceFactor = Math.max(0.1, Math.min(1, safeNumber(this.surfaceFactor, 1)));

    const throttle = Math.max(-1, Math.min(1, safeNumber(input.throttle)));
    const steer = Math.max(-1, Math.min(1, safeNumber(input.steer)));
    const handbrake = input.handbrake;

    let acceleration = 0;
    if (throttle > 0) {
      const rate = this.state.speed < 0 ? CAR.BRAKE : CAR.ACCELERATION;
      acceleration = rate * throttle;
    } else if (throttle < 0) {
      const rate = this.state.speed > 0 ? CAR.BRAKE : CAR.ACCELERATION;
      acceleration = rate * throttle;
    }

    const nitroActive = input.nitro && this.state.nitro > 0;
    if (nitroActive) {
      acceleration *= CAR.NITRO_BOOST;
      this.state.nitro = safeNumber(this.state.nitro - dt * 30, 100);
    } else if (this.state.nitro < 100) {
      this.state.nitro = safeNumber(this.state.nitro + dt * 10, 100);
    }

    const maxSpeed = nitroActive ? CAR.MAX_SPEED * CAR.NITRO_BOOST : CAR.MAX_SPEED;
    const offTrack = this.surfaceFactor < 1;
    const forwardLimit = offTrack
      ? CAR.MAX_SPEED * OFF_TRACK_MAX_SPEED_FACTOR
      : maxSpeed;

    this.state.speed = safeNumber(this.state.speed + acceleration * dt);

    if (throttle === 0) {
      this.state.speed *= Math.pow(0.5, dt);
      if (Math.abs(this.state.speed) < 0.01) this.state.speed = 0;
    }

    this.state.speed = Math.max(
      -CAR.REVERSE_SPEED,
      Math.min(forwardLimit, this.state.speed)
    );

    const speedFactor = Math.max(
      0.2,
      1 - (Math.abs(this.state.speed) / CAR.MAX_SPEED) * CAR.STEER_SPEED_FACTOR
    );
    const targetSteer = steer * CAR.STEER_MAX * speedFactor;
    this.state.steerAngle += (
      targetSteer - this.state.steerAngle
    ) * CAR.STEER_SPEED * dt;
    this.state.steerAngle = safeNumber(this.state.steerAngle);

    const steeringSpeed = Math.max(Math.abs(this.state.speed), MIN_STEERING_SPEED);
    const steeringDirection = this.state.speed < 0 ? -1 : 1;
    this.state.yaw -= this.state.steerAngle
      * steeringDirection
      * (steeringSpeed / 10)
      * dt;
    this.state.yaw = safeNumber(this.state.yaw);

    const forward = new THREE.Vector3(
      Math.sin(this.state.yaw),
      0,
      Math.cos(this.state.yaw)
    );
    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    const lateral = safeNumber(this.state.velocity.dot(right));
    const grip = handbrake ? 0.4 : CAR.LATERAL_GRIP;
    const lateralForce = right.multiplyScalar(
      safeNumber(-lateral * grip * dt)
    );
    this.state.velocity.add(lateralForce);

    this.state.velocity.add(
      forward.multiplyScalar(safeNumber(this.state.speed * dt))
    );
    this.state.velocity.multiplyScalar(CAR.FRICTION);

    this.state.position.add(this.state.velocity.clone().multiplyScalar(dt));

    if (!isValidVector(this.state.position)) this.state.position.set(0, 1, 0);
    if (!isValidVector(this.state.velocity)) this.state.velocity.set(0, 0, 0);
    this.state.yaw = safeNumber(this.state.yaw);
    this.state.speed = safeNumber(this.state.speed);
    this.state.steerAngle = safeNumber(this.state.steerAngle);
    this.state.nitro = Math.max(0, Math.min(100, safeNumber(this.state.nitro, 100)));
  }

  public reset(): void {
    this.state.position.set(0, 1, 0);
    this.state.velocity.set(0, 0, 0);
    this.state.yaw = 0;
    this.state.speed = 0;
    this.state.steerAngle = 0;
    this.state.nitro = 100;
    this.surfaceFactor = 1;
  }
}
