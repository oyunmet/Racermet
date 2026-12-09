import * as THREE from "three";
import { buildTrack } from "./trackBuilder";
import { createCarModel } from "./carModel";
import { ParticlePool } from "./particles";
import { carPerformance, getCar, getPaint } from "./cars";
import { createEnvMap } from "./environment";
import { effectiveStats } from "./upgrades";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

const GRIP_ACCEL = 30;
const NITRO_DRAIN = 30;

const RIVALS = [
  { name: "Kaan", carId: "kayra" },
  { name: "Elif", carId: "bozkurt" },
  { name: "Mert", carId: "sultan" },
  { name: "Deniz", carId: "efsane" },
  { name: "Selin", carId: "tulparx" },
];

export class RaceEngine {
  constructor({
    canvas,
    trackDef,
    carId,
    paintId,
    settings,
    rivalSkill = 0.95,
    laps = 3,
    onState,
    onFinish,
  }) {
    this.canvas = canvas;
    this.onState = onState;
    this.onFinish = onFinish;
    this.laps = laps;
    this.rivalSkill = rivalSkill;
    this.quality = settings?.quality || "medium";
    this.running = true;
    this.paused = false;
    this.phase = "countdown";
    this.countdown = 3.9;
    this.elapsed = 0;
    this.hudAcc = 0;
    this.shake = 0;
    this.message = null;
    this.finishDelay = 0;
    this.finishSent = false;
    this.driftScore = 0;
    this.pickups = 0;
    this.t = 0;
    this.autoAccel = settings?.autoAccel === true;
this.playerUpgrades = settings?.playerUpgrades || null;
    this.input = { steer: 0, brake: false, nitro: false, throttle: 0 };

    this._initScene();
    this._initRenderer();
    this.track = buildTrack(trackDef, this.quality);
    this.scene.add(this.track.group);
    this.scene.fog = new THREE.Fog(
      trackDef.fog.color,
      trackDef.fog.near,
      trackDef.fog.far
    );
    this.scene.background = new THREE.Color(trackDef.fog.color);
    this._initParticles();
    this._buildCars(carId, paintId);
    this._bindResize();

    this.clock = new THREE.Clock();
    this._loop = this._loop.bind(this);
    this._raf = requestAnimationFrame(this._loop);
  }

  /* -------------------------------------------------- setup */

  _initRenderer() {
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const pr =
      this.quality === "low" ? 0.75 : this.quality === "high" ? Math.min(dpr, 2) : Math.min(dpr, 1.4);
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: this.quality !== "low",
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(pr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this._resize();
    this._initEnvironment();
  }

  _initEnvironment() {
    this.envMap = createEnvMap(this.renderer, {
      top: "#2f6bb5",
      mid: "#bcdcf5",
      low: "#e6ddcd",
      bottom: "#6d6a60",
      sun: { x: 150, y: 92, r: 78, color: "255,246,220" },
    });
    this.scene.environment = this.envMap;
    this.scene.environmentIntensity = 0.9;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(66, 16 / 9, 0.3, 5000);
    this.camera.position.set(0, 6, -14);
  }

  _initParticles() {
    const count = this.quality === "low" ? 90 : this.quality === "high" ? 260 : 170;
    this.smoke = new ParticlePool(this.scene, {
      max: count,
      additive: false,
      gravity: -1.5,
      drag: 1.8,
    });
    this.sparks = new ParticlePool(this.scene, {
      max: Math.round(count * 0.7),
      additive: true,
      gravity: 16,
      drag: 0.6,
    });
  }

  _buildCars(carId, paintId) {
    const playerCar = getCar(carId);
    const paint = getPaint(paintId || playerCar.defaultPaint);
    this.cars = [];
    this.finishOrder = [];

    const grid = [
      { ...RIVALS[2], isPlayer: false },
      { ...RIVALS[0], isPlayer: false },
      { ...RIVALS[4], isPlayer: false },
      { ...RIVALS[1], isPlayer: false },
      { ...RIVALS[3], isPlayer: false },
      { name: "SEN", carId: playerCar.id, isPlayer: true },
    ];

    grid.forEach((entry, i) => {
      const car = getCar(entry.carId);
      const cp = entry.isPlayer ? paint : getPaint(car.defaultPaint);
      const model = createCarModel({ body: cp.body, accent: cp.accent, detail: !!entry.isPlayer });
      this.scene.add(model.group);

      let statCar = car;
      if (entry.isPlayer && this.playerUpgrades) {
        statCar = { ...car, stats: effectiveStats(car.stats, this.playerUpgrades) };
      }
      const perf = carPerformance(statCar);
const c = {
        id: i,
        name: entry.name,
        carId: car.id,
        isPlayer: !!entry.isPlayer,
        perf,
        baseMax: perf.maxSpeed,
        skillFactor: entry.isPlayer ? 1 : this.rivalSkill * (0.99 + i * 0.006),
        startS: -(grid.length - 1 - i) * 8,
        dist: 0,
        s: 0,
        lateral: (i % 2 === 0 ? -1 : 1) * (2.6 + Math.floor(i / 2) * 2.6),
        heading: 0,
        speed: 0,
        nitro: entry.isPlayer ? 35 : 40,
        nitroActive: false,
        drifting: false,
        sliding: false,
        airborne: false,
        airY: 0,
        airVy: 0,
        rollT: 0,
        rollDur: 0,
        rollAngle: 0,
        rampRef: null,
        stun: 0,
        finished: false,
        finishTime: 0,
        model: model.group,
        shell: model.shell,
        wheels: model.wheels,
        frontPivots: model.frontPivots,
        flames: model.flames,
        brakeLights: model.brakeLights,
        aiTimer: Math.random() * 2,
        targetLateral: 0,
        aiSteer: 0,
        aiNitro: false,
        seed: Math.random() * 10,
        _takedownCd: 0,
        _nearMissCd: 0,
        _hazardCd: 0,
        health: 100,
        wrecked: false,
        damageFlash: 0,

      };
      this.cars.push(c);
    });

    this.player = this.cars.find((c) => c.isPlayer);
    this._placeCar(this.player, 0);
    this.cars.forEach((c) => this._placeCar(c, 0));
    this._updateCamera(0.016, true);
  }

  _bindResize() {
    this._onResize = () => this._resize();
    window.addEventListener("resize", this._onResize);
    window.addEventListener("orientationchange", this._onResize);
  }

  _resize() {
    const parent = this.canvas.parentElement;
    const w = parent?.clientWidth || window.innerWidth;
    const h = parent?.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    if (!this.camera) return;
    this.camera.aspect = w / Math.max(h, 1);
    this.baseFov = this.camera.aspect < 1 ? 84 : 66;
    this.camera.updateProjectionMatrix();
  }

  /* -------------------------------------------------- input */

  setSteer(v) {
    this.input.steer = clamp(v, -1, 1);
  }

  setBrake(v) {
    this.input.brake = !!v;
  }

  setNitro(v) {
    this.input.nitro = !!v;
  }

  setThrottle(v) {
    this.input.throttle = clamp(v, 0, 1);
  }

  pause() {
    this.paused = true;
    this.input.steer = 0;
    this.input.brake = false;
    this.input.nitro = false;
    this.input.throttle = 0;
  }

  resume() {
    this.paused = false;
    this.clock.getDelta();
  }repair() {
 if (!this.player) return;
 this.player.health = 100;
 this.player.wrecked = false;
 if (this.phase === "wrecked") this.phase = "race";
 }
 forceFinish() {
 this.finishDelay = 0.1;
 }

  dispose() {
    this.running = false;
    cancelAnimationFrame(this._raf);
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("orientationchange", this._onResize);
  document.removeEventListener("visibilitychange", this._onVisibility);  this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose?.();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose?.());
      }
    });
    this.envMap?.dispose?.();
    this.renderer.dispose();
  }

  /* -------------------------------------------------- loop */

  _loop() {
    if (!this.running) return;
    this._raf = requestAnimationFrame(this._loop);
   this._onVisibility = () => {
 if (document.hidden) this.pause();
 };
 document.addEventListener("visibilitychange", this._onVisibility); const dt = Math.min(this.clock.getDelta(), 0.05);
    if (!this.paused) this._update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  _update(dt) {
    this.t += dt;
    if (this.phase === "countdown") {
      this.countdown -= dt;
      if (this.countdown <= 0) {
        this.phase = "race";
        this._say("GİT!", "");
      }
    } else {
      this.elapsed += dt;
    }

    if (this.message) {
      this.message.t -= dt;
      if (this.message.t <= 0) this.message = null;
    }

    for (const c of this.cars) {
      if (!c.isPlayer) this._updateAI(c, dt);
      this._updateCar(c, dt);
    }

    this._collisions(dt);
    this._updateObjects(dt);
    this._updateParticles(dt);
    this._updateCamera(dt);

    this.smoke.update(dt);
    this.sparks.update(dt);

    if (this.finishDelay > 0) {
      this.finishDelay -= dt;
      if (this.finishDelay <= 0 && !this.finishSent) {
        this.finishSent = true;
        this._emitResults();
      }
    }

    this.hudAcc += dt;
    if (this.hudAcc > 1 / 18) {
      this.hudAcc = 0;
      this._emitState();
    }
  }

  _say(text, sub = "") {
    this.message = { text, sub, t: 1.7 };
  }

 _updateAI(c, dt) {
 const room = this.track.halfWidth - 3.2;
 // viraj okuma: ilerideki eğriye göre ideal çizgi
 const ahead = this.track.sampleAt(c.s + 18);
 const racingLine = clamp(
 -Math.sign(ahead.curv || 0) * Math.min(Math.abs(ahead.curv || 0) * 2600, room),
 -room,
 room
 );
 // sollama / savunma: yakın rakipten yana kaç
 let avoid = 0;
 for (const o of this.cars) {
 if (o === c) continue;
 const gap = o.dist - c.dist;
 if (gap > 0 && gap < 13 && Math.abs(o.lateral - c.lateral) < 3) {
 avoid += (c.lateral >= o.lateral ? 1 : -1) * 4;
 }
 }
 // oyuncuya baskı: yakınsa önünü kesmeye çalış
 let block = 0;
 if (c.skillFactor > 0.97 && this.player) {
 const pd = this.player.dist - c.dist;
 if (Math.abs(pd) < 18) block = (this.player.lateral - c.lateral) * 0.25;
 }
 c.targetLateral = clamp(racingLine + avoid + block, -room, room);
 c.aiSteer = clamp((c.targetLateral - c.lateral) * 0.5, -1, 1);
 c.nitro = Math.min(100, c.nitro + 6 * dt);
 const straight = Math.abs(ahead.curv || 0) < 0.0009;
 c.aiNitro = c.nitro > 45 && straight && Math.sin(this.elapsed * 0.7 + c.seed) > 0.4;
 }
    // ---- nitro
    const wantNitro = input.nitro && c.nitro > 1 && !c.airborne && active;
    c.nitroActive = wantNitro;
    if (wantNitro) c.nitro = Math.max(0, c.nitro - NITRO_DRAIN * dt);

    // ---- target speed
    let maxSpeed = c.baseMax * (c.nitroActive ? c.perf.nitroPower : 1);
    if (!c.isPlayer) {
      const gap = this.player.dist - c.dist;
      const rb = clamp(gap / 240, -0.12, 0.17);
      maxSpeed *= (1 + rb) * c.skillFactor;
    }
    if (c.stun > 0) maxSpeed *= 0.42;
    if (c.airborne) maxSpeed *= 0.96;
    if (!active) maxSpeed = 0;

    const throttle = c.isPlayer
      ? this.autoAccel
        ? input.brake
          ? 0
          : 1
        : input.throttle || 0
      : 1;

    if (active) {
      if (input.brake && !c.airborne) {
        c.speed = Math.max(0, c.speed - 34 * dt);
      } else if (throttle > 0.02 && !c.airborne) {
        const a = c.perf.accel * Math.max(0, 1 - c.speed / Math.max(maxSpeed, 1)) * throttle;
        c.speed += a * dt * 1.6;
        c.speed = Math.min(c.speed, maxSpeed);
      } else if (!c.airborne) {
        c.speed = Math.max(0, c.speed - (2.4 + c.speed * 0.11) * dt);
      }
    } else {
      c.speed = Math.max(0, c.speed - 26 * dt);
    }

    // ---- steering
    const speedK = clamp(c.speed / 14, 0, 1);
    let steerRate = c.perf.steer * speedK * (1 - 0.4 * clamp(c.speed / c.baseMax, 0, 1));
    if (c.drifting) steerRate *= 1.3;
    if (c.stun > 0) steerRate *= 0.3;
    if (c.airborne) steerRate *= 0.45;

    if (Math.abs(input.steer) > 0.06) {
      c.heading += input.steer * steerRate * dt;
    } else {
      c.heading = damp(c.heading, 0, 3.2, dt);
    }
    c.heading = clamp(c.heading, -0.6, 0.6);

    c.drifting =
      active &&
      !c.airborne &&
      c.speed > 16 &&
      Math.abs(input.steer) > 0.5 &&
      (input.brake || Math.abs(c.heading) > 0.26);

    // ---- curvature grip limit
    c.sliding = false;
    if (!c.airborne && c.stun <= 0) {
      const ac = Math.abs(smp.curv);
      if (ac > 0.0005) {
        const vLim = Math.sqrt(GRIP_ACCEL / ac);
        if (c.speed > vLim) {
          const excess = (c.speed - vLim) / vLim;
          c.lateral -= Math.sign(smp.curv) * excess * c.speed * 0.32 * dt;
          c.speed -= excess * 12 * dt;
          c.sliding = true;
        }
      }
    }

    // ---- forward motion
    const cosH = Math.cos(c.heading);
    const sinH = Math.sin(c.heading);
    const dirx = smp.tx * cosH + smp.rx * sinH;
    const dirz = smp.tz * cosH + smp.rz * sinH;
    const travel = c.speed * cosH * dt;
    c.dist += travel;
    c.lateral += c.speed * sinH * dt;

    // ---- walls
    const maxLat = this.track.halfWidth - 1.2;
    if (Math.abs(c.lateral) > maxLat) {
      const sideSign = Math.sign(c.lateral);
      c.lateral = sideSign * maxLat;
      c.heading *= -0.12;
      c.speed *= 0.976;
      if (c.isPlayer) {
        this.shake = Math.max(this.shake, 0.4);
        if (Math.random() < 0.7) {
          const wx = smp.x + smp.rx * c.lateral;
          const wz = smp.z + smp.rz * c.lateral;
          for (let i = 0; i < 3; i++) {
            this.sparks.spawn(
              wx,
              0.6 + Math.random() * 0.5,
              wz,
              (Math.random() - 0.5) * 8,
              2 + Math.random() * 6,
              (Math.random() - 0.5) * 8,
              0xffb347,
              0.35,
              0.45
            );
          }
        }
      }
    }

    // ---- ramps & air
    let onRamp = null;
    for (const r of this.track.ramps) {
      if (c.s >= r.s0 && c.s < r.s1) {
        onRamp = r;
        break;
      }
    }

    if (c.airborne) {
      c.airY += c.airVy * dt;
      c.airVy -= 25 * dt;
      c.rollT += dt;
      if (c.rollDur > 0) {
        c.rollAngle = clamp(c.rollT / c.rollDur, 0, 1) * Math.PI * 2;
      }
      if (c.airY <= 0) {
        c.airY = 0;
        c.airborne = false;
        c.rollAngle = 0;
        if (c.rollDur > 0) {
          if (c.isPlayer) {
            c.nitro = Math.min(100, c.nitro + 26);
            this.driftScore += 150;
            this._say("TAKLA!", "+150 · nitro dolu");
          }
        }
        c.rollDur = 0;
        if (c.isPlayer) {
          this.shake = Math.max(this.shake, 0.45);
          for (let i = 0; i < 10; i++) {
            this.smoke.spawn(
              c.model.position.x + (Math.random() - 0.5) * 2,
              0.2,
              c.model.position.z + (Math.random() - 0.5) * 3,
              (Math.random() - 0.5) * 5,
              1.4 + Math.random() * 2,
              (Math.random() - 0.5) * 5,
              0xcfd6e0,
              0.9,
              0.7
            );
          }
        }
      }
    } else if (onRamp) {
      const k = clamp((c.s - onRamp.s0) / (onRamp.s1 - onRamp.s0), 0, 1);
      c.airY = onRamp.height * Math.pow(k, 1.5);
     const k = clamp((c.s - onRamp.s0) / (onRamp.s1 - onRamp.s0), 0, 1);
 c.airY = onRamp.height * Math.pow(k, 1.5);
 c.rampRef = onRamp;
 if (k > 0.9 && c.speed > 4 && !c.airborne) {
 c.airborne = true;
 const slope = onRamp.slope || 0.35;
 c.airVy = c.speed * slope * (onRamp.launchBoost || 1.15) + 2.5;
 c.rollDur = c.speed > 30 ? 1.1 : 0;
 c.rollT = 0;
 c.rollAngle = 0;
 c.airY = onRamp.height;
 c.rampRef = null;
 }
 } else {
 c.airY = 0;
 c.rampRef = null;
 }

    // ---- nitro from drifting
    if (c.drifting) {
      c.nitro = Math.min(100, c.nitro + 17 * dt);
      if (c.isPlayer) this.driftScore += 24 * dt;
    }

    // ---- visuals
    this._placeCar(c, dt, dirx, dirz, input);

    // ---- finish
    const total = this.laps * this.track.length;
    if (active && c.dist >= total) {
      c.finished = true;
      c.finishTime = this.elapsed;
      this.finishOrder.push(c);
      if (c.isPlayer) {
        this.finishDelay = 1.5;
      }
    }
  }

  _placeCar(c, dt, dirx, dirz, input) {
    c.s = c.startS + c.dist;
    const smp = this.track.sampleAt(c.s);
    const px = smp.x + smp.rx * c.lateral;
    const pz = smp.z + smp.rz * c.lateral;
    c.model.position.set(px, c.airY, pz);
    if (dirx === undefined) {
      const cosH = Math.cos(c.heading);
      const sinH = Math.sin(c.heading);
      dirx = smp.tx * cosH + smp.rx * sinH;
      dirz = smp.tz * cosH + smp.rz * sinH;
    }
    c.model.rotation.set(0, Math.atan2(dirx, dirz), c.rollAngle);

    const lean = (input?.steer || 0) * clamp(c.speed / 40, 0, 1) * 0.07;
    c.shell.rotation.z = damp(c.shell.rotation.z, -lean, 8, dt);
    c.shell.rotation.x = damp(c.shell.rotation.x, c.drifting ? -0.03 : 0, 8, dt);

    const spin = (c.speed * dt) / 0.37;
    c.wheels.forEach((w) => {
      w.rotation.x += spin;
    });
    c.frontPivots.forEach((p) => {
      p.rotation.y = c.heading * 0.7;
    });

    c.flames.forEach((f, i) => {
      f.visible = c.nitroActive;
      if (c.nitroActive) {
        const s = 0.8 + Math.random() * 0.5;
        f.scale.set(1, 1, s);
        f.position.z = -2.45 - s * 0.18 + i * 0;
      }
    });

    const braking = !!input?.brake;
    c.brakeLights.forEach((m) => {
      m.material.color.setHex(braking ? 0xff6a7a : 0xff2b3d);
    });
  }

  /* -------------------------------------------------- coins & hazards */

  _updateObjects(dt) {
    const L = this.track.length;
    const p = this.player;
    const racing = this.phase === "race" && !p.finished;

    for (const c of this.track.pickups) {
      if (c.taken) continue;
      c.mesh.rotation.y += dt * 3.4;
      c.mesh.position.y = 1.2 + Math.sin(this.t * 2.6 + c.phase) * 0.13;
      if (!racing) continue;
      const rel = (((p.s - c.s) % L) + L) % L;
      const ds = Math.min(rel, L - rel);
      if (ds < 2.4 && Math.abs(p.lateral - c.lateral) < 2.2) {
        c.taken = true;
        c.mesh.visible = false;
        this.pickups += 1;
        p.nitro = Math.min(100, p.nitro + 4);
        for (let i = 0; i < 4; i++) {
          this.sparks.spawn(
            c.mesh.position.x,
            c.mesh.position.y,
            c.mesh.position.z,
            (Math.random() - 0.5) * 5,
            2 + Math.random() * 4,
            (Math.random() - 0.5) * 5,
            0xffd257,
            0.5,
            0.5
          );
        }
      }
    }

    if (!racing) return;
    if (p._hazardCd > 0) {
      p._hazardCd -= dt;
      return;
    }
    for (const h of this.track.hazards) {
      const rel = (((p.s - h.s) % L) + L) % L;
      const ds = Math.min(rel, L - rel);
      if (ds < 2.4 && Math.abs(p.lateral - h.lateral) < 2.0) {
        p._hazardCd = 1.2;
        p.speed *= 0.5;
        p.stun = Math.max(p.stun, 0.7);
        p.lateral += (p.lateral > h.lateral ? 1 : -1) * 1.1;
        this.shake = Math.max(this.shake, 0.75);
        this._say("ENGELE ÇARPTIN", "hız kesildi");
        for (let i = 0; i < 10; i++) {
          this.sparks.spawn(
            p.model.position.x + (Math.random() - 0.5) * 1.6,
            0.7,
            p.model.position.z + (Math.random() - 0.5) * 1.6,
            (Math.random() - 0.5) * 7,
            2 + Math.random() * 5,
            (Math.random() - 0.5) * 7,
            0xffa347,
            0.4,
            0.5
          );
        }
        break;
      }
    }
  }

  /* -------------------------------------------------- collisions */

  _collisions(dt) {
    const cars = this.cars;
    for (let i = 0; i < cars.length; i++) {
      for (let j = i + 1; j < cars.length; j++) {
        const a = cars[i];
        const b = cars[j];
        const ds = Math.abs(a.s - b.s);
        const dl = Math.abs(a.lateral - b.lateral);
        if (ds < 3.6 && dl < 2.05) {
          const dir = Math.sign(a.lateral - b.lateral) || 1;
          const push = (2.05 - dl) * 0.55;
          a.lateral += dir * push;
          b.lateral -= dir * push;
          const closing = Math.abs(a.speed - b.speed);
 const dmg = Math.min(14, closing * 0.25 + 3);
 a.health = Math.max(0, a.health - dmg * 0.4);
 b.health = Math.max(0, b.health - dmg * 0.4);
 a.damageFlash = b.damageFlash = 0.22;
 const striker = a.isPlayer ? a : b.isPlayer ? b : null;
 const victim = striker === a ? b : a;
 if (striker && striker._takedownCd <= 0 && striker.speed > victim.speed) {
 striker.nitro = Math.min(100, striker.nitro + 18);
 striker._takedownCd = 1.4;
 this.driftScore += 120;
 this._say("TAKEDOWN!", "+nitro");
 }

          let attacker = null;
          let victim = null;
          if (a.speed > b.speed + 5 && a.dist > b.dist) {
            attacker = a;
            victim = b;
          } else if (b.speed > a.speed + 5 && b.dist > a.dist) {
            attacker = b;
            victim = a;
          }

          if (attacker && victim && victim.stun <= 0 && attacker._takedownCd <= 0) {
            victim.stun = 1.3;
            victim.speed *= 0.5;
            victim.heading += (Math.random() - 0.5) * 0.5;
            attacker._takedownCd = 1.6;
            attacker.nitro = Math.min(100, attacker.nitro + 20);
            if (attacker.isPlayer) {
              this.driftScore += 250;
              this._say("TAKEDOWN!", "+250 · nitro +20");
              this.shake = Math.max(this.shake, 0.6);
            }
          } else {
            a.speed *= 0.95;
            b.speed *= 0.95;
            if (a.isPlayer || b.isPlayer) this.shake = Math.max(this.shake, 0.3);
          }
        }

        // near miss bonus for the player
        if (this.player === a || this.player === b) {
          const other = this.player === a ? b : a;
          const pds = Math.abs(this.player.s - other.s);
          const pdl = Math.abs(this.player.lateral - other.lateral);
          if (pds > 3.6 && pds < 7.5 && pdl > 2.05 && pdl < 5.5 && this.player._nearMissCd <= 0) {
            this.player._nearMissCd = 1.4;
            this.player.nitro = Math.min(100, this.player.nitro + 6);
            this.driftScore += 40;
            this._say("YAKIN GEÇİŞ", "+6 nitro");
          }
        }
      }
    }
  }

  /* -------------------------------------------------- fx */

  _updateParticles(dt) {
    const p = this.player;
    if (p.drifting && Math.random() < 0.85) {
      const smp = this.track.sampleAt(p.s);
      for (const side of [-1, 1]) {
        const lat = p.lateral + side * 0.9;
        this.smoke.spawn(
          smp.x + smp.rx * lat - smp.tx * 1.6,
          0.25,
          smp.z + smp.rz * lat - smp.tz * 1.6,
          (Math.random() - 0.5) * 3,
          1 + Math.random() * 1.6,
          (Math.random() - 0.5) * 3,
          0xdfe6f0,
          1.05,
          0.75
        );
      }
    }
    if (p.nitroActive && Math.random() < 0.6) {
      const smp = this.track.sampleAt(p.s);
      this.sparks.spawn(
        smp.x + smp.rx * p.lateral - smp.tx * 2.6,
        0.55,
        smp.z + smp.rz * p.lateral - smp.tz * 2.6,
        -smp.tx * 6,
        1.5,
        -smp.tz * 6,
        0x5fd0ff,
        0.7,
        0.3
      );
    }
  }

  _updateCamera(dt, instant = false) {
    const p = this.player;
    const smp = this.track.sampleAt(p.s);
    const cosH = Math.cos(p.heading);
    const sinH = Math.sin(p.heading);
    const dirx = smp.tx * cosH + smp.rx * sinH;
    const dirz = smp.tz * cosH + smp.rz * sinH;
    const speedK = clamp(p.speed / p.baseMax, 0, 1);

    const dist = 9.4 + speedK * 2.4 + (p.nitroActive ? 2.4 : 0);
    const height = 4.1 + speedK * 0.6;
    const tx = p.model.position.x - dirx * dist;
    const ty = p.model.position.y + height;
    const tz = p.model.position.z - dirz * dist;

    if (instant) {
      this.camera.position.set(tx, ty, tz);
    } else {
      this.camera.position.x = damp(this.camera.position.x, tx, 7, dt);
      this.camera.position.y = damp(this.camera.position.y, ty, 7, dt);
      this.camera.position.z = damp(this.camera.position.z, tz, 7, dt);
    }

    if (this.shake > 0 && !instant) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.8;
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.5;
      this.shake = Math.max(0, this.shake - dt * 2.4);
    }
    if (p.drifting && !instant) {
      this.camera.position.x += (Math.random() - 0.5) * 0.12;
    }

    this.camera.lookAt(
      p.model.position.x + dirx * 8,
      p.model.position.y + 1.7,
      p.model.position.z + dirz * 8
    );

    const base = this.baseFov || 66;
    const targetFov = base + speedK * 9 + (p.nitroActive ? 11 : 0);
    const nextFov = instant ? base : damp(this.camera.fov, targetFov, 4.5, dt);
    if (Math.abs(this.camera.fov - nextFov) > 0.01) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
  }

  /* -------------------------------------------------- results */

  _ordered() {
    return [...this.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.dist - a.dist;
    });
  }

  _emitState() {
    if (!this.onState) return;
    const order = this._ordered();
    const pos = order.findIndex((c) => c.isPlayer) + 1;
    const lapRaw = Math.floor(this.player.dist / this.track.length) + 1;
    this.onState({
      speed: Math.round(this.player.speed * 3.6),
      nitro: Math.round(this.player.nitro),
      nitroActive: this.player.nitroActive,
      drifting: this.player.drifting,
      airborne: this.player.airborne,
      lap: clamp(lapRaw, 1, this.laps),
      laps: this.laps,
      position: pos,
      totalCars: this.cars.length,
      time: this.elapsed,
      countdown: this.phase === "countdown" ? Math.ceil(this.countdown - 0.9) : -1,
      phase: this.phase,
      message: this.message ? { ...this.message } : null,
      finished: this.player.finished,
      pickups: this.pickups, health: Math.round(this.player.health),
 wrecked: !!this.player.wrecked,

    });
  }

  _emitResults() {
    const order = this._ordered();
    const results = order.map((c, i) => ({
      position: i + 1,
      name: c.name,
      carId: c.carId,
      isPlayer: c.isPlayer,
      time: c.finished ? c.finishTime : null,
      gap: c.finished ? c.finishTime - (this.player.finishTime || this.elapsed) : null,
    }));
    const me = results.find((r) => r.isPlayer);
    if (this.onFinish) {
      this.onFinish({
        position: me?.position || this.cars.length,
        totalCars: this.cars.length,
        time: this.elapsed,
        driftScore: Math.round(this.driftScore),
        pickups: this.pickups,
        results,
        trackLength: this.track.length,
      });
    }
  }

  /* -------------------------------------------------- minimap */

  getMinimapData() {
    return {
      path: this.track.mapPoints,
      cars: this.cars.map((c) => ({
        x: c.model.position.x,
        z: c.model.position.z,
        isPlayer: c.isPlayer,
      })),
    };
  }
}