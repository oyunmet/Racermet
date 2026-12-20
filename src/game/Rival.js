import * as THREE from "three";
import { clamp, damp } from "./utils";
import { updateWheels } from "./wheels";

export default class Rival {
  constructor({ track, group, startDist, lane, personality, difficulty, totalLaps, name }) {
    this.track = track;
    this.group = group;
    this.dist = startDist;
    this.lane = lane;
    this.baseLane = lane;
    this.targetLane = lane;
    this.speed = 0;
    this.lap = 0;
    this.totalLaps = totalLaps;
    this.personality = personality;
    this.difficulty = difficulty;
    this.name = name;
    this.finished = false;
    this.finishTime = null;
    this.wheelSpin = 0;
    this.yaw = 0;
    this.curvature = 0;
    this.laneChangeCooldown = 0;
    this.steerAngle = 0;
    this.isOvertaking = false;
    this.passingFor = null;
    this.passingTargetLane = null;
    this.group.rotation.order = "YXZ";
    this.wheels = group.userData?.wheels || [];
    this._place(0);
  }

  get totalDist() {
    return this.lap * this.track.length + this.dist;
  }

  _place() {
    const s = this.track.sampleAt(this.dist);
    const px = s.pos.x + s.right.x * this.lane;
    const pz = s.pos.z + s.right.z * this.lane;
    this.group.position.set(px, 0, pz);
    this.yaw = Math.atan2(s.tan.x, s.tan.z);
    this.group.rotation.y = this.yaw;
    return s;
  }

  update(dt, rivals, playerTotal, elapsed) {
    const length = this.track.length;
    const ahead = this.track.curvatureAhead(this.dist + 18, 85);
    this.curvature = ahead;

    const pace = 47 * this.personality.pace;
    const curveLoad = clamp(Math.abs(ahead) * 34, 0, 0.34);
    let target = clamp(pace * (1 - curveLoad), 16, 67) * this.difficulty;

    const gap = playerTotal - this.totalDist;
    const rubber = clamp(1 + gap * 0.00026, 0.93, 1.07);
    target *= rubber;

    // Trafiği pist turu boyunca ölç; start/finish çizgisini geçen araçlar da hesaba katılır.
    this.laneChangeCooldown = Math.max(0, this.laneChangeCooldown - dt);
    const maxLane = Math.max(0, this.track.halfWidth - 2.05);
    let blocker = null;
    let blockerGap = Infinity;
    for (const other of rivals) {
      if (other === this || other.eliminated) continue;
      // totalDist is cumulative race progress, so a car behind the
      // start/finish line must remain behind; do not wrap it into a false
      // full-lap-ahead blocker.
      const relative = other.totalDist - this.totalDist;
      if (relative > 0.5 && relative < 22 && Math.abs(other.lane - this.lane) < 2.15 && relative < blockerGap) {
        blocker = other;
        blockerGap = relative;
      }
    }

    let desiredLane = this.baseLane;
    this.isOvertaking = !!blocker;
    if (blocker) {
      // Önce iki sollama tarafını da kontrol et; dolu olan şeride dalma.
      if (this.passingFor !== blocker.name || this.laneChangeCooldown <= 0) {
        const candidates = [
          clamp(blocker.lane - 3.15, -maxLane, maxLane),
          clamp(blocker.lane + 3.15, -maxLane, maxLane),
        ].filter((lane, index, all) => all.findIndex((value) => Math.abs(value - lane) < 0.15) === index);
        const scoreLane = (candidate) => {
          let score = Math.abs(candidate - this.lane) * 0.18;
          for (const other of rivals) {
            if (other === this || other === blocker || other.eliminated) continue;
            // Keep negative gaps negative: a nearby car just behind is
            // still a lane-change hazard, not a car one race-distance ahead.
            const gapToOther = other.totalDist - this.totalDist;
            const lateralGap = Math.abs(other.lane - candidate);
            // A nearby car in the target lane is a hard block, not merely a
            // small preference penalty. Include cars just behind the rival.
            if (lateralGap < 2.35 && gapToOther > -7 && gapToOther < 19) {
              score += 1000 + (19 - Math.abs(gapToOther)) * 4;
            }
          }
          const edgeRoom = maxLane - Math.abs(candidate);
          if (edgeRoom < 0.5) score += 2;
          return score;
        };
        candidates.sort((a, b) => scoreLane(a) - scoreLane(b));
        const safestLane = candidates[0];
        if (safestLane !== undefined && scoreLane(safestLane) < 1000) {
          this.passingFor = blocker.name;
          this.passingTargetLane = safestLane;
          this.laneChangeCooldown = 0.85;
        } else {
          // Both sides are occupied: hold the current line and lift off
          // rather than steering into traffic.
          this.passingFor = blocker.name;
          this.passingTargetLane = this.lane;
          target *= 0.78;
          this.laneChangeCooldown = 0.35;
        }
      }
      desiredLane = this.passingTargetLane ?? this.lane;
      if (blockerGap < 7) target *= 0.9;
    } else {
      this.passingFor = null;
      this.passingTargetLane = null;
      const driftBack = clamp(this.baseLane - this.lane, -1.1, 1.1);
      desiredLane = this.baseLane + driftBack * 0.35;
    }

    // Rakipler pist kenarına yaklaşmaz; şerit geçişleri yumuşak ve kademelidir.
    this.targetLane = clamp(desiredLane, -maxLane, maxLane);
    this.lane = damp(this.lane, this.targetLane, blocker ? 2.15 : 1.25, dt);
    const laneError = this.targetLane - this.lane;
    const steerTarget = clamp(laneError * 0.19, -0.28, 0.28);
    this.steerAngle = damp(this.steerAngle, steerTarget, 5.5, dt);

    this.speed += clamp(target - this.speed, -26 * dt, 12 * dt);
    this.speed = clamp(this.speed, 0, 72);

    this.dist += this.speed * dt;
    if (this.dist >= length) {
      this.dist -= length;
      this.lap += 1;
      if (this.lap >= this.totalLaps && !this.finished) {
        this.finished = true;
        this.finishTime = elapsed;
      }
    }

    const s = this._place();
    const roll = clamp(-ahead * this.speed * 0.6, -0.09, 0.09);
    this.group.rotation.z = damp(this.group.rotation.z, roll, 4, dt);
    this.group.rotation.x = damp(this.group.rotation.x, clamp((this.speed - target) * 0.004, -0.03, 0.03), 3, dt);

    this.wheelSpin += (this.speed / 0.34) * dt;
    updateWheels(this.wheels, this.wheelSpin, this.steerAngle);

    const lights = this.group.userData?.lights;
    if (lights) {
      const braking = this.speed < target - 1.5;
      lights.tails.forEach((tail) => {
        tail.material.opacity = braking ? 1 : 0.55;
        tail.scale.setScalar(braking ? 1.5 : 1.05);
      });
      lights.tailLenses?.forEach((lens) => {
        lens.material.emissiveIntensity = braking ? 2.1 : 0.65;
      });
      lights.tailLeds?.forEach((led) => {
        led.material.color.setHex(braking ? 0xff8178 : 0xff251c);
      });
      if (lights.centerBrake) {
        lights.centerBrake.material.color.setHex(braking ? 0xff8178 : 0xff251c);
      }
    }
    return s;
  }

  dispose() {
    this.group.parent?.remove(this.group);
  }
}

export const PERSONALITIES = [
  { id: "aggressive", pace: 1.03, name: "Agresif" },
  { id: "cautious", pace: 0.94, name: "Temkinli" },
  { id: "balanced", pace: 0.99, name: "Dengeli" },
];

export function rivalLane(index, total) {
  const spread = 4.4;
  const t = total <= 1 ? 0 : index / (total - 1);
  return -spread + t * spread * 2;
}

export function rivalColorDistance(a, b) {
  return new THREE.Color(a).getHex() === new THREE.Color(b).getHex();
}