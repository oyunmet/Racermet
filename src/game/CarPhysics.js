import * as THREE from "three";
import { PHYSICS } from "./config";
import { clamp, damp } from "./utils";

const GEAR_THRESHOLDS = [12, 25, 39, 53, 66, 90];

export default class CarPhysics {
  constructor(track, stats) {
    this.track = track;
    this.stats = stats;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.forward = new THREE.Vector3(0, 0, 1);
    this.side = new THREE.Vector3(1, 0, 0);
    this.yaw = 0;
    this.steer = 0;
    this.speed = 0;
    this.vSide = 0;
    this.lateralAccel = 0;
    this.drifting = false;
    this.driftAmount = 0;
    this.driftAngle = 0;
    this.gear = 1;
    this.rpm = 900;
    this.nitro = stats.nitroCap;
    this.nitroActive = false;
    this.offTrack = false;
    this.wheelSpin = 0;
    this.hint = -1;
    this.impact = 0;
    this.lateral = 0;
    this.trackDist = 0;
    this.throttle = 0;
    this.braking = false;
    this.brakeInput = 0;
    this.wrongWay = false;
    this.rain = false;
  }

  reset(pos, yaw) {
    this.pos.copy(pos);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.steer = 0;
    this.speed = 0;
    this.vSide = 0;
    this.drifting = false;
    this.driftAmount = 0;
    this.driftAngle = 0;
    this.gear = 1;
    this.rpm = 900;
    this.nitro = this.stats.nitroCap;
    this.nitroActive = false;
    this.offTrack = false;
    this.wheelSpin = 0;
    this.hint = -1;
    this.impact = 0;
    this.lateral = 0;
    this.trackDist = 0;
    this.throttle = 0;
    this.braking = false;
    this.brakeInput = 0;
    this.wrongWay = false;
    this.forward.set(Math.sin(yaw), 0, Math.cos(yaw));
    this.side.set(Math.cos(yaw), 0, -Math.sin(yaw));
  }

  setStats(stats) {
    this.stats = stats;
    this.nitro = Math.min(this.nitro, stats.nitroCap);
  }

  step(dt, input) {
    const P = PHYSICS;
    this.steer = damp(this.steer, input.steer, 15, dt);

    // 1) Direksiyon yönü: pozitif input (sağ) bu model/track koordinatında negatif yaw üretir.
    this.forward.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let vF = this.vel.dot(this.forward);
    const speedAbs0 = Math.abs(vF);
    const dir = vF < -0.4 ? -1 : 1;
    // Steering authority follows available tire grip: wet asphalt and loose
    // runoff should not turn the car as sharply as dry tarmac at the same speed.
    const steeringSurface = this.offTrack ? 0.78 : this.rain ? 0.9 : 1;
    const authority =
      clamp(speedAbs0 / 2.2, 0, 1) *
      clamp(1.08 - speedAbs0 / 62, 0.28, 1) *
      steeringSurface;
    // El freni, hız yeterliyken arka tarafın kontrollü biçimde açılmasına yardım eder.
    const handbrakeBlend = input.handbrake ? clamp((speedAbs0 - 4) / 12, 0, 1) : 0;
    const handbrakeYaw = 1 + handbrakeBlend * 0.14;
    this.yaw -= this.steer * P.maxTurnRate * authority * handbrakeYaw * dt * dir;
    this.forward.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    this.side.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    // 2) Hız bileşenleri
    vF = this.vel.dot(this.forward);
    let vS = this.vel.dot(this.side);
    const previousSideSpeed = this.vSide;

    const info = this.track.query(this.pos.x, this.pos.z, this.hint);
    this.hint = info.index;
    this.lateral = info.lateral;
    this.trackDist = info.dist;
    this.offTrack = Math.abs(info.lateral) > this.track.halfWidth + 0.15;
    // Blend grip across the shoulder instead of switching abruptly at the
    // asphalt edge. This keeps braking and cornering predictable near kerbs.
    const runoffDepth = clamp(
      (Math.abs(info.lateral) - this.track.halfWidth) / Math.max(this.track.shoulder, 0.1),
      0,
      1
    );

    const brake = clamp(input.brake, 0, 1);
    // Brake has priority over throttle when both controls are held. This avoids
    // opposing longitudinal forces cancelling each other and makes touch /
    // keyboard combinations behave consistently.
    const throttle = brake > 0.01 ? 0 : clamp(input.throttle, 0, 1);
    this.throttle = throttle;
    this.brakeInput = brake;
    this.braking = brake > 0.1 && vF > 0.6;

    const maxSpeed =
      this.stats.maxSpeed * (this.offTrack ? 0.52 : 1) * (this.rain ? 0.96 : 1);

    // 3) Boyuna kuvvetler
    let accel = 0;
    if (throttle > 0.01) {
      const powerBand = clamp(1 - Math.max(0, vF) / maxSpeed, 0, 1);
      accel += this.stats.accel * throttle * (0.32 + 0.68 * powerBand);
    }
    if (brake > 0.01) {
      // Wet asphalt and loose runoff reduce tire-to-ground braking force as
      // well as cornering grip; keep the penalty progressive and predictable.
      const roadBrakingGrip = this.rain ? 0.86 : 1;
      const brakingGrip = roadBrakingGrip + (0.64 - roadBrakingGrip) * runoffDepth;
      if (vF > 0.6) accel -= P.brakeForce * brake * brakingGrip;
      else if (vF > -P.maxReverse) accel -= P.reverseAccel * brake;
    }
    if (input.handbrake) accel -= Math.sign(vF) * 5.0 * clamp(Math.abs(vF) / 6, 0, 1);

    this.nitroActive = !!input.nitro && this.nitro > 0.5 && throttle > 0.1;
    if (this.nitroActive) {
      accel += this.stats.nitroPower;
      this.nitro = Math.max(0, this.nitro - P.nitroDrain * dt);
    } else {
      this.nitro = Math.min(this.stats.nitroCap, this.nitro + P.nitroRegen * dt);
    }

    accel -= P.aeroDrag * vF * Math.abs(vF);
    if (Math.abs(vF) > 0.15) accel -= P.rolling * Math.sign(vF);
    if (this.offTrack && Math.abs(vF) > 0.5) accel -= P.offTrackDrag * Math.sign(vF);

    vF += accel * dt;
    vF = clamp(vF, -P.maxReverse, maxSpeed);

    // 4) Yanal tutuş
    // Viraj yükünde tutuş kademeli azalır; el freni kontrollü drift başlatır.
    // Böylece araç yalnızca yön değiştirmek yerine ağırlığını dışarı taşır.
    const steeringLoad = clamp(Math.abs(this.steer) * speedAbs0 / 24, 0, 1);
    const cornerGrip = 1 - steeringLoad * 0.28;
    const handbrakeGrip = 1 - handbrakeBlend * 0.8;
    // Çok yüksek hızda lastik tutuşu hafifçe düşer; ıslak/zemin dışı yüzeyler
    // daha belirgin kaydırır. Katsayılar ani tutuş kaybı yaratmayacak aralıktadır.
    const speedGrip = 1 - clamp((speedAbs0 - 42) / 180, 0, 0.12);
    const roadCornerGrip = this.rain ? 0.76 : 1;
    const surfaceGrip = roadCornerGrip + (0.5 - roadCornerGrip) * runoffDepth;
    const grip = this.stats.grip * cornerGrip * handbrakeGrip * speedGrip * surfaceGrip;
    vS *= Math.exp(-grip * dt);

    // 5) Hızı yeniden kur ve konumu ilerlet
    this.vel.copy(this.forward).multiplyScalar(vF).addScaledVector(this.side, vS);
    this.pos.addScaledVector(this.vel, dt);

    // 6) Bariyer
    const info2 = this.track.query(this.pos.x, this.pos.z, this.hint);
    this.hint = info2.index;
    const limit = this.track.halfWidth + this.track.shoulder - 0.95;
    if (Math.abs(info2.lateral) > limit) {
      const sgn = Math.sign(info2.lateral);
      const excess = Math.abs(info2.lateral) - limit;
      this.pos.x -= info2.rightX * sgn * excess;
      this.pos.z -= info2.rightZ * sgn * excess;
      const vRight = this.vel.x * info2.rightX + this.vel.z * info2.rightZ;
      if (vRight * sgn > 0) {
        this.vel.x -= info2.rightX * vRight * (1 + P.barrierBounce);
        this.vel.z -= info2.rightZ * vRight * (1 + P.barrierBounce);
        this.vel.multiplyScalar(0.86);
        this.impact = clamp(Math.abs(vRight) / 11, 0.12, 1);
        this.yaw += sgn * Math.sign(vRight) * 0.045;
      }
      this.lateral = sgn * limit;
    }

    // 7) Ölçümler
    this.speed = this.vel.dot(this.forward);
    this.vSide = this.vel.dot(this.side);
    // Approximate lateral acceleration from the change in side velocity.
    this.lateralAccel = clamp((this.vSide - previousSideSpeed) / Math.max(dt, 0.001), -24, 24);
    const sp = Math.max(0, this.speed);
    this.driftAngle = Math.atan2(this.vSide, Math.max(Math.abs(this.speed), 1));
    this.driftAmount = clamp(Math.abs(this.driftAngle) / 0.48, 0, 1);
    this.drifting =
      this.speed > 8 &&
      Math.abs(this.driftAngle) > 0.12 &&
      (Math.abs(this.steer) > 0.12 || !!input.handbrake);
    this.wheelSpin += (this.speed / P.wheelRadius) * dt;

    let gear = 1;
    for (let i = 0; i < GEAR_THRESHOLDS.length; i++) if (sp > GEAR_THRESHOLDS[i]) gear = i + 2;
    this.gear = this.speed < -0.6 ? 0 : Math.min(6, gear);

    let rpm;
    if (sp < 1.2) {
      rpm = 900 + throttle * 2200;
    } else if (this.gear === 0) {
      rpm = 1400 + clamp(Math.abs(this.speed) / 15, 0, 1) * 3200;
    } else {
      const lower = this.gear <= 1 ? 0 : GEAR_THRESHOLDS[this.gear - 2];
      const upper = GEAR_THRESHOLDS[this.gear - 1] || 90;
      const ratio = clamp((sp - lower) / (upper - lower || 1), 0, 1);
      rpm = 1500 + ratio * 5900;
    }
    this.rpm = damp(this.rpm, rpm, 9, dt);

    const dot = this.forward.x * info2.tanX + this.forward.z * info2.tanZ;
    this.wrongWay = dot < -0.35 && Math.abs(this.speed) > 4;

    return this;
  }
}