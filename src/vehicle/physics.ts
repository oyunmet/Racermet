import * as THREE from 'three';
import { input } from '../input';
import { CAR } from '../config';
import { useGameStore } from '../game/store';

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
  private readonly forward = new THREE.Vector3();
  private readonly right = new THREE.Vector3();
  private readonly lateralForce = new THREE.Vector3();
  private readonly positionDelta = new THREE.Vector3();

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

  public update(delta: number): void {
    if (!Number.isFinite(delta) || delta <= 0) return;
    const dt = Math.min(delta, CAR.MAX_DELTA);

    if (!isValidVector(this.state.position)) this.state.position.set(0, 1, 0);
    if (!isValidVector(this.state.velocity)) this.state.velocity.set(0, 0, 0);
    this.state.yaw = safeNumber(this.state.yaw);
    this.state.speed = safeNumber(this.state.speed);
    this.state.steerAngle = safeNumber(this.state.steerAngle);
    this.state.nitro = Math.max(0, Math.min(100, safeNumber(this.state.nitro, 100)));
    this.surfaceFactor = Math.max(0.1, Math.min(1, safeNumber(this.surfaceFactor, 1)));

    const throttle = Math.max(-1, Math.min(1, safeNumber(input.throttle)));
    const sensitivity = useGameStore.getState().controlSensitivity;
    const steer = Math.max(-1, Math.min(1, safeNumber(input.steer) * sensitivity));
    const handbrake = input.handbrake;

    let acceleration = 0;
    if (throttle > 0) {
      const braking = this.state.speed < -0.5;
      const speedCurve = Math.max(1 - (this.state.speed / CAR.MAX_SPEED) * CAR.THROTTLE_CURVE, 0.35);
      const rate = braking ? CAR.BRAKE : CAR.ACCELERATION * speedCurve;
      acceleration = rate * throttle;
    } else if (throttle < 0) {
      const rate = this.state.speed > 0 ? CAR.BRAKE : CAR.ACCELERATION;
      acceleration = rate * throttle;
    }

    const nitroActive = input.nitro && throttle > 0 && this.state.nitro > 0;
    if (nitroActive) {
      acceleration *= CAR.NITRO_BOOST;
      this.state.nitro = safeNumber(this.state.nitro - dt * CAR.NITRO_USE_RATE, 100);
    }

    const maxSpeed = nitroActive ? CAR.MAX_SPEED * CAR.NITRO_BOOST : CAR.MAX_SPEED;
    const offTrack = this.surfaceFactor < 1;
    const surfaceLimit = this.surfaceFactor <= 0.5
      ? this.surfaceFactor
      : CAR.OFF_TRACK_SPEED_FACTOR;
    const forwardLimit = offTrack ? CAR.MAX_SPEED * surfaceLimit : maxSpeed;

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
    ) * (1 - Math.exp(-CAR.STEER_SPEED * dt));
    this.state.steerAngle = safeNumber(this.state.steerAngle);

    const steeringSpeed = Math.max(Math.abs(this.state.speed), CAR.MIN_STEERING_SPEED);
    const steeringDirection = this.state.speed < 0 ? -1 : 1;
    this.state.yaw += this.state.steerAngle
      * steeringDirection
      * (steeringSpeed / 10)
      * dt;
    this.state.yaw = safeNumber(this.state.yaw);

    this.forward.set(
      Math.sin(this.state.yaw),
      0,
      Math.cos(this.state.yaw)
    );
    this.right.set(-this.forward.z, 0, this.forward.x);
    const lateral = safeNumber(this.state.velocity.dot(this.right));
    const grip = handbrake ? 0.4 : CAR.LATERAL_GRIP;
    this.lateralForce.copy(this.right).multiplyScalar(safeNumber(-lateral * grip * dt));
    this.state.velocity.add(this.lateralForce);

    this.forward.multiplyScalar(safeNumber(this.state.speed * dt));
    this.state.velocity.add(this.forward);
    this.state.velocity.multiplyScalar(Math.pow(CAR.FRICTION, dt * 60));

    const drifting = handbrake && Math.abs(this.state.speed) >= CAR.DRIFT_MIN_SPEED && Math.abs(steer) > 0.25;
    const nitroRate = drifting ? CAR.DRIFT_NITRO_RATE : CAR.NITRO_RECHARGE_RATE;
    if (!nitroActive && this.state.nitro < 100) {
      this.state.nitro = safeNumber(this.state.nitro + dt * nitroRate, 100);
    }

    this.positionDelta.copy(this.state.velocity).multiplyScalar(dt);
    this.state.position.add(this.positionDelta);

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
