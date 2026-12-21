import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import Track from "./Track";
import Environment from "./Environment";
import AssetManager from "./AssetManager";
import CarPhysics from "./CarPhysics";
import CameraRig from "./CameraRig";
import Input from "./Input";
import Effects from "./Effects";
import AudioEngine from "./AudioEngine";
import Rival, { PERSONALITIES } from "./Rival";
import Obstacles from "./Obstacles";
import { updateWheels } from "./wheels";
import { TRACK, PHYSICS, RIVALS, CARS, REWARD, carStats } from "./config";
import { DIFFICULTIES, MODES, writeSave } from "@/lib/gameStore";
import { clamp, damp } from "./utils";

const STEP = PHYSICS.step;
const GHOST_KEY = "apex_ghost_v1";

export default class RaceEngine {
  constructor(options) {
    this.container = options.container;
    this.settings = { ...(options.settings || {}) };
    this.save = options.save || {};
    this.mode = options.mode || this.settings.mode || "classic";
    this.modeCfg = MODES.find((m) => m.id === this.mode) || MODES[0];
    this.difficulty = options.difficulty ?? this.settings.difficulty ?? 1;
    this.paintHex = options.paintHex ?? 0xc8102e;
    this.carId = options.carId || this.save.carId || "sedan-sports";
    this.carModelId = (CARS.find((c) => c.id === this.carId) || CARS[0]).model;
    this.accessories = { ...(this.save.accessories || {}) };
    this.onHud = options.onHud || (() => {});
    this.onState = options.onState || (() => {});
    this.onFinish = options.onFinish || (() => {});
    this.onReady = options.onReady || (() => {});
    this.onError = options.onError || (() => {});

    this.disposed = false;
    this.paused = false;
    this.state = "intro";
    this.acc = 0;
    this.lastTime = 0;
    this.hudTimer = 0;
    this.timeScale = 1;
    this.totalLaps = this.modeCfg.laps || TRACK.laps;
    this.lap = 1;
    this.lapProgress = 0;
    this.lastDist = 0;
    this.raceTime = 0;
    this.lapStart = 0;
    this.bestLap = this.save.bestLap ?? null;
    this.driftScore = 0;
    this.driftCombo = 1;
    this.driftTimer = 0;
    this.position = 1;
    this.countdownValue = 3;
    this.introTimer = 0;
    this.countdownTimer = 0;
    this.finishTimer = 0;
    this.resultsSent = false;
    this.elimTimer = 0;
    this.rivals = [];
    const baseStats = carStats(this.save.upgrades, this.carId);
    const conditionRatio = clamp(Number(this.save.vehicleCondition ?? 100) / 100, 0, 1);
    this.stats = {
      ...baseStats,
      accel: baseStats.accel * (0.72 + conditionRatio * 0.28),
      maxSpeed: baseStats.maxSpeed * (0.84 + conditionRatio * 0.16),
      grip: baseStats.grip * (0.75 + conditionRatio * 0.25),
    };
    this.assets = new AssetManager();
    this.fps = 60;
    this._fpsAccum = 0;
    this._fpsFrames = 0;
    this._fpsStart = 0;
    this._qualityChecks = 0;
    this._skidTimer = 0;
    this._skidDistance = 0;
    this._ghostTimer = 0;
    this.currentLapSamples = [];
    this.pendingGhost = null;
    this._lastHit = 0;
    this._nextDamageAt = 0;
    this.visualLateralAccel = 0;
  }

  async init() {
    const container = this.container;
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.width = width;
    this.height = height;

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: this.settings.quality !== "low",
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch (error) {
      this.onError("WebGL başlatılamadı. Tarayıcınız 3D desteklemiyor olabilir.");
      return;
    }

    this.isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      Math.min(window.innerWidth, window.innerHeight) < 760;
    this.maxRatio = Math.min(window.devicePixelRatio || 1, this.isMobileDevice ? 1.25 : 1.6);
    this.ratio = this.maxRatio;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = !this.isMobileDevice && this.settings.quality !== "low";
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.88;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.display = "block";
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 4000);
    this.camera.position.set(0, 8, -14);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const room = new RoomEnvironment();
      this.envRT = pmrem.fromScene(room, 0.04);
      this.scene.environment = this.envRT.texture;
      pmrem.dispose();
    } catch (error) {
      console.warn("[APEX] Ortam yansıması kurulamadı:", error?.message);
    }

    this.track = new Track(this.scene);
    this.env = new Environment(this.scene, this.track, this.settings, this.assets);
    this.effects = new Effects(this.scene);
    this.effects.setWetSurface?.(!!this.settings.rain);
    this.audio = new AudioEngine(this.settings);

    this._buildPlayer();
    this._buildRivals();
    this._loadGhost();
    this.obstacles = new Obstacles(this.scene, this.track, this.modeCfg.obstacles);

    this.rig = new CameraRig(this.camera);
    this.input = new Input(this.renderer.domElement, {
      onCamera: () => this.cycleCamera(),
      onPause: () => this.togglePause(),
    });

    if (this.settings.quality !== "low" && !this.isMobileDevice) await this._setupPost();
    // The component may unmount while post-processing modules are being imported.
    // Do not attach observers, listeners, or restart the render loop after disposal.
    if (this.disposed || !this.renderer) return;

    this.ro = new ResizeObserver(() => this._resize());
    this.ro.observe(container);
    this._onVisibility = () => {
      if (document.hidden) {
        this.audio?.setHidden(true);
        this.input?.reset();
        if (this.state !== "finished") this.setPaused(true);
      } else {
        this.audio?.setHidden(false);
      }
    };
    document.addEventListener("visibilitychange", this._onVisibility);

    this.onReady({
      trackPath: this.track.minimap,
      totalLaps: this.totalLaps,
      mode: this.mode,
      name: TRACK.name,
    });

    this.lastTime = performance.now();
    this._fpsStart = this.lastTime;
    this.raf = requestAnimationFrame(this._loop);
    this._emitHud(true);
    this._loadModels();
  }

  async _setupPost() {
    let composer = null;
    let bloom = null;
    try {
      const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
        import("three/examples/jsm/postprocessing/EffectComposer.js"),
        import("three/examples/jsm/postprocessing/RenderPass.js"),
        import("three/examples/jsm/postprocessing/UnrealBloomPass.js"),
        import("three/examples/jsm/postprocessing/OutputPass.js"),
      ]);
      // Dynamic imports can resolve after RaceEngine.dispose() has released the renderer.
      if (this.disposed || !this.renderer || !this.scene || !this.camera) return;
      composer = new EffectComposer(this.renderer);
      composer.setPixelRatio(this.ratio);
      composer.setSize(this.width, this.height);
      composer.addPass(new RenderPass(this.scene, this.camera));
      bloom = new UnrealBloomPass(new THREE.Vector2(this.width, this.height), 0.42, 0.65, 0.82);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      this.bloom = bloom;
      this.composer = composer;
    } catch (error) {
      // A failure midway through pass setup must not retain render targets.
      bloom?.dispose?.();
      composer?.dispose?.();
      this.bloom = null;
      this.composer = null;
      console.warn("[APEX] Bloom devre dışı:", error?.message);
    }
  }

  _buildPlayer() {
    const startDist = 8;
    const s = this.track.sampleAt(startDist);
    const yaw = Math.atan2(s.tan.x, s.tan.z);
    this.player = new CarPhysics(this.track, this.stats);
    this.player.rain = !!this.settings.rain;
    this.player.reset(
      new THREE.Vector3(s.pos.x + s.right.x * 1.8, 0, s.pos.z + s.right.z * 1.8),
      yaw
    );
    this.startDist = startDist;

    this.playerVisual = new THREE.Group();
    this.playerVisual.rotation.order = "YXZ";
    this.scene.add(this.playerVisual);

    this.playerModel = this.assets.createFallbackCar(this.paintHex);
    this.playerVisual.add(this.playerModel);
    // Lightweight contact shadow keeps the car grounded on tablets where real-time shadows are disabled.
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 128;
    shadowCanvas.height = 256;
    const shadowContext = shadowCanvas.getContext("2d");
    const gradient = shadowContext.createRadialGradient(64, 128, 12, 64, 128, 116);
    gradient.addColorStop(0, "rgba(0,0,0,0.48)");
    gradient.addColorStop(0.55, "rgba(0,0,0,0.22)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    shadowContext.fillStyle = gradient;
    shadowContext.fillRect(0, 0, 128, 256);
    this.playerShadowTexture = new THREE.CanvasTexture(shadowCanvas);
    const shadowMaterial = new THREE.MeshBasicMaterial({
      map: this.playerShadowTexture,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      toneMapped: false,
    });
    this.playerShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 5.6), shadowMaterial);
    this.playerShadow.rotation.x = -Math.PI / 2;
    this.playerShadow.position.set(this.player.pos.x, 0.018, this.player.pos.z);
    this.playerShadow.renderOrder = 1;
    this.scene.add(this.playerShadow);
    this.nitroFx = this.effects.attachNitroFlames(this.playerVisual);

    this.rigTarget = this.player;
    this._lastDist = startDist;
  }

  _buildRivals() {
    const count = Math.min(this.modeCfg.rivals ?? RIVALS.length, RIVALS.length);
    const diff = DIFFICULTIES[this.difficulty] || DIFFICULTIES[1];
    for (let i = 0; i < count; i++) {
      const cfg = RIVALS[i];
      const group = this.assets.createFallbackCar(cfg.color);
      this.scene.add(group);
      const rival = new Rival({
        track: this.track,
        group,
        startDist: 18 + i * 9,
        lane: i % 2 === 0 ? -2.6 : 2.6,
        personality: PERSONALITIES[i % PERSONALITIES.length],
        difficulty: diff.factor,
        totalLaps: this.totalLaps,
        name: `Rakip ${i + 1}`,
      });
      rival.color = cfg.color;
      rival.modelId = cfg.model;
      this.rivals.push(rival);
    }
    this.position = this.rivals.length + 1;
  }

  async _loadModels() {
    try {
      const playerModel = await this.assets.loadCarModel(this.carModelId, this.paintHex, { forcePaint: false });
      if (this.disposed) return;
      this.playerVisual.remove(this.playerModel);
      this._realism(playerModel);
      this._applyAccessories(playerModel);
      this.playerModel = playerModel;
      this.playerVisual.add(playerModel);
    } catch (error) {
      console.warn("[APEX] Oyuncu modeli yüklenemedi, yedek araç kullanılıyor.", error?.message);
    }

    // Tablet ve masaüstünde rakip GLB modellerini yükle; dış grup fizik/konum için sabit kalır.
    await Promise.all(this.rivals.map(async (rival) => {
      try {
        const model = await this.assets.loadCarModel(rival.modelId, rival.color, { forcePaint: false });
        if (this.disposed) return;
        this._realism(model);
        const oldChildren = [...rival.group.children];
        for (const child of oldChildren) {
          child.traverse?.((object) => {
            object.geometry?.dispose?.();
            const materials = object.material
              ? (Array.isArray(object.material) ? object.material : [object.material])
              : [];
            materials.forEach((material) => material?.dispose?.());
          });
        }
        rival.group.clear();
        rival.group.add(model);
        rival.group.userData = model.userData;
        rival.wheels = model.userData?.wheels || [];
      } catch (error) {
        console.warn("[APEX] Rakip modeli yüklenemedi; yedek araç korunuyor.", error?.message);
      }
    }));
  }

  _realism(root) {
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = !this.isMobileDevice;
      o.receiveShadow = false;
      // AssetManager yüzeye özel PBR ayarlarını zaten yaptı; burada tekrar
      // parlaklık/metalness zorlaması yapıp modeli yıkamıyoruz.
    });
  }

  _applyAccessories(root) {
    const acc = this.accessories || {};
    if (acc.spoiler) {
      const carbon = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.34, metalness: 0.6 });
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.09, 0.44), carbon);
      wing.position.set(0, 1.06, -2.02);
      root.add(wing);
      for (const dx of [-0.72, 0.72]) {
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.1), carbon);
        stand.position.set(dx, 0.92, -2.0);
        root.add(stand);
      }
    }
    if (acc.neon) {
      const neon = new THREE.PointLight(0x39d6ff, 5, 9, 2);
      neon.position.set(0, 0.3, 0);
      root.add(neon);
      const glowGeo = new THREE.PlaneGeometry(2.8, 5.4);
      glowGeo.rotateX(-Math.PI / 2);
      const glow = new THREE.Mesh(
        glowGeo,
        new THREE.MeshBasicMaterial({
          color: 0x39d6ff,
          transparent: true,
          opacity: 0.16,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glow.position.y = 0.05;
      root.add(glow);
    }
    if (acc.rims || acc.tint) {
      root.traverse((o) => {
        if (!o.isMesh) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (!m) return;
          if (acc.rims && m.isMeshStandardMaterial && m.metalness > 0.6 && m.roughness < 0.5) {
            m.color.lerp(new THREE.Color(0x3a4048), 0.6);
          }
          if (acc.tint && m.transparent && m.opacity < 0.85) {
            m.color.multiplyScalar(0.35);
          }
        });
      });
    }
  }

  _loadGhost() {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(GHOST_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.samples) && data.samples.length > 2) {
        this.ghostData = data;
        const geo = new THREE.BoxGeometry(1.86, 1.0, 4.4);
        const mat = new THREE.MeshBasicMaterial({
          color: 0x5ad2ff,
          transparent: true,
          opacity: 0.26,
          depthWrite: false,
        });
        this.ghostMesh = new THREE.Mesh(geo, mat);
        this.ghostMesh.position.y = 0.6;
        this.ghostGroup = new THREE.Group();
        this.ghostGroup.add(this.ghostMesh);
        this.ghostGroup.visible = false;
        this.scene.add(this.ghostGroup);
      }
    } catch {
      this.ghostData = null;
    }
  }

  _resize() {
    if (!this.renderer || !this.container) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.composer) this.composer.setSize(width, height);
  }

  setPaused(paused) {
    if (this.state === "finished" || this.paused === paused) return;
    this.paused = paused;
    if (paused) {
      // Pause UI pointer capture can interrupt a held touch button; never resume with stale input.
      this.input?.reset();
      this.acc = 0;
    }
    this.audio?.setPaused(paused);
    this.onState(paused ? "paused" : this.state);
  }

  togglePause() {
    this.setPaused(!this.paused);
  }

  cycleCamera() {
    this.rig.cycle();
    this._emitHud(true);
  }

  setSettings(patch) {
    this.settings = { ...this.settings, ...patch };
    this.player.rain = !!this.settings.rain;
    if (patch.rain !== undefined) this.env.setRain(patch.rain);
    if (patch.rain !== undefined) this.effects.setWetSurface?.(patch.rain);
    if (patch.timeOfDay) this.env.applyPreset(patch.timeOfDay);
    if (patch.volume !== undefined || patch.muted !== undefined ||
        patch.musicVolume !== undefined || patch.sfxVolume !== undefined) {
      this.audio.setSettings({
        volume: this.settings.volume,
        musicVolume: this.settings.musicVolume,
        sfxVolume: this.settings.sfxVolume,
        muted: this.settings.muted,
      });
    }
  }

  _getAudioRivals() {
    if (!this.player || !this.rivals?.length) return [];
    const p = this.player.pos;
    const yaw = this.player.yaw;
    return this.rivals
      .filter((r) => !r.eliminated && r.group?.visible !== false)
      .map((r) => {
        const dx = r.group.position.x - p.x;
        const dz = r.group.position.z - p.z;
        const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw);
        const side = dx * Math.cos(yaw) - dz * Math.sin(yaw);
        return {
          distance: Math.hypot(dx, dz),
          pan: clamp(side / (Math.abs(forward) + Math.abs(side) + 1), -1, 1),
          speed: Math.abs(r.speed || this.player.speed),
        };
      })
      .filter((r) => r.distance < 100)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 2);
  }

  _loop = (now) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this._loop);
    const dtRaw = clamp((now - this.lastTime) / 1000, 0, 0.1);
    this.lastTime = now;

    this._fpsFrames += 1;
    const elapsed = now - this._fpsStart;
    if (elapsed >= 700) {
      this.fps = (this._fpsFrames * 1000) / elapsed;
      this._fpsFrames = 0;
      this._fpsStart = now;
      this._adaptQuality();
    }

    if (!this.paused) {
      this.acc += dtRaw * this.timeScale;
      let steps = 0;
      while (this.acc >= STEP && steps < 8) {
        this._fixed(STEP);
        this.acc -= STEP;
        steps += 1;
      }
      if (steps >= 8) this.acc = 0;

      this.rig.update(dtRaw, this.player, {
        speed: this.player.speed,
        cinematic: this.state === "intro",
      });
      this.effects.update(dtRaw);
      this.env.update(dtRaw, this.camera, this.player.pos);
      this._syncVisual(dtRaw);
      this._updateRivalLod();
      this.audio.update(dtRaw, {
        rpm: this.player.rpm,
        throttle: this.player.throttle,
        speed: Math.abs(this.player.speed),
        gear: this.player.gear,
        braking: this.player.braking,
        drifting: this.player.drifting,
        offTrack: this.player.offTrack,
        rain: this.env?.rainOn || false,
        nitro: this.player.nitroActive,
        gameState: this.state,
        rivals: this._getAudioRivals(),
      });
    }

    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);

    this._emitHud(false, dtRaw);
  };

  _adaptQuality() {
    if (!this.renderer) return;
    this._qualityChecks += 1;
    if (this.composer && this.fps < 34 && this._qualityChecks >= 2) {
      // Release the composer render targets when bloom is dropped on a slow device.
      this.bloom?.dispose?.();
      this.composer.dispose?.();
      this.composer = null;
      this.bloom = null;
    }
    if (this.settings.quality !== "auto") return;
    const target = this.fps < 26 ? 0.55 : this.fps < 38 ? 0.7 : this.fps < 52 ? 0.85 : 1;
    const next = clamp(this.maxRatio * target, 0.55, 2);
    if (Math.abs(next - this.ratio) > 0.08) {
      this.ratio = next;
      this.renderer.setPixelRatio(next);
      this.renderer.setSize(this.width, this.height, false);
      if (this.composer) this.composer.setPixelRatio(next);
    }
  }

  _fixed(dt) {
    this.input.update(dt);
    const input = this.input.state;
    const neutral = { throttle: 0, brake: 0, steer: input.steer, handbrake: false, nitro: false };

    if (this.state === "intro") {
      this.introTimer += dt;
      if (this.introTimer > 3.4) {
        this.state = "countdown";
        this.countdownTimer = 0;
        this.countdownValue = 3;
        this.track.setStartLights(5, false);
        this.onState("countdown");
      }
      this.player.step(dt, neutral);
      return;
    }

    if (this.state === "countdown") {
      this.countdownTimer += dt;
      const value = Math.max(0, 3 - Math.floor(this.countdownTimer));
      if (value !== this.countdownValue) {
        this.countdownValue = value;
        this.audio.beep(false);
        this.track.setStartLights(3 - value + 2, false);
        this._emitHud(true);
      }
      this.player.step(dt, neutral);
      if (this.countdownTimer >= 3) {
        this.state = "racing";
        this.countdownValue = 0;
        this.track.setStartLights(0, true);
        this.audio.beep(true);
        this.raceTime = 0;
        this.lapStart = 0;
        this.onState("racing");
      }
      return;
    }

    if (this.state === "finished") {
      this.finishTimer += dt;
      this.timeScale = this.finishTimer < 1.6 ? 0.35 : damp(this.timeScale, 1, 2, dt);
      this.player.step(dt, neutral);
      this._updateRivals(dt, false);
      if (this.finishTimer > 2.1 && !this.resultsSent) {
        this.resultsSent = true;
        this.onFinish(this._buildResults());
      }
      return;
    }

    if (this.state !== "racing") return;

    this.raceTime += dt;
    this.player.step(dt, input);
    this._updateRivals(dt, true);
    this._handleCollisions(dt);
    this._updateLap(dt);
    this._updateDrift(dt);
    this._updateEffects(dt);
    this._updateGhost(dt);
    this._updateElimination(dt);
    this._updateObstacles(dt);
  }

  _updateObstacles(dt) {
    if (!this.obstacles) return;
    const res = this.obstacles.update(dt, this.player, this.lap);
    if (res.passed > 0) {
      this.driftScore += 260 * res.passed;
      this.audio.nearPass?.();
    }
    if (res.hits > 0) {
      const p = this.player;
      p.vel.multiplyScalar(0.52);
      p.pos.x -= Math.sin(p.yaw) * 0.5;
      p.pos.z -= Math.cos(p.yaw) * 0.5;
      this.rig.addShake(res.hits);
      this.audio.crash(res.hits);
      this.effects.emitSparks(p.pos, { x: Math.sin(p.yaw), z: Math.cos(p.yaw) }, 10);
    }
  }

  _updateRivalLod() {
    if (!this.camera || !this.rivals.length) return;
    const thresholdSq = 155 * 155;
    for (const rival of this.rivals) {
      const lod = rival.group.userData?.lod;
      if (!lod?.high || !lod?.low) continue;
      const distanceSq = this.camera.position.distanceToSquared(rival.group.position);
      const useLow = distanceSq > (lod.switchDistance * lod.switchDistance || thresholdSq);
      if (lod.high.visible === !useLow) continue;
      lod.high.visible = !useLow;
      lod.low.visible = useLow;
      const aeroDetails = rival.group.userData?.aeroDetails;
      if (aeroDetails) aeroDetails.visible = !useLow;
      const lights = rival.group.userData?.lights;
      lights?.heads?.forEach((light) => { light.visible = !useLow; });
      lights?.tails?.forEach((light) => { light.visible = !useLow; });
      // Physical lamp lenses are siblings of the GLB/LOD groups; toggle them too.
      lights?.headLenses?.forEach((lens) => { lens.visible = !useLow; });
      lights?.tailLenses?.forEach((lens) => { lens.visible = !useLow; });
      lights?.headLeds?.forEach((led) => { led.visible = !useLow; });
      lights?.tailLeds?.forEach((led) => { led.visible = !useLow; });
      if (lights?.centerBrake) lights.centerBrake.visible = !useLow;
    }
  }
  _updateRivals(dt, active) {
    const playerTotal = (this.lap - 1) * this.track.length + this.lapProgress;
    for (const rival of this.rivals) {
      if (rival.eliminated) continue;
      if (active) rival.update(dt, this.rivals, playerTotal, this.raceTime);
    }
    let ahead = 0;
    for (const rival of this.rivals) {
      if (rival.eliminated) continue;
      if (rival.totalDist > playerTotal) ahead += 1;
    }
    this.position = ahead + 1;
  }

  _applyVehicleDamage(impact) {
    const collisionTime = performance.now();
    if (collisionTime < this._nextDamageAt) return;
    const currentCondition = Number(this.save.vehicleCondition ?? 100);
    const collisionDamage = Math.max(1, Math.round(2 + clamp(impact, 0, 1) * 8));
    const vehicleCondition = Math.max(0, currentCondition - collisionDamage);
    this.save = { ...this.save, vehicleCondition };
    writeSave({ vehicleCondition });
    this._nextDamageAt = collisionTime + 1800;
  }

  _handleCollisions() {
    const p = this.player;
    for (const rival of this.rivals) {
      if (rival.eliminated) continue;
      const dx = rival.group.position.x - p.pos.x;
      const dz = rival.group.position.z - p.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.5 && dist > 0.001) {
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = 2.5 - dist;
        p.pos.x -= nx * overlap * 0.7;
        p.pos.z -= nz * overlap * 0.7;
        const vn = p.vel.x * nx + p.vel.z * nz;
        if (vn > 0) {
          p.vel.x -= nx * vn * 1.15;
          p.vel.z -= nz * vn * 1.15;
        }
        p.vel.multiplyScalar(0.94);
        rival.speed *= 0.9;
        if (this.raceTime - this._lastHit > 0.45) {
          this._lastHit = this.raceTime;
          this.rig.addShake(0.35);
          this.audio.crash(0.35);
          this._applyVehicleDamage(0.35);
          this.effects.emitSparks(p.pos, { x: nx, z: nz }, 8);
        }
      }
    }
  }

  _updateLap() {
    const info = this.track.query(this.player.pos.x, this.player.pos.z, this.player.hint);
    let delta = info.dist - this._lastDist;
    if (delta < -this.track.length / 2) delta += this.track.length;
    if (delta > this.track.length / 2) delta -= this.track.length;
    this._lastDist = info.dist;
    if (delta > 0) this.lapProgress += delta;

    this.currentLapSamples.push({
      t: this.raceTime - this.lapStart,
      x: this.player.pos.x,
      z: this.player.pos.z,
      yaw: this.player.yaw,
    });

    if (this.lapProgress >= this.track.length) {
      this.lapProgress -= this.track.length;
      const lapTime = this.raceTime - this.lapStart;
      this.lapStart = this.raceTime;
      if (this.lap >= 1 && lapTime > 5) {
        if (!this.bestLap || lapTime < this.bestLap) {
          this.bestLap = lapTime;
          this.pendingGhost = { lapTime, samples: this.currentLapSamples.slice() };
        }
      }
      this.currentLapSamples = [];
      this.lap += 1;
      if (this.lap > this.totalLaps) {
        this.lap = this.totalLaps;
        this._finishRace();
      } else {
        this._emitHud(true);
      }
    }
  }

  _updateDrift(dt) {
    const p = this.player;
    if (p.drifting) {
      this.driftTimer += dt;
      this.driftCombo = clamp(1 + this.driftTimer * 0.55, 1, 5);
      this.driftScore += Math.abs(p.vSide) * Math.abs(p.speed) * dt * 0.35 * this.driftCombo;
    } else {
      this.driftTimer = 0;
      this.driftCombo = damp(this.driftCombo, 1, 2.5, dt);
    }
  }

  _updateEffects(dt) {
    const p = this.player;
    if (p.impact > 0.05) {
      const sgn = Math.sign(p.lateral) || 1;
      this.effects.emitSparks(p.pos, { x: p.side.x * sgn, z: p.side.z * sgn }, 14);
      this.rig.addShake(p.impact);
      this.audio.crash(p.impact);
      this._applyVehicleDamage(p.impact);
      p.impact = 0;
    }

    if (p.drifting && Math.abs(p.speed) > 6) {
      // Emit marks by travelled distance, not frame time, so spacing stays
      // consistent across different frame rates and vehicle speeds.
      this._skidDistance += Math.hypot(p.vel.x, p.vel.z) * dt;
      const bx = p.pos.x - Math.sin(p.yaw) * 1.35;
      const bz = p.pos.z - Math.cos(p.yaw) * 1.35;
      const sx = Math.cos(p.yaw) * 0.8;
      const sz = -Math.sin(p.yaw) * 0.8;
      const travelYaw = Math.atan2(p.vel.x, p.vel.z);
      const markWidth = 0.72 + p.driftAmount * 0.48;
      let emitted = 0;
      while (this._skidDistance >= 1.15 && emitted < 4) {
        this._skidDistance -= 1.15;
        this.effects.addTireMark(bx + sx, bz + sz, travelYaw, markWidth);
        this.effects.addTireMark(bx - sx, bz - sz, travelYaw, markWidth);
        emitted += 1;
      }
      this._skidTimer += dt;
      if (this._skidTimer >= 0.09) {
        this._skidTimer = 0;
        this.effects.emitSmoke(new THREE.Vector3(bx, 0, bz), 1, 0.75 + p.driftAmount * 0.55, 0.9 + p.driftAmount * 0.45);
      }
    } else {
      this._skidDistance = 0;
      if (p.offTrack && Math.abs(p.speed) > 5) {
        this._skidTimer += dt;
        if (this._skidTimer > 0.12) {
          this._skidTimer = 0;
          this.effects.emitSmoke(
            new THREE.Vector3(p.pos.x - Math.sin(p.yaw) * 1.3, 0, p.pos.z - Math.cos(p.yaw) * 1.3),
            1,
            1.4,
            0.6
          );
        }
      } else {
        this._skidTimer = 0;
      }
    }
  }

  _updateGhost(dt) {
    if (!this.ghostGroup || !this.ghostData) return;
    const elapsed = this.raceTime - this.lapStart;
    const samples = this.ghostData.samples;
    if (elapsed > this.ghostData.lapTime) {
      this.ghostGroup.visible = false;
      return;
    }
    let i = 1;
    while (i < samples.length && samples[i].t < elapsed) i++;
    const a = samples[Math.max(0, i - 1)];
    const b = samples[Math.min(samples.length - 1, i)];
    const span = b.t - a.t || 1;
    const t = clamp((elapsed - a.t) / span, 0, 1);
    this.ghostGroup.visible = true;
    this.ghostGroup.position.set(a.x + (b.x - a.x) * t, 0, a.z + (b.z - a.z) * t);
    this.ghostGroup.rotation.y = a.yaw + (b.yaw - a.yaw) * t;
  }

  _updateElimination(dt) {
    if (this.mode !== "elimination" || this.state !== "racing") return;
    this.elimTimer += dt;
    if (this.elimTimer < 30) return;
    this.elimTimer = 0;
    const playerTotal = (this.lap - 1) * this.track.length + this.lapProgress;
    const active = this.rivals.filter((r) => !r.eliminated);
    if (!active.length) return;
    let last = active[0];
    for (const rival of active) if (rival.totalDist < last.totalDist) last = rival;
    if (last.totalDist > playerTotal) {
      this.eliminated = true;
      this._finishRace();
    } else {
      last.eliminated = true;
      last.group.visible = false;
    }
  }

  _finishRace() {
    if (this.state === "finished") return;
    this.state = "finished";
    this.finishTimer = 0;
    this.timeScale = 0.35;
    this.effects.burstConfetti(this.player.pos);
    this.audio.finish();
    this.track.setStartLights(0, true);
    this.onState("finished");
    if (this.pendingGhost && typeof window !== "undefined") {
      try {
        window.localStorage.setItem(GHOST_KEY, JSON.stringify(this.pendingGhost));
      } catch {
        /* yoksay */
      }
    }
  }

  _buildResults() {
    const total = this.rivals.filter((r) => !r.eliminated).length + 1;
    const position = this.eliminated ? total : Math.min(this.position, total);
    const money = Math.max(
      300,
      REWARD.base + (total - position) * REWARD.perPosition + Math.round(this.driftScore / REWARD.driftDivisor)
    );
    let diamonds = 0;
    if (position === 1) diamonds = REWARD.diamondsWin;
    else if (position <= 3) diamonds = REWARD.diamondsPodium;
    if (this.driftScore > REWARD.driftDiamondScore) diamonds += REWARD.diamondsDrift;
    const xp = Math.max(80, 180 + (total - position) * 70 + Math.round(this.driftScore / 90));
    return {
      position,
      totalCars: total,
      raceTime: this.raceTime,
      bestLap: this.bestLap,
      laps: this.totalLaps,
      mode: this.mode,
      modeName: this.modeCfg.name,
      driftScore: Math.round(this.driftScore),
      money,
      diamonds,
      gold: money,
      xp,
      eliminated: !!this.eliminated,
      newBest: this.bestLap !== (this.save.bestLap ?? null),
    };
  }

  _syncVisual(dt) {
    const p = this.player;
    const g = this.playerVisual;
    g.position.set(p.pos.x, 0, p.pos.z);
    g.rotation.y = p.yaw;
    if (this.playerShadow) {
      this.playerShadow.position.set(p.pos.x, 0.018, p.pos.z);
      this.playerShadow.rotation.y = p.yaw;
      this.playerShadow.material.opacity = p.speed > 2 ? 0.72 : 0.48;
    }

    const speedLoad = clamp(Math.abs(p.speed) / 35, 0, 1);
    // Smooth high-frequency tire-force spikes before they reach the rendered chassis.
    // This keeps the suspension readable without transmitting fixed-step noise as vibration.
    this.visualLateralAccel = damp(this.visualLateralAccel, p.lateralAccel, 4.2, dt);
    // Roll follows filtered lateral load, with a small steering anticipation at speed.
    const lateralLoadRoll = -this.visualLateralAccel * 0.00125;
    const steeringAnticipation = -p.steer * speedLoad * 0.014;
    const roll = clamp(lateralLoadRoll + steeringAnticipation, -0.065, 0.065);
    g.rotation.z = damp(g.rotation.z, roll, 6, dt);
    // Chassis pitch follows pedal intensity and speed, rather than a fixed brake pose.
    const brakePitch = 0.012 + p.brakeInput * 0.028 * speedLoad;
    const pitch = p.braking ? brakePitch : p.throttle > 0.5 ? -0.013 * speedLoad : 0;
    g.rotation.x = damp(g.rotation.x, pitch, 5, dt);

    const wheels = this.playerModel?.userData?.wheels;
    if (wheels) {
      const suspension = {
        front: p.brakeInput * speedLoad * 0.055 - p.throttle * speedLoad * 0.018,
        rear: -p.brakeInput * speedLoad * 0.025 + p.throttle * speedLoad * 0.03,
        lateral: clamp(Math.abs(this.visualLateralAccel) * 0.0011, 0, 0.032) * Math.sign(this.visualLateralAccel || 0),
      };
      updateWheels(wheels, p.wheelSpin, p.steer * 0.82, suspension, dt);
    }

    const lights = this.playerModel?.userData?.lights;
    if (lights) {
      const braking = p.braking;
      lights.tails.forEach((tail) => {
        tail.material.opacity = braking ? 1 : 0.6;
        tail.scale.setScalar(braking ? 1.7 : 1.05);
      });
      lights.tailLenses?.forEach((lens) => {
        lens.material.emissiveIntensity = braking ? 2.1 : 0.65;
      });
      // Physical LED bars brighten with the brake lamps instead of relying only on glow sprites.
      lights.tailLeds?.forEach((led) => {
        led.material.color.setHex(braking ? 0xff8178 : 0xff251c);
      });
      if (lights.centerBrake) {
        lights.centerBrake.material.color.setHex(braking ? 0xff8178 : 0xff251c);
      }
    }
    this.nitroFx?.setActive(p.nitroActive, clamp(p.speed / 60, 0.2, 1), dt);
  }

  _emitHud(force = false, dt = 0) {
    this.hudTimer += dt;
    if (!force && this.hudTimer < 0.1) return;
    this.hudTimer = 0;
    const p = this.player;
    const playerTotal = (this.lap - 1) * this.track.length + this.lapProgress;
    const map = this.track.toMinimap(p.pos.x, p.pos.z);
    const rivals = this.rivals
      .filter((r) => !r.eliminated)
      .map((r) => {
        const m = this.track.toMinimap(r.group.position.x, r.group.position.z);
        return { x: m.x, y: m.y };
      });
    this.onHud({
      speed: Math.abs(p.speed) * 3.6,
      gear: p.gear,
      rpm: p.rpm,
      nitro: clamp(p.nitro / p.stats.nitroCap, 0, 1),
      nitroActive: p.nitroActive,
      lap: Math.min(this.lap, this.totalLaps),
      totalLaps: this.totalLaps,
      position: Math.min(this.position, this.rivals.filter((r) => !r.eliminated).length + 1),
      totalCars: this.rivals.filter((r) => !r.eliminated).length + 1,
      raceTime: this.raceTime,
      lapTime: this.raceTime - this.lapStart,
      bestLap: this.bestLap,
      driftScore: Math.round(this.driftScore),
      driftCombo: this.driftCombo,
      wrongWay: p.wrongWay,
      offTrack: p.offTrack,
      state: this.state,
      paused: this.paused,
      countdown: this.countdownValue,
      camera: this.rig.modeName,
      progress: clamp(playerTotal / (this.track.length * this.totalLaps), 0, 1),
      player: { x: map.x, y: map.y },
      rivals,
      fps: Math.round(this.fps),
    });
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    document.removeEventListener("visibilitychange", this._onVisibility);
    this.input?.dispose();
    this.audio?.dispose();
    this.effects?.dispose();
    this.obstacles?.dispose();
    this.env?.dispose();
    this.track?.dispose();
    // Araç materyalleri (geometri/doku paylaşımlı olduğu için sadece materyal)
    const disposeCar = (group) => {
      group?.traverse?.((obj) => {
        const mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
        mats.forEach((m) => m?.dispose?.());
      });
      group?.parent?.remove(group);
    };
    disposeCar(this.playerVisual);
    this.playerShadow?.parent?.remove(this.playerShadow);
    this.playerShadow?.geometry?.dispose();
    this.playerShadow?.material?.map?.dispose();
    this.playerShadow?.material?.dispose();
    this.rivals.forEach((r) => disposeCar(r.group));
    this.assets?.dispose();
    if (this.ghostGroup) {
      this.ghostGroup.parent?.remove(this.ghostGroup);
      this.ghostMesh?.geometry?.dispose();
      this.ghostMesh?.material?.dispose();
    }
    this.envRT?.dispose?.();
    this.composer?.dispose?.();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss?.();
      if (this.renderer.domElement?.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
    }
    this.renderer = null;
    this.scene = null;
  }
}