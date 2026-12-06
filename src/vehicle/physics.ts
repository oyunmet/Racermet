import * as THREE from 'three';
import { input } from '../input';
import { CAR } from '../config';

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
    this.surfaceFactor = Math.max(0.1, Math.min(1, factor));
  }

  public hitBarrier() {
    this.state.speed *= CAR.BARRIER_SPEED_FACTOR;
  }

  public update(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0) return;

    const accel = Math.max(0, input.throttle) * CAR.ACCELERATION * dt;
    const brake = Math.max(0, -input.throttle) * CAR.BRAKE * dt;
    const handbrake = input.handbrake;

    let force = accel - brake;
    if (input.nitro && this.state.nitro > 0) {
      force *= CAR.NITRO_BOOST;
      this.state.nitro = safeNumber(this.state.nitro - dt * 30);
    } else if (this.state.nitro < 100) {
      this.state.nitro = safeNumber(this.state.nitro + dt * 10);
    }

    const maxSpeed = input.nitro ? CAR.MAX_SPEED * CAR.NITRO_BOOST : CAR.MAX_SPEED;
    this.state.speed = safeNumber(this.state.speed + force);
    this.state.speed = Math.max(-CAR.REVERSE_SPEED, Math.min(maxSpeed, this.state.speed));

    const speedFactor = Math.max(0.2, 1 - (Math.abs(this.state.speed) / CAR.MAX_SPEED) * CAR.STEER_SPEED_FACTOR);
    const targetSteer = input.steer * CAR.STEER_MAX * speedFactor;
    this.state.steerAngle += (targetSteer - this.state.steerAngle) * CAR.STEER_SPEED * dt;
    this.state.steerAngle = safeNumber(this.state.steerAngle);

    this.state.yaw -= this.state.steerAngle * (this.state.speed / 10) * dt;
    this.state.yaw = safeNumber(this.state.yaw);

    const forward = new THREE.Vector3(Math.sin(this.state.yaw), 0, Math.cos(this.state.yaw));
    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    const lateral = this.state.velocity.dot(right);
    const grip = handbrake ? 0.4 : CAR.LATERAL_GRIP * this.surfaceFactor;
    const lateralForce = right.multiplyScalar(-lateral * grip * dt);
    this.state.velocity.add(lateralForce);

    this.state.velocity.add(forward.multiplyScalar(this.state.speed * dt));
    this.state.velocity.multiplyScalar(CAR.FRICTION * this.surfaceFactor);

    this.state.position.add(this.state.velocity.clone().multiplyScalar(dt));

    if (!isValidVector(this.state.position)) this.state.position.set(0, 1, 0);
    if (!isValidVector(this.state.velocity)) this.state.velocity.set(0, 0, 0);
    if (!Number.isFinite(this.state.yaw)) this.state.yaw = 0;
    if (!Number.isFinite(this.state.speed)) this.state.speed = 0;
    if (!Number.isFinite(this.state.steerAngle)) this.state.steerAngle = 0;
    if (!Number.isFinite(this.state.nitro)) this.state.nitro = 100;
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
