import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildCar } from "./carModel";
import { buildTrack, mulberry32 } from "./trackBuilder";
import { CARS, RIVAL_PAINTS, getTheme } from "./catalog";

const QUALITY = {
  low: { pixelRatio: 1, shadowSize: 1024, props: 0.5, antialias: false, shadowRadius: 1 },
  medium: { pixelRatio: 1.5, shadowSize: 2048, props: 0.8, antialias: true, shadowRadius: 2 },
  high: { pixelRatio: 2, shadowSize: 2048, props: 1, antialias: true, shadowRadius: 3 },
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function shade(hex, amount) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(amount);
  return `#${c.getHexString()}`;
}

export default class RaceEngine {
  constructor(opts = {}) {
    this.container = opts.container;
    this.trackDef = opts.track;
    this.carDef = opts.car;
    this.settings = opts.settings || {};
    this.upgrades = opts.upgrades || {};
    this.onEvent = opts.onEvent || (() => {});
    this.laps = opts.laps || this.trackDef.laps;
    this.difficulty = opts.difficulty || this.trackDef.difficulty;
    this.opponents = opts.opponents ?? 5;
    this.quality = QUALITY[this.settings.quality] || QUALITY.medium;

    this.keys = new Set();
    this.touch = { left: false, right: false, throttle: false, brake: false, nitro: false, handbrake: false };
    this.input = { throttle: 0, brake: 0, steer: 0, handbrake: false, nitro: false };

    this.paused = true;
    this.finished = false;
    this.wrecked = false;
    this.time = 0;
    this.hudAcc = 0;
    this.shake = 0;
    this.health = 100;
    this.nitro = 0.5;
    this.nitroActive = false;
    this.drifting = false;
    this.offTrack = false;
    this.takedowns = 0;
    this._contactCd = 0;
    this.driftTimer = 0;
    this.longestDrift = 0;
    this.lapTimes = [];
    this.bestLap = 0;
    this.lapStart = 0;
    this.prevIdx = 0;
    this.position = 1;
    this.steer = 0;
    this.slip = 0;
    this.camMode = 0;
    this._raf = 0;
    this._cleanup = [];
    this.rivals = [];
    this.disposed = false;
  }

  init() {
    const container = this.container;
    const q = this.quality;
    const theme = getTheme(this.trackDef.theme);

    this.renderer = new THREE.WebGLRenderer({
      antialias: q.antialias,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatio));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = theme.props === "snow" ? 1.12 : 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.touchAction = "none";
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(new THREE.Color(theme.fog), 240, 980);

    this.camera = new THREE.PerspectiveCamera(62, 1, 0.4, 3000);
    this.camTarget = new THREE.Vector3(0, 1.4, 0);

    // Ortam yansımaları (araç boyası ve camlar için)
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new RoomEnvironment();
      this.envRT = pmrem.fromScene(envScene, 0.04);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.8;
      pmrem.dispose();
    } catch {
      this.envRT = null;
    }

    // Gökyüzü kubbesi
    const skyGeo = new THREE.SphereGeometry(1600, 32, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(theme.skyTop) },
        horizonColor: { value: new THREE.Color(theme.skyHorizon) },
      },
      vertexShader: `
        varying vec3 vWorld;
        void main() {
          vWorld = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vWorld;
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        void main() {
          float h = normalize(vWorld).y;
          vec3 col = mix(horizonColor, topColor, smoothstep(-0.05, 0.55, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.sky);

    // Işık
    this.hemi = new THREE.HemisphereLight(new THREE.Color(theme.skyHorizon), new THREE.Color(theme.ground), 0.85);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(new THREE.Color(theme.sun), 2.4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
    this.sun.shadow.camera.left = -42;
    this.sun.shadow.camera.right = 42;
    this.sun.shadow.camera.top = 42;
    this.sun.shadow.camera.bottom = -42;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 220;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = q.shadowRadius;
    this.sunOffset = new THREE.Vector3(42, 78, 26);
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // Pist
    const themeColors = {
      road: theme.props === "snow" ? "#8b959f" : theme.props === "fairy" ? "#4a423d" : "#3d4146",
      barrier: theme.props === "forest" || theme.props === "olive" ? "#8b949b" : "#9aa1a8",
      ground: theme.ground,
      mountain: shade(theme.fog, 0.82),
      props: theme.props,
      wet: this.trackDef.theme === "karadeniz",
    };
    this.track = buildTrack({ ...this.trackDef, themeColors }, { props: q.props });
    this.scene.add(this.track.group);

    this.samples = this.track.samples;
    this.count = this.track.count;
    this.total = this.track.total;
    this.halfWidth = this.track.halfWidth;
    this.ramps = this.track.ramps;

    // Oyuncu
    const up = this.upgrades || {};
    const stats = this.carDef.stats;
    this.maxSpeed = (this.carDef.topSpeed / 3.6) * (1 + 0.035 * (up.engine || 0));
    this.accelPower = 8.5 + stats.accel * 0.105 + (up.engine || 0) * 0.55;
    this.brakePower = 13 + stats.brake * 0.115 + (up.brakes || 0) * 1.15;
    this.gripBonus = (up.tires || 0) * 0.05 + stats.grip * 0.0025;

    const start = this.samples[2] || this.samples[0];
    this.prevIdx = 2;
    this.player = {
      pos: start.pos.clone(),
      heading: Math.atan2(start.tangent.x, start.tangent.z),
      speed: 0,
      y: 0,
      vy: 0,
      airborne: false,
      lap: 0,
      progress: 0,
      slip: 0,
    };

    this.playerCar = buildCar({
      type: this.carDef.type,
      paint: this.paintHex,
      metal: this.paintMetal !== false,
      detail: "high",
    });
    this.playerCar.position.copy(this.player.pos);
    this.playerCar.rotation.y = this.player.heading;
    this.scene.add(this.playerCar);

    this._buildRivals();

    this._bindEvents();
    this._resize();
    this.camera.position.copy(this.player.pos).add(new THREE.Vector3(0, 4, -8));
    this.camTarget.copy(this.player.pos);

    this.clock = new THREE.Clock();
    this._loop();
    return this;
  }

  setPaint(hex, metal) {
    this.paintHex = hex;
    this.paintMetal = metal;
  }

  _buildRivals() {
    const rng = mulberry32((this.trackDef.seed || 3) + 11);
    const count = Math.max(0, Math.min(7, this.opponents));
    const startS = [16, 10, 4, -4, -10, -16, -22];

    for (let i = 0; i < count; i++) {
      const carDef = CARS[(i + 1) % CARS.length];
      const mesh = buildCar({
        type: carDef.type,
        paint: RIVAL_PAINTS[i % RIVAL_PAINTS.length],
        metal: true,
        detail: "low",
      });
      this.scene.add(mesh);
      this.rivals.push({
        s: startS[i] ?? -30 - i * 6,
        speed: this.maxSpeed * 0.2,
        lat: (i % 2 === 0 ? 1 : -1) * (1.6 + (i % 3) * 1.4),
        phase: rng() * Math.PI * 2,
        stun: 0,
        mesh,
        carDef,
        base: 0.7 + i * 0.035 + this.difficulty * 0.045,
      });
    }
  }

  _posAt(s) {
    const total = this.total;
    const t = ((s % total) + total) % total;
    const f = (t / total) * this.count;
    const i = Math.floor(f) % this.count;
    const j = (i + 1) % this.count;
    const frac = f - Math.floor(f);
    const a = this.samples[i];
    const b = this.samples[j];
    return {
      pos: a.pos.clone().lerp(b.pos, frac),
      tangent: a.tangent.clone().lerp(b.tangent, frac).normalize(),
      right: a.right.clone().lerp(b.right, frac).normalize(),
    };
  }

  _nearest(pos) {
    const n = this.count;
    let best = this.prevIdx;
    let bestD = Infinity;
    for (let k = -24; k <= 72; k++) {
      const i = (this.prevIdx + k + n) % n;
      const d = this.samples[i].pos.distanceToSquared(pos);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return { idx: best, dist: Math.sqrt(bestD) };
  }

  _bindEvents() {
    const onKeyDown = (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);
      if (e.code === "KeyC") this.toggleCamera();
    };
    const onKeyUp = (e) => this.keys.delete(e.code);
    const onBlur = () => this.keys.clear();
    const onVisibility = () => {
      if (document.hidden) {
        this.paused = true;
        this.keys.clear();
        this.onEvent({ type: "autopause" });
      }
    };

    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    this._cleanup.push(() => window.removeEventListener("keydown", onKeyDown));
    this._cleanup.push(() => window.removeEventListener("keyup", onKeyUp));
    this._cleanup.push(() => window.removeEventListener("blur", onBlur));
    this._cleanup.push(() => document.removeEventListener("visibilitychange", onVisibility));

    this.resizeObserver = new ResizeObserver(() => this._resize());
    this.resizeObserver.observe(this.container);
    this._cleanup.push(() => this.resizeObserver.disconnect());
  }

  _resize() {
    if (!this.renderer) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.pixelRatio));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  setTouch(patch) {
    Object.assign(this.touch, patch);
  }

  setPaused(value) {
    this.paused = value;
    if (!value) this.clock.getDelta();
  }

  toggleCamera() {
    this.camMode = (this.camMode + 1) % 3;
    this.onEvent({ type: "camera", data: { mode: this.camMode } });
  }

  repair() {
    this.health = 100;
    this.wrecked = false;
    this.paused = false;
    this.player.speed = Math.min(this.player.speed, 12);
  }

  _readInput() {
    const k = this.keys;
    const t = this.touch;
    const throttle = k.has("ArrowUp") || k.has("KeyW") || t.throttle ? 1 : 0;
    const brake = k.has("ArrowDown") || k.has("KeyS") || t.brake ? 1 : 0;
    const steer =
      (k.has("ArrowRight") || k.has("KeyD") || t.right ? 1 : 0) -
      (k.has("ArrowLeft") || k.has("KeyA") || t.left ? 1 : 0);
    const sens = Number(this.settings.sensitivity) || 1;
    this.input.throttle = throttle;
    this.input.brake = brake;
    this.input.steer = clamp(steer * sens, -1, 1);
    this.input.handbrake = k.has("Space") || t.handbrake;
    this.input.nitro = k.has("ShiftLeft") || k.has("ShiftRight") || t.nitro;
  }

  _groundAt(pos) {
    for (const ramp of this.ramps) {
      const dx = pos.x - ramp.start.x;
      const dz = pos.z - ramp.start.z;
      const along = dx * ramp.dir.x + dz * ramp.dir.z;
      const lat = dx * ramp.right.x + dz * ramp.right.z;
      if (along > -0.5 && along < ramp.length && Math.abs(lat) < ramp.width / 2) {
        return { y: (along / ramp.length) * ramp.height, ramp, along };
      }
    }
    return { y: 0, ramp: null, along: 0 };
  }

  _impact(severity) {
    const dmg = clamp(severity, 2, 26);
    this.health = Math.max(0, this.health - dmg);
    this.shake = Math.max(this.shake, clamp(dmg * 0.05, 0.1, 0.7));
    this.onEvent({ type: "impact", data: { damage: dmg, health: this.health } });
    if (this.health <= 0 && !this.wrecked) {
      this.wrecked = true;
      this.paused = true;
      this.player.speed = 0;
      this.onEvent({ type: "wreck", data: { health: 0 } });
    }
  }

  _lapDone() {
    const lapTime = this.time - this.lapStart;
    if (lapTime > 5) {
      this.lapTimes.push(lapTime);
      if (!this.bestLap || lapTime < this.bestLap) this.bestLap = lapTime;
    }
    this.lapStart = this.time;
  }

  _updatePlayer(dt) {
    const p = this.player;
    const inp = this.input;
    const maxSpeed = this.maxSpeed;

    this.steer += (inp.steer - this.steer) * (1 - Math.exp(-dt * 11));

    const speedRatio = p.speed / maxSpeed;
    const drifting = (inp.handbrake || Math.abs(this.steer) > 0.72) && p.speed > 14;
    this.drifting = drifting;

    let accel = 0;
    if (inp.throttle) {
      const torque = 1 - Math.pow(Math.min(1, speedRatio), 1.7);
      accel += this.accelPower * (0.32 + 0.68 * torque);
    }
    if (inp.brake) accel -= this.brakePower;
    if (inp.handbrake) accel -= 7;
    if (this.nitroActive) accel += this.accelPower * 0.9;
    accel -= p.speed * 0.042;
    if (this.offTrack) accel -= p.speed * 0.5;

    p.speed = Math.max(0, p.speed + accel * dt);
    const cap = maxSpeed * (this.nitroActive ? 1.18 : 1);
    if (p.speed > cap) p.speed += (cap - p.speed) * Math.min(1, dt * 3);

    // Nitro
    if (inp.nitro && this.nitro > 0.02 && p.speed > 4) {
      this.nitroActive = true;
      this.nitro = Math.max(0, this.nitro - dt * 0.33);
    } else {
      this.nitroActive = false;
      this.nitro = Math.min(1, this.nitro + dt * (drifting ? 0.3 : 0.04));
    }

    // Yön
    const maxSteerAngle = 0.58 / (1 + speedRatio * 1.5);
    let yawRate = (p.speed / 2.7) * Math.tan(this.steer * maxSteerAngle);
    const latCap = (16 + this.gripBonus * 22) / Math.max(6, p.speed);
    yawRate = clamp(yawRate, -latCap, latCap) * (drifting ? 1.4 : 1);
    p.heading += yawRate * dt;

    p.slip += ((drifting ? -this.steer * 0.5 : 0) - p.slip) * Math.min(1, dt * (drifting ? 2.6 : 6.5));
    const dir = p.heading + p.slip;
    p.pos.x += Math.sin(dir) * p.speed * dt;
    p.pos.z += Math.cos(dir) * p.speed * dt;

    // Pist sınırları
    const near = this._nearest(p.pos);
    const sample = this.samples[near.idx];
    const dx = p.pos.x - sample.pos.x;
    const dz = p.pos.z - sample.pos.z;
    const lateral = dx * sample.right.x + dz * sample.right.z;
    this.offTrack = Math.abs(lateral) > this.halfWidth - 0.8;

    const limit = this.halfWidth + 1.0;
    if (Math.abs(lateral) > limit) {
      const excess = Math.abs(lateral) - limit;
      p.pos.x -= sample.right.x * Math.sign(lateral) * excess;
      p.pos.z -= sample.right.z * Math.sign(lateral) * excess;
      if (p.speed > 9) this._impact(excess * 3 + p.speed * 0.22);
      p.speed *= 0.55;
    }

    // Rampalar
    const ground = this._groundAt(p.pos);
    if (!p.airborne) {
      if (ground.ramp && ground.along > ground.ramp.length * 0.82 && p.speed > 5) {
        p.airborne = true;
        p.vy = p.speed * (ground.ramp.height / ground.ramp.length) * 1.15 + 2.5;
        this.onEvent({ type: "jump" });
      } else {
        p.y = ground.y;
        p.vy = 0;
      }
    }
    if (p.airborne) {
      p.vy -= 22 * dt;
      p.y += p.vy * dt;
      if (p.y <= ground.y) {
        const impact = Math.abs(p.vy);
        p.y = ground.y;
        p.vy = 0;
        p.airborne = false;
        this.shake = Math.max(this.shake, clamp(impact * 0.035, 0.1, 0.55));
        this.onEvent({ type: "land", data: { force: impact } });
      }
    }

    // Tur sayımı
    if (this.prevIdx > this.count * 0.72 && near.idx < this.count * 0.28) {
      p.lap += 1;
      this._lapDone();
    } else if (this.prevIdx < this.count * 0.28 && near.idx > this.count * 0.72 && p.lap > 0) {
      p.lap -= 1;
    }
    this.prevIdx = near.idx;
    p.progress = p.lap * this.total + sample.dist;

    // Drift süresi
    if (drifting && p.speed > 16) {
      this.driftTimer += dt;
      this.longestDrift = Math.max(this.longestDrift, this.driftTimer);
    } else {
      this.driftTimer = 0;
    }

    // Görsel güncelleme
    this.playerCar.position.set(p.pos.x, p.y, p.pos.z);
    this.playerCar.rotation.y = p.heading;

    const ud = this.playerCar.userData;
    const body = ud.bodyGroup;
    const targetRoll = -this.steer * Math.min(1, p.speed / 26) * 0.11;
    const targetPitch = (inp.brake ? 0.05 : 0) - (inp.throttle ? 0.028 : 0);
    body.rotation.z += (targetRoll - body.rotation.z) * Math.min(1, dt * 6);
    body.rotation.x += (targetPitch - body.rotation.x) * Math.min(1, dt * 6);

    const spin = (p.speed / Math.max(0.2, ud.radius)) * dt;
    for (const wheel of ud.wheels) wheel.rotation.x += spin;
    for (const pivot of ud.frontPivots) pivot.rotation.y = this.steer * 0.42;

    ud.brakeMat.emissiveIntensity = inp.brake ? 3 : 0.65;
    if (ud.shadow) ud.shadow.material.opacity = p.airborne ? 0.35 : 0.9;

    if (p.lap >= this.laps && !this.finished) {
      this._finish();
    }
  }

  _rivalTarget(r) {
    const look = this._posAt(r.s + 42);
    const now = this._posAt(r.s);
    const dot = clamp(now.tangent.dot(look.tangent), -1, 1);
    const curveFactor = 1 - (Math.acos(dot) / Math.PI) * 0.9;
    let target = this.maxSpeed * r.base * curveFactor;

    const gap = this.player.progress - r.s;
    if (gap > 160) target *= 1.05;
    else if (gap < -160) target *= 0.965;

    if (r.stun > 0) target = 0;
    return Math.max(0, target);
  }

  _updateRivals(dt) {
    if (this._contactCd > 0) this._contactCd = Math.max(0, this._contactCd - dt);
    for (const r of this.rivals) {
      if (r.stun > 0) r.stun = Math.max(0, r.stun - dt);
      const target = this._rivalTarget(r);
      r.speed += (target - r.speed) * Math.min(1, dt * 1.6);
      r.s += r.speed * dt;

      const p = this._posAt(r.s);
      const weave = Math.sin(r.s * 0.02 + r.phase) * 1.8;
      const lat = clamp(r.lat + weave, -this.halfWidth + 2, this.halfWidth - 2);
      r.mesh.position.copy(p.pos).addScaledVector(p.right, lat);
      r.mesh.rotation.y = Math.atan2(p.tangent.x, p.tangent.z);
      r.progress = r.s;

      // Oyuncu ile temas
      const dx = this.player.pos.x - r.mesh.position.x;
      const dz = this.player.pos.z - r.mesh.position.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < 5.2) {
        const dist = Math.sqrt(distSq) || 1;
        const nx = dx / dist;
        const nz = dz / dist;
        const closing = this.player.speed - r.speed;
        this.player.pos.x += nx * 0.9;
        this.player.pos.z += nz * 0.9;
        if (closing > 6) {
          r.stun = 1.5;
          r.speed *= 0.4;
          this.nitro = Math.min(1, this.nitro + 0.18);
          this.takedowns += 1;
          this.shake = Math.max(this.shake, 0.4);
          this.onEvent({ type: "takedown" });
        } else {
          this.player.speed *= 0.78;
          if (this._contactCd <= 0) {
            this._impact(6);
            this._contactCd = 0.9;
          }
        }
      }
    }

    let ahead = 0;
    for (const r of this.rivals) if (r.progress > this.player.progress) ahead += 1;
    this.position = ahead + 1;
  }

  _clampToRoad(pos) {
    const n = this.count;
    let best = this.prevIdx;
    let bestD = Infinity;
    for (let k = -30; k <= 30; k++) {
      const i = (this.prevIdx + k + n) % n;
      const d = this.samples[i].pos.distanceToSquared(pos);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    const s = this.samples[best];
    const dx = pos.x - s.pos.x;
    const dz = pos.z - s.pos.z;
    const lat = dx * s.right.x + dz * s.right.z;
    const maxLat = this.halfWidth + 0.5;
    if (Math.abs(lat) > maxLat) {
      const push = Math.abs(lat) - maxLat;
      pos.x -= s.right.x * Math.sign(lat) * push;
      pos.z -= s.right.z * Math.sign(lat) * push;
    }
    return pos;
  }

  _updateCamera(dt) {
    const p = this.player;
    const forward = new THREE.Vector3(Math.sin(p.heading), 0, Math.cos(p.heading));
    const dist = this.camMode === 2 ? 11.5 : this.camMode === 1 ? 0.2 : 6.8;
    const height = this.camMode === 2 ? 4.6 : this.camMode === 1 ? 1.18 : 2.4;

    const desired = this._clampToRoad(p.pos.clone().addScaledVector(forward, -dist));
    desired.y = p.y + height;
    const k = 1 - Math.exp(-dt * (this.camMode === 1 ? 26 : 6.5));
    this.camera.position.lerp(desired, k);

    const look = p.pos.clone().addScaledVector(forward, this.camMode === 1 ? 14 : 7.5);
    look.y = p.y + (this.camMode === 1 ? 1.15 : 1.35);
    this.camTarget.lerp(look, 1 - Math.exp(-dt * 9));
    this.camera.lookAt(this.camTarget);

    if (this.settings.shake && this.shake > 0.002) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake *= 0.9;
    }

    const speedRatio = Math.min(1, p.speed / this.maxSpeed);
    const targetFov = 60 + speedRatio * 18 + (this.nitroActive ? 6 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 4);
      this.camera.updateProjectionMatrix();
    }
  }

  _emitHud() {
    const p = this.player;
    const ratio = p.speed / this.maxSpeed;
    const gear = clamp(Math.floor(ratio * 6) + 1, 1, 6);
    this.onEvent({
      type: "hud",
      data: {
        speed: Math.round(p.speed * 3.6),
        gear,
        rpm: clamp((ratio * 6) % 1 + 0.12, 0, 1),
        nitro: this.nitro,
        nitroActive: this.nitroActive,
        health: this.health,
        lap: clamp(p.lap + 1, 1, this.laps),
        laps: this.laps,
        position: this.position,
        total: this.rivals.length + 1,
        time: Math.round(this.time * 1000),
        bestLap: Math.round(this.bestLap * 1000),
        drifting: this.drifting,
        offTrack: this.offTrack,
        airborne: p.airborne,
        camMode: this.camMode,
        takedowns: this.takedowns,
      },
    });
  }

  _finish() {
    this.finished = true;
    this.paused = true;
    const totalTime = this.lapTimes.reduce((a, b) => a + b, 0) || this.time;
    const best = this.lapTimes.length ? Math.min(...this.lapTimes) : this.time;
    this.onEvent({
      type: "finish",
      data: {
        position: this.position,
        total: this.rivals.length + 1,
        time: Math.round(totalTime * 1000),
        bestLap: Math.round(best * 1000),
        takedowns: this.takedowns,
        drift: Math.round(this.longestDrift * 1000),
        laps: this.lapTimes.slice(),
      },
    });
  }

  _loop() {
    this._raf = requestAnimationFrame(() => this._loop());
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);

    if (this.paused) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    this.time += dt;
    this._readInput();
    this._updatePlayer(dt);
    this._updateRivals(dt);
    this._updateCamera(dt);

    this.sun.position.copy(this.player.pos).add(this.sunOffset);
    this.sun.target.position.copy(this.player.pos);
    this.sun.target.updateMatrixWorld();

    this.hudAcc += dt;
    if (this.hudAcc > 0.08) {
      this.hudAcc = 0;
      this._emitHud();
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this._raf);
    for (const fn of this._cleanup) {
      try {
        fn();
      } catch {
        /* yoksay */
      }
    }
    this._cleanup = [];

    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        const material = obj.material;
        if (!material) return;
        const list = Array.isArray(material) ? material : [material];
        for (const mat of list) {
          for (const value of Object.values(mat)) {
            if (value && value.isTexture) value.dispose();
          }
          mat.dispose();
        }
      });
      this.scene.clear();
    }

    if (this.envRT) this.envRT.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      const canvas = this.renderer.domElement;
      if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
  }
}