import * as THREE from "three";
import { buildCar, makeEnvTexture } from "./carFactory";
import { createWorld } from "./world";
import { createEffects } from "./effects";
import { createEngineAudio } from "./audio";
import { THEMES, carStatsWithUpgrades } from "./catalog";

const ROAD_W = 26;
const SPAN = 460;
const LANE_W = ROAD_W / 5;
const laneX = (i) => -ROAD_W / 2 + LANE_W * (i + 0.5);
const MAX_X = ROAD_W / 2 - 1.2;

const TRAFFIC_SPECS = [
  { body: "sedan", color: "#b9c0c9", accent: "#6b7280" },
  { body: "suv", color: "#2f3742", accent: "#94a3b8" },
  { body: "hatch", color: "#8f2b2b", accent: "#e5e7eb" },
  { body: "coupe", color: "#2c4a6b", accent: "#9ec5ff" },
  { body: "sedan", color: "#d8d3c6", accent: "#8a8578" },
  { body: "suv", color: "#3d3d3d", accent: "#c8c8c8" },
  { body: "hatch", color: "#1f5f4a", accent: "#a7f3d0" },
  { body: "coupe", color: "#5b3a8f", accent: "#d8b4fe" },
  { body: "sedan", color: "#8a6b2b", accent: "#f5d68a" },
];

export class RaceEngine {
  constructor({ canvas, car, profile, theme = "city", chapter, onHud, onEvent, muted = false }) {
    this.canvas = canvas;
    this.onHud = onHud || (() => {});
    this.onEvent = onEvent || (() => {});
    this.chapter = chapter || { target: 4000, traffic: 1, ramps: 1, name: "Hızlı Yarış", reward: 1200 };
    this.theme = THEMES[theme] || THEMES.city;

    const stats = carStatsWithUpgrades(car, profile);
    this.maxSpeed = (car.topSpeed / 3.6) * (0.9 + stats.power * 0.022);
    this.accel = 6.6 + stats.accel * 1.3;
    this.lateral = 8.2 + stats.grip * 1.2;
    this.nitroPower = 1 + stats.nitro * 0.03;
    this.damageMult = 1 - stats.armor * 0.06;

    this.state = "ready";
    this.ended = false;
    this.input = { left: false, right: false, throttle: false, brake: false, nitro: false };

    this.x = 0;
    this.y = 0;
    this.vy = 0;
    this.speed = 0;
    this.airborne = false;
    this.distance = 0;
    this.damage = 0;
    this.nitro = 100;
    this.nitroActive = false;
    this.score = 0;
    this.combo = 1;
    this.shake = 0;
    this.coins = 0;
    this.goldEarned = 0;
    this.topSpeed = 0;
    this.hudTimer = 0;

    this.audio = createEngineAudio();
    this.audio.setMuted(muted);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;

    this.scene = new THREE.Scene();
    this.scene.environment = makeEnvTexture();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 1000);
    this.scene.add(this.camera);

    const hemi = new THREE.HemisphereLight(
      new THREE.Color(this.theme.sky),
      new THREE.Color(this.theme.ground),
      this.theme.night ? 0.9 : 1.2,
    );
    this.scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xfff0d8, this.theme.night ? 1.0 : 1.7);
    dir.position.set(26, 44, 18);
    this.scene.add(dir);
    const rim = new THREE.PointLight(0x6fd8ff, this.theme.night ? 2.4 : 0.7, 70);
    rim.position.set(-9, 7, -16);
    this.scene.add(rim);

    this.world = createWorld({ scene: this.scene, theme: this.theme });
    this.effects = createEffects(this.scene, this.camera);

    // oyuncu aracı
    this.car = buildCar(car);
    this.carPivot = new THREE.Group();
    this.carTilt = new THREE.Group();
    this.carTilt.add(this.car.group);
    this.carPivot.add(this.carTilt);
    this.scene.add(this.carPivot);

    // trafik
    this.traffic = [];
    for (let i = 0; i < 9; i++) {
      const spec = TRAFFIC_SPECS[i % TRAFFIC_SPECS.length];
      const built = buildCar(spec, { simple: true });
      this.scene.add(built.group);
      const t = {
        group: built.group,
        car: built,
        x: laneX(i % 5),
        z: -60 - Math.random() * (SPAN - 80),
        speed: 18 + Math.random() * 16,
        hit: 0,
        wrecked: 0,
        vx: 0,
        spin: 0,
        spinRate: 0,
        tilt: 0,
      };
      built.group.position.set(t.x, 0, t.z);
      this.traffic.push(t);
    }

    // rampalar
    this.ramps = [];
    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(6.4, 0);
    rampShape.lineTo(6.4, 2.0);
    rampShape.closePath();
    const rampGeo = new THREE.ExtrudeGeometry(rampShape, { depth: 6.2, bevelEnabled: false });
    rampGeo.translate(-3.2, 0, -3.1);
    const rampMat = new THREE.MeshStandardMaterial({ color: 0x3b3f47, roughness: 0.6, metalness: 0.45 });
    const rampEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xf2c25c,
      emissive: 0xf2c25c,
      emissiveIntensity: 0.8,
      roughness: 0.4,
    });
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      const m = new THREE.Mesh(rampGeo, rampMat);
      m.rotation.y = Math.PI / 2;
      g.add(m);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.08, 0.3), rampEdgeMat);
      edge.position.set(0, 2.0, -6.2);
      g.add(edge);
      this.scene.add(g);
      const r = { mesh: g, x: laneX(i * 2), z: -140 - i * 130 };
      g.position.set(r.x, 0, r.z);
      this.ramps.push(r);
    }

    // altınlar
    this.coinList = [];
    const coinGeo = new THREE.TorusGeometry(0.46, 0.15, 6, 14);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xffd35c,
      emissive: 0xf2a93b,
      emissiveIntensity: 0.75,
      roughness: 0.28,
      metalness: 0.9,
    });
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(coinGeo, coinMat);
      this.scene.add(m);
      const c = { mesh: m, x: laneX(i % 5), z: -40 - Math.random() * SPAN };
      m.position.set(c.x, 1.05, c.z);
      this.coinList.push(c);
    }

    // nitro kutuları
    this.cans = [];
    const canGeo = new THREE.CylinderGeometry(0.34, 0.34, 1.1, 10);
    const canMat = new THREE.MeshStandardMaterial({
      color: 0x5fd8ff,
      emissive: 0x2aa7d6,
      emissiveIntensity: 1.2,
      roughness: 0.25,
      metalness: 0.6,
    });
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(canGeo, canMat);
      this.scene.add(m);
      const c = { mesh: m, x: laneX(i + 1), z: -90 - Math.random() * SPAN };
      m.position.set(c.x, 0.9, c.z);
      this.cans.push(c);
    }

    this.clock = new THREE.Clock();
    this.onResize = this.onResize.bind(this);
    window.addEventListener("resize", this.onResize);
    this.onResize();

    this.onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") { this.input.left = true; e.preventDefault(); }
      else if (k === "arrowright" || k === "d") { this.input.right = true; e.preventDefault(); }
      else if (k === "arrowup" || k === "w") { this.input.throttle = true; e.preventDefault(); }
      else if (k === "arrowdown" || k === "s") { this.input.brake = true; e.preventDefault(); }
      else if (k === " " || k === "shift") { this.input.nitro = true; e.preventDefault(); }
      else if (k === "p" || k === "escape") { this.onEvent("pauseRequest"); }
    };
    this.onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") this.input.left = false;
      else if (k === "arrowright" || k === "d") this.input.right = false;
      else if (k === "arrowup" || k === "w") this.input.throttle = false;
      else if (k === "arrowdown" || k === "s") this.input.brake = false;
      else if (k === " " || k === "shift") this.input.nitro = false;
    };
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);

    this.tick = this.tick.bind(this);
    this.raf = requestAnimationFrame(this.tick);
    this.emitHud();
  }

  onResize() {
    const el = this.canvas.parentElement || this.canvas;
    const w = el.clientWidth || window.innerWidth;
    const h = el.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  setControl(key, value) {
    if (key in this.input) this.input[key] = value;
  }

  setMuted(v) {
    this.audio.setMuted(v);
  }

  start() {
    this.state = "running";
    this.audio.start();
  }

  pause() {
    if (this.state === "running") this.state = "paused";
  }

  resume() {
    if (this.state === "paused") {
      this.state = "running";
      this.clock.getDelta();
    }
  }

  emitHud() {
    this.onHud({
      speed: Math.round(this.speed * 3.6),
      nitro: Math.round(this.nitro),
      damage: Math.round(this.damage),
      score: Math.round(this.score),
      distance: Math.round(this.distance),
      combo: this.combo,
      airborne: this.airborne,
      nitroActive: this.nitroActive,
      progress: Math.min(1, this.distance / this.chapter.target),
      gold: this.goldEarned,
    });
  }

  applyDamage(amount) {
    if (this.ended) return;
    this.damage = Math.min(100, this.damage + amount * this.damageMult);
    this.onEvent("damage", { damage: Math.round(this.damage) });
    if (this.damage >= 100) this.wreck();
  }

  wreck() {
    if (this.ended) return;
    this.ended = true;
    this.state = "wreck";
    this.shake = 1.4;
    this.effects.sparks.burst(this.x, 0.7, 0, 40, 9, 1.6);
    this.audio.hit(1.4);
    this.onEvent("wreck", {
      distance: Math.round(this.distance),
      score: Math.round(this.score),
      gold: this.goldEarned,
      damage: Math.round(this.damage),
    });
  }

  finish() {
    if (this.ended) return;
    this.ended = true;
    this.state = "finished";
    this.onEvent("finish", {
      distance: Math.round(this.distance),
      score: Math.round(this.score),
      gold: this.goldEarned + (this.chapter.reward || 0),
      damage: Math.round(this.damage),
      topSpeed: Math.round(this.topSpeed * 3.6),
      coins: this.coins,
      completed: true,
    });
  }

  jump() {
    this.vy = 5.4 + Math.min(9.8, this.speed * 0.17);
    this.airborne = true;
    this.shake = Math.max(this.shake, 0.35);
    this.nitro = Math.min(100, this.nitro + 8);
    this.score += 150;
    this.combo = Math.min(3, this.combo + 0.1);
    this.effects.dust.burst(this.x, 0.2, 0, 16, 3.2, 1);
    this.audio.jump();
    this.onEvent("jump");
  }

  onLand() {
    this.shake = Math.max(this.shake, 0.5);
    this.effects.dust.burst(this.x, 0.18, 0, 24, 4.5, 1.4);
    if (this.speed > 55) this.applyDamage(2.5);
    this.score += 60;
  }

  resetTraffic(t) {
    const lane = Math.floor(Math.random() * 5);
    t.x = laneX(lane);
    t.z = -SPAN - Math.random() * 90;
    t.speed = 18 + Math.random() * 18;
    t.hit = 0;
    t.wrecked = 0;
    t.vx = 0;
    t.spin = 0;
    t.spinRate = 0;
    t.tilt = 0;
    t.group.rotation.set(0, Math.PI / 2, 0);
    t.group.position.y = 0;
    t.car.shadow.visible = true;
  }

  resetCoin(c) {
    c.x = laneX(Math.floor(Math.random() * 5));
    c.z = -SPAN - Math.random() * 140;
  }

  step(dt) {
    const inp = this.input;
    const steer = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);

    // nitro
    const wantNitro = inp.nitro && this.nitro > 1 && !this.ended;
    this.nitro = wantNitro
      ? Math.max(0, this.nitro - 24 * dt)
      : Math.min(100, this.nitro + (this.ended ? 0 : 5.5 * dt));
    this.nitroActive = wantNitro;

    // hız
    const top = this.maxSpeed * (this.nitroActive ? 1.22 * this.nitroPower : 1);
    if (this.ended) {
      this.speed = Math.max(0, this.speed - 16 * dt);
    } else if (inp.brake) {
      this.speed = Math.max(0, this.speed - 28 * dt);
    } else if (inp.throttle) {
      const a = this.accel * (this.nitroActive ? 2.15 : 1);
      this.speed += a * dt * (1 - Math.min(1, this.speed / top) * 0.5);
    } else {
      this.speed = Math.max(0, this.speed - 6 * dt);
    }
    this.speed = Math.min(top, this.speed);
    if (this.speed > this.topSpeed) this.topSpeed = this.speed;

    // yanal hareket
    const grip = 0.35 + 0.65 * Math.min(1, this.speed / 26);
    this.x += steer * this.lateral * grip * dt;
    if (this.x > MAX_X) this.x = MAX_X;
    if (this.x < -MAX_X) this.x = -MAX_X;

    // zıplama fiziği
    if (this.airborne) {
      this.y += this.vy * dt;
      this.vy -= 27 * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.airborne = false;
        this.onLand();
      }
    }

    this.distance += this.speed * dt;
    this.score += this.speed * dt * 1.15;

    // tekerlek ve gövde
    this.car.spinWheels((this.speed / 0.35) * dt);
    this.car.setSteer(-steer * 0.34);
    this.car.flames.visible = this.nitroActive;
    if (this.nitroActive) {
      const f = 0.75 + Math.random() * 0.55;
      this.car.flames.scale.set(1, f, 1);
    }
    this.carPivot.position.set(this.x, this.y, 0);
    this.car.shadow.position.y = -this.y + 0.02;

    const targetRoll = -steer * 0.055 * Math.min(1, this.speed / 30);
    this.carTilt.rotation.x += (targetRoll - this.carTilt.rotation.x) * Math.min(1, dt * 6);
    const targetPitch = this.airborne
      ? Math.max(-0.3, Math.min(0.32, this.vy * 0.022))
      : inp.brake
        ? -0.035
        : 0.014 * (this.speed / Math.max(1, this.maxSpeed));
    this.carTilt.rotation.z += (targetPitch - this.carTilt.rotation.z) * Math.min(1, dt * 5);

    // dünya
    this.world.update(dt, this.speed);

    // trafik
    for (const t of this.traffic) {
      if (t.hit > 0) t.hit -= dt;

      // çarpılan araç savrulur, kayar ve döner — anında yok olmaz
      if (t.wrecked > 0) {
        t.wrecked -= dt;
        t.x += t.vx * dt;
        t.z += (this.speed - t.speed * 0.5) * dt;
        t.spin += t.spinRate * dt;
        t.tilt = Math.min(0.55, t.tilt + dt * 1.4);
        t.group.position.set(t.x, -t.tilt * 0.35, t.z);
        t.group.rotation.y = Math.PI / 2 + t.spin;
        t.group.rotation.z = t.tilt * (t.vx >= 0 ? -1 : 1);
        if (Math.random() < dt * 9) this.effects.dust.burst(t.x, 0.7, t.z, 5, 2, 1.1);
        if (t.wrecked <= 0 || t.z > 80 || t.z < -SPAN - 60) this.resetTraffic(t);
        continue;
      }

      t.z += (this.speed - t.speed) * dt;
      if (t.z > 80 || t.z < -SPAN - 60) this.resetTraffic(t);
      t.group.position.set(t.x, 0, t.z);
      t.group.rotation.set(0, Math.PI / 2, 0);

      if (!this.ended && t.hit <= 0) {
        const dx = Math.abs(t.x - this.x);
        const dz = Math.abs(t.z);
        if (dx < 1.92 && dz < 4.3) {
          t.hit = 0.85;
          const dir = t.x >= this.x ? 1 : -1;
          const midX = (t.x + this.x) / 2;

          if (dz < 3.4) {
            // önden çarpışma: gövde hasarı, hız kesilir, araç savrulur
            const impact = 0.6 + Math.min(1, this.speed / Math.max(1, this.maxSpeed));
            this.applyDamage(18 * impact);
            this.speed *= 0.4;
            this.shake = 1.4;
            this.combo = 1;
            this.effects.sparks.burst(midX, 0.85, -1.8, 46, 9.5, 1.8);
            this.effects.dust.burst(midX, 0.5, -1.6, 20, 4.5, 1.4);
            this.audio.hit(1.4);
            this.onEvent("crash", { frontal: true });

            t.wrecked = 3.2;
            t.vx = dir * (5 + Math.random() * 6);
            t.spinRate = dir * (3.6 + Math.random() * 2.6);
            t.tilt = 0.08;
            t.car.shadow.visible = false;
          } else {
            // yan sıyırma: araç yana itilir, oyuncu seker, puan + nitro
            t.x = Math.max(-11.5, Math.min(11.5, t.x + dir * 1.7));
            this.x = Math.max(-MAX_X, Math.min(MAX_X, this.x - dir * 0.8));
            this.score += 260 * this.combo;
            this.nitro = Math.min(100, this.nitro + 18);
            this.combo = Math.min(3, this.combo + 0.18);
            this.damage = Math.min(100, this.damage + 3 * this.damageMult);
            this.shake = Math.max(this.shake, 0.6);
            this.effects.sparks.burst(midX, 0.75, 0, 28, 6.5, 1.25);
            this.audio.hit(0.85);
            this.onEvent("side", { points: Math.round(260 * this.combo) });
            if (this.damage >= 100) this.wreck();
          }
        }
      }
    }

    // rampalar
    for (const r of this.ramps) {
      r.z += this.speed * dt;
      if (r.z > 60) {
        r.z = -SPAN - Math.random() * 120;
        r.x = laneX(Math.floor(Math.random() * 5));
      }
      r.mesh.position.set(r.x, 0, r.z);
      if (!this.ended && !this.airborne && r.z > -1.6 && r.z < 3 && Math.abs(r.x - this.x) < 3.6) {
        this.jump();
      }
    }

    // altınlar
    for (const c of this.coinList) {
      c.z += this.speed * dt;
      if (c.z > 40) this.resetCoin(c);
      c.mesh.position.set(c.x, 1.05 + Math.sin(this.distance * 0.1 + c.x) * 0.1, c.z);
      c.mesh.rotation.y += dt * 2.6;
      if (!this.ended && Math.abs(c.z) < 2.6 && Math.abs(c.x - this.x) < 2.1) {
        this.coins += 1;
        this.goldEarned += 30;
        this.score += 45;
        this.audio.pickup();
        this.onEvent("coin", { total: this.coins });
        this.resetCoin(c);
      }
    }

    // nitro kutuları
    for (const c of this.cans) {
      c.z += this.speed * dt;
      if (c.z > 40) {
        c.z = -SPAN - Math.random() * 140;
        c.x = laneX(Math.floor(Math.random() * 5));
      }
      c.mesh.position.set(c.x, 0.9, c.z);
      c.mesh.rotation.y += dt * 1.6;
      if (!this.ended && Math.abs(c.z) < 2.6 && Math.abs(c.x - this.x) < 2.1) {
        this.nitro = Math.min(100, this.nitro + 45);
        this.score += 80;
        this.audio.pickup();
        this.onEvent("nitroPickup");
        c.z = -SPAN - Math.random() * 140;
        c.x = laneX(Math.floor(Math.random() * 5));
      }
    }

    // efektler
    this.effects.sparks.update(dt);
    this.effects.dust.update(dt);
    const intensity = Math.min(1.4, (this.speed / Math.max(1, this.maxSpeed)) * (this.nitroActive ? 1.5 : 1));
    this.effects.updateSpeedLines(dt, intensity);

    // kamera
    this.shake *= 0.88;
    const sx = (Math.random() - 0.5) * this.shake * 0.9;
    const sy = (Math.random() - 0.5) * this.shake * 0.7;
    const camTargetX = this.x * 0.62;
    const camTargetY = 2.28 + this.y * 0.3;
    const k = Math.min(1, dt * 5);
    this.camera.position.x += (camTargetX + sx - this.camera.position.x) * k;
    this.camera.position.y += (camTargetY + sy - this.camera.position.y) * k;
    this.camera.position.z = 6.1 + (this.speed / Math.max(1, this.maxSpeed)) * 0.9;
    this.camera.lookAt(this.x * 0.84, this.y + 0.92, -5.2);
    const targetFov = 58 + (this.speed / Math.max(1, this.maxSpeed)) * 9 + (this.nitroActive ? 8 : 0);
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 3);
    this.camera.updateProjectionMatrix();

    // ses
    this.audio.setSpeed(this.speed / Math.max(1, this.maxSpeed), this.nitroActive);

    // bitiş
    if (!this.ended && this.distance >= this.chapter.target) this.finish();

    this.hudTimer += dt;
    if (this.hudTimer > 0.08) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  tick() {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, this.clock.getDelta());
    if (this.state === "running") this.step(dt);
    else if (this.state === "wreck" || this.state === "finished") {
      // yavaşlayarak devam et
      this.speed = Math.max(0, this.speed - 16 * dt);
      this.distance += this.speed * dt;
      this.world.update(dt, this.speed);
      this.effects.sparks.update(dt);
      this.effects.dust.update(dt);
      this.car.spinWheels((this.speed / 0.35) * dt);
      this.car.flames.visible = false;
      this.camera.lookAt(this.x * 0.8, this.y + 1.05, -7);
    }
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    this.audio.stop();
    this.world.dispose();
    this.effects.dispose();
    this.car.dispose();
    this.traffic.forEach((t) => t.car.dispose());
    this.scene.environment?.dispose?.();
    this.renderer.dispose();
  }
}