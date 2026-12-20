import * as THREE from "three";
import { TIME_PRESETS, ENV_MODELS } from "./config";
import { seededRandom, windowTexture, glowTexture, grassTexture } from "./utils";

/**
 * Çevre: aydınlık gökyüzü, güneş, bulutlar, gerçekçi evler,
 * yürüyen insanlar, tribünler, reklam panoları ve şehir silueti.
 */
export default class Environment {
  constructor(scene, track, settings, assets) {
    this.scene = scene;
    this.track = track;
    this.assets = assets;
    this.settings = settings;
    this.group = new THREE.Group();
    this.group.name = "environment";
    scene.add(this.group);
    this.rand = seededRandom(42);
    this.timeOfDay = settings.timeOfDay || "day";
    this.rainOn = !!settings.rain;
    this._centerPts = track.samples.filter((_, i) => i % 8 === 0).map((s) => s.p);
    this._time = 0;
    this.houseMats = [];
    this.cityMats = [];
    this.walkers = [];
    const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
    const smallViewport = typeof window !== "undefined" && Math.min(window.innerWidth, window.innerHeight) < 680;
    this.qualityTier = settings.quality === "high" ? "high" :
      (settings.quality === "low" || /Android|iPhone|iPad|iPod/i.test(ua) || smallViewport ? "low" : "medium");
    this.cityCellSize = this.track.length / 12;
    this.cityCells = new Map();
    this._cityCullTimer = 0;
    this.cityCullRange = this.qualityTier === "low" ? 430 : this.qualityTier === "medium" ? 610 : 820;

    this._buildLights();
    this._buildSky();
    this._buildSea();
    this._buildGround();
    this._buildHills();
    this._buildCity();
    this._buildHouses();
    this._buildLamps();
    this._buildRoadsideProps();
    this._loadGlbRoadsideProps();
    this._buildPedestrians();
    this._buildTrees();
    this._buildRain();
    this.applyPreset(this.timeOfDay);
    this.setRain(this.rainOn);
  }

  _getCityCell(dist) {
    const normalized = ((dist % this.track.length) + this.track.length) % this.track.length;
    const index = Math.floor(normalized / this.cityCellSize);
    let cell = this.cityCells.get(index);
    if (!cell) {
      const centerDist = (index + 0.5) * this.cityCellSize;
      const sample = this.track.sampleAt(centerDist);
      const group = new THREE.Group();
      group.name = `city-cell-${index}`;
      group.position.set(0, 0, 0);
      this.group.add(group);
      cell = { group, x: sample.pos.x, z: sample.pos.z, index };
      this.cityCells.set(index, cell);
    }
    return cell.group;
  }

  _updateCityCells(camera, dt) {
    if (!camera || !this.cityCells.size) return;
    this._cityCullTimer += dt;
    if (this._cityCullTimer < 0.18) return;
    this._cityCullTimer = 0;

    // Hücre merkezi tek başına ölçülürse, hücrenin uzak ucundaki binalar
    // kamera hâlâ görünür mesafedeyken topluca kaybolabilir.
    const cellRadius = this.cityCellSize * 0.5;
    const baseRange = this.cityCullRange + cellRadius;
    for (const cell of this.cityCells.values()) {
      const dx = camera.position.x - cell.x;
      const dz = camera.position.z - cell.z;
      const wasVisible = cell.group.visible;
      // Görünür hücreyi 35 m daha geç gizle; sınırda aç/kapa titreşimini azalt.
      const range = baseRange + (wasVisible ? 35 : 0);
      cell.group.visible = dx * dx + dz * dz <= range * range;
    }
  }

  _buildLights() {
    this.hemi = new THREE.HemisphereLight(0xbcd7f0, 0x4a5240, 0.72);
    this.group.add(this.hemi);
    this.ambient = new THREE.AmbientLight(0xffffff, 0.18);
    this.group.add(this.ambient);

    this.sun = new THREE.DirectionalLight(0xfff6e2, 1.45);
    this.sun.position.set(120, 160, 80);
    this.sun.castShadow = true;
    const shadowSize = this.qualityTier === "low" ? 512 : this.qualityTier === "medium" ? 1024 : 2048;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 320;
    this.sun.shadow.camera.left = -70;
    this.sun.shadow.camera.right = 70;
    this.sun.shadow.camera.top = 70;
    this.sun.shadow.camera.bottom = -70;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.035;
    this.group.add(this.sun);
    this.sun.target = new THREE.Object3D();
    this.group.add(this.sun.target);
  }

  _buildSky() {
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x2a72c8) },
        uBottom: { value: new THREE.Color(0xd6ebfb) },
        uGlow: { value: new THREE.Color(0x8fb6d8) },
        uSunDir: { value: new THREE.Vector3(0.5, 0.55, 0.35).normalize() },
        uSunColor: { value: new THREE.Color(0xfff3d0) },
        uSunPower: { value: 1 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uBottom;
        uniform vec3 uGlow;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSunPower;
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 col = mix(uBottom, uTop, smoothstep(-0.06, 0.75, h));
          col += uGlow * pow(max(0.0, 1.0 - abs(h)), 6.0) * 0.45;
          float sun = max(0.0, dot(normalize(vDir), normalize(uSunDir)));
          col += uSunColor * pow(sun, 220.0) * 1.4 * uSunPower;
          col += uSunColor * pow(sun, 8.0) * 0.22 * uSunPower;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 20), this.skyMat);
    this.group.add(this.sky);

    // Yıldızlar
    const starGeo = new THREE.BufferGeometry();
    const starCount = this.qualityTier === "low" ? 420 : this.qualityTier === "medium" ? 850 : 1400;
    const positions = new Float32Array(starCount * 3);
    const rand = seededRandom(9);
    for (let i = 0; i < starCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(rand() * 0.9);
      const r = 2200;
      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      positions[i * 3 + 1] = Math.cos(phi) * r * 0.85 + 60;
      positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xdce7ff,
      size: 2.2,
      sizeAttenuation: false,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      fog: false,
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.group.add(this.stars);

    // Güneş diski
    this.sunSpriteMat = new THREE.SpriteMaterial({
      map: glowTexture(),
      color: 0xfff4cf,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.sunSprite = new THREE.Sprite(this.sunSpriteMat);
    this.sunSprite.scale.set(340, 340, 1);
    this.sunSprite.position.set(900, 900, 620);
    this.group.add(this.sunSprite);

    // Ay
    this.moonMat = new THREE.SpriteMaterial({
      map: glowTexture(),
      color: 0xfff6e0,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.moon = new THREE.Sprite(this.moonMat);
    this.moon.scale.set(150, 150, 1);
    this.moon.position.set(-700, 620, -1500);
    this.group.add(this.moon);

    this._buildClouds();
  }

  _cloudTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 256, 128);
    const rand = seededRandom(17);
    for (let i = 0; i < 26; i++) {
      const x = 40 + rand() * 176;
      const y = 50 + rand() * 46;
      const r = 18 + rand() * 34;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, "rgba(255,255,255,0.95)");
      grad.addColorStop(0.55, "rgba(255,255,255,0.55)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildClouds() {
    this.clouds = new THREE.Group();
    this.cloudGroup = this.clouds;
    const tex = this._cloudTexture();
    const rand = seededRandom(64);
    this.cloudSprites = [];
    const cloudCount = this.qualityTier === "low" ? 10 : this.qualityTier === "medium" ? 16 : 22;
    for (let i = 0; i < cloudCount; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        fog: false,
      });
      const sprite = new THREE.Sprite(mat);
      const angle = rand() * Math.PI * 2;
      const radius = 500 + rand() * 900;
      sprite.position.set(Math.cos(angle) * radius, 230 + rand() * 200, Math.sin(angle) * radius);
      const s = 260 + rand() * 380;
      sprite.scale.set(s, s * 0.5, 1);
      this.clouds.add(sprite);
      this.cloudSprites.push({ sprite, speed: 0.6 + rand() * 1.2 });
    }
    this.group.add(this.clouds);
  }

  _buildSea() {
    const geo = new THREE.PlaneGeometry(6000, 6000, 1, 1);
    geo.rotateX(-Math.PI / 2);
    this.seaMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color(0x123b5d) },
        uShallow: { value: new THREE.Color(0x4387a8) },
        uGlow: { value: new THREE.Color(0xffe7bd) },
        uFogColor: { value: new THREE.Color(0xc4dcf0) },
        uFogDensity: { value: 0.0009 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying float vDist;
        varying vec3 vWorldPosition;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPosition = wp.xyz;
          vDist = length(wp.xyz - cameraPosition);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeep;
        uniform vec3 uShallow;
        uniform vec3 uGlow;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        varying vec2 vUv;
        varying float vDist;
        varying vec3 vWorldPosition;
        void main() {
          vec2 p = vUv * 140.0;
          float phaseA = p.x * 0.72 + p.y * 0.31 + uTime * 0.65;
          float phaseB = p.y * 0.58 - p.x * 0.24 - uTime * 0.48;
          float phaseC = (p.x - p.y) * 1.15 + uTime * 0.92;
          float waveA = sin(phaseA);
          float waveB = sin(phaseB);
          float waveC = sin(phaseC);
          float waveHeight = waveA * 0.48 + waveB * 0.34 + waveC * 0.18;
          vec2 waveGradient = vec2(
            cos(phaseA) * 0.72 * 0.48 - cos(phaseB) * 0.24 * 0.34 + cos(phaseC) * 1.15 * 0.18,
            cos(phaseA) * 0.31 * 0.48 + cos(phaseB) * 0.58 * 0.34 - cos(phaseC) * 1.15 * 0.18
          );
          vec3 normal = normalize(vec3(-waveGradient.x * 0.22, 1.0, -waveGradient.y * 0.22));
          vec3 viewDir = normalize(cameraPosition - vWorldPosition);
          vec3 lightDir = normalize(vec3(-0.36, 0.82, 0.44));
          vec3 halfDir = normalize(lightDir + viewDir);
          float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);
          float specular = pow(max(dot(normal, halfDir), 0.0), 72.0);
          float ripple = pow(max(0.0, sin(phaseC * 2.2 + waveA * 0.7)), 12.0);
          vec3 col = mix(uDeep, uShallow, 0.46 + waveHeight * 0.24);
          col += uGlow * (specular * 0.62 + ripple * 0.035 + fresnel * 0.12);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vDist * vDist);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      depthWrite: true,
    });
    this.sea = new THREE.Mesh(geo, this.seaMat);
    this.sea.position.y = -7;
    this.group.add(this.sea);
  }

  _buildGround() {
    const bbox = new THREE.Box3().setFromPoints(this.track.samples.map((s) => s.p));
    const size = bbox.getSize(new THREE.Vector3());
    const center = bbox.getCenter(new THREE.Vector3());
    const geo = new THREE.PlaneGeometry(size.x + 460, size.z + 460, 1, 1);
    geo.rotateX(-Math.PI / 2);
    const grass = grassTexture();
    grass.anisotropy = 8;
    const mat = new THREE.MeshStandardMaterial({
      map: grass,
      color: 0xffffff,
      roughness: 1,
      metalness: 0,
    });
    this.ground = new THREE.Mesh(geo, mat);
    this.ground.position.set(center.x, -0.14, center.z);
    this.ground.receiveShadow = true;
    this.group.add(this.ground);

    // Önceki geniş gri şehir plakası kaldırıldı; binalar artık doğal zemin üzerinde durur.
    this._bbox = { center, size };
  }

  _buildHills() {
    const rand = seededRandom(21);
    const mat = new THREE.MeshStandardMaterial({ color: 0x4c6247, roughness: 1, metalness: 0 });
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + rand() * 0.2;
      const radius = 1000 + rand() * 400;
      const height = 90 + rand() * 130;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(280 + rand() * 220, height, 24, 2), mat);
      cone.position.set(
        this._bbox.center.x + Math.cos(angle) * radius,
        height / 2 - 14,
        this._bbox.center.z + Math.sin(angle) * radius
      );
      cone.rotation.y = rand() * 6;
      this.group.add(cone);
    }
  }

  /** Verilen nokta pistten yeterince uzakta mı? (yarıçap dahil) */
  _fits(x, z, radius) {
    const q = this.track.query(x, z, -1);
    return Math.abs(q.lateral) - radius > this.track.margin + 1.5;
  }

  _spot(minLateral, maxLateral, along = null) {
    const rand = this.rand;
    const dist = along ?? rand() * this.track.length;
    const s = this.track.sampleAt(dist);
    const side = rand() > 0.5 ? 1 : -1;
    const lateral = (minLateral + rand() * (maxLateral - minLateral)) * side;
    return {
      x: s.pos.x + s.right.x * lateral,
      z: s.pos.z + s.right.z * lateral,
      yaw: Math.atan2(s.tan.x, s.tan.z),
      dist,
      side,
      lateral,
    };
  }

  _buildCity() {
    // Uzak siluette birkaç İstanbul işareti; yakın çevrede kutu bloklar yerine
    // lisanslı, dokulu GLB mimari modelleri kullanılır.
    this._buildMosque(-470, 520, 1);
    this._buildTower(760, 470, 78);
    this._buildTower(-720, -380, 60);
    this._loadGlbBuildings();
    this._buildBosphorusTraffic();
  }

  /** Pist kenarındaki gerçekçi evler */
  /** Pist çevresindeki mahalle dokusunu hücre bazlı instancing ile kur. */
  _buildHouses() {
    const count = this.qualityTier === "low" ? 30 : this.qualityTier === "medium" ? 42 : 54;
    const rand = seededRandom(151);
    const tex = windowTexture(5, 0.05);
    const bodyMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.05,
      color: 0xf3e7d2,
      roughness: 0.85,
      metalness: 0.04,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x666f79, roughness: 0.86, metalness: 0.08 });
    const balconyMat = new THREE.MeshStandardMaterial({ color: 0x68727c, roughness: 0.62, metalness: 0.58 });
    this.houseMats.push(bodyMat, roofMat, balconyMat);

    const bodyGeo = new THREE.BoxGeometry(1, 1, 1);
    const roofGeo = new THREE.BoxGeometry(1, 1, 1);
    const balconyFloorGeo = new THREE.BoxGeometry(1, 1, 1);
    const balconyRailGeo = new THREE.BoxGeometry(1, 1, 1);
    const balconySideGeo = new THREE.BoxGeometry(1, 1, 1);
    const rooftopUnitGeo = new THREE.BoxGeometry(1, 1, 1);
    const rooftopVentGeo = new THREE.BoxGeometry(1, 1, 1);
    const rooftopMat = new THREE.MeshStandardMaterial({
      color: 0x59636d, metalness: 0.62, roughness: 0.58,
    });
    this.houseMats.push(rooftopMat);
    const dummy = new THREE.Object3D();
    const batches = new Map();
    const spacing = this.track.length / count;

    for (let i = 0; i < count; i++) {
      const dist = i * spacing + spacing * 0.35;
      const side = i % 2 === 0 ? 1 : -1;
      const sample = this.track.sampleAt(dist);
      const lateral = this.track.margin + 9 + rand() * 14;
      const x = sample.pos.x + sample.right.x * lateral * side;
      const z = sample.pos.z + sample.right.z * lateral * side;
      const w = 7 + rand() * 5;
      const d = 7 + rand() * 4;
      const h = 5 + rand() * 3.6;
      if (!this._fits(x, z, Math.hypot(w, d) * 0.5)) continue;

      const yaw = Math.atan2(sample.tan.x, sample.tan.z) + (rand() - 0.5) * 0.25;
      dummy.position.set(x, h / 2, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      const bodyMatrix = dummy.matrix.clone();

      // Flat roof slab and low parapet suit the surrounding Istanbul apartment style.
      dummy.position.set(x, h + 0.12, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(w * 1.08, 0.24, d * 1.08);
      dummy.updateMatrix();
      const roofMatrix = dummy.matrix.clone();

      // Balconies face the circuit, not along the street tangent.
      // Their local depth axis is rotated onto the inward track normal.
      // Rooftop HVAC condensers and exhaust stacks add believable apartment services.
      const rooftopUnits = [];
      const rooftopVents = [];
      for (const unitSide of [-1, 1]) {
        const localX = unitSide * w * 0.22;
        const localZ = d * 0.12;
        const unitX = x + Math.cos(yaw) * localX + Math.sin(yaw) * localZ;
        const unitZ = z - Math.sin(yaw) * localX + Math.cos(yaw) * localZ;
        dummy.position.set(unitX, h + 0.62, unitZ);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1.25, 0.72, 0.92);
        dummy.updateMatrix();
        rooftopUnits.push(dummy.matrix.clone());

        const ventX = x - Math.sin(yaw) * unitSide * (w * 0.31);
        const ventZ = z + Math.cos(yaw) * unitSide * (w * 0.31);
        dummy.position.set(ventX, h + 0.66, ventZ);
        dummy.scale.set(0.3, 0.8, 0.3);
        dummy.updateMatrix();
        rooftopVents.push(dummy.matrix.clone());
      }

      const balconyFloors = [];
      const balconyFronts = [];
      const balconySides = [];
      const balconyYaw = yaw + side * Math.PI / 2;
      const balconyOffset = d * 0.5 + 0.42;
      const balconyX = x - sample.right.x * side * balconyOffset;
      const balconyZ = z - sample.right.z * side * balconyOffset;
      const balconyLevels = h > 7.2 ? 2 : 1;
      for (let level = 0; level < balconyLevels; level++) {
        const balconyY = h * (level === 0 ? 0.31 : 0.69);
        dummy.position.set(balconyX, balconyY, balconyZ);
        dummy.rotation.set(0, balconyYaw, 0);
        dummy.scale.set(w * 0.62, 0.14, 0.9);
        dummy.updateMatrix();
        balconyFloors.push(dummy.matrix.clone());

        const frontX = balconyX + Math.sin(balconyYaw) * 0.46;
        const frontZ = balconyZ + Math.cos(balconyYaw) * 0.46;
        dummy.position.set(frontX, balconyY + 0.42, frontZ);
        dummy.scale.set(w * 0.62, 0.72, 0.07);
        dummy.updateMatrix();
        balconyFronts.push(dummy.matrix.clone());

        for (const sign of [-1, 1]) {
          dummy.position.set(
            balconyX + Math.cos(balconyYaw) * sign * (w * 0.31),
            balconyY + 0.42,
            balconyZ - Math.sin(balconyYaw) * sign * (w * 0.31)
          );
          dummy.scale.set(0.07, 0.72, 0.88);
          dummy.updateMatrix();
          balconySides.push(dummy.matrix.clone());
        }
      }

      const normalized = ((dist % this.track.length) + this.track.length) % this.track.length;
      const cellIndex = Math.floor(normalized / this.cityCellSize);
      let batch = batches.get(cellIndex);
      if (!batch) {
        batch = { bodies: [], roofs: [], rooftopUnits: [], rooftopVents: [], balconyFloors: [], balconyFronts: [], balconySides: [] };
        batches.set(cellIndex, batch);
      }
      batch.bodies.push(bodyMatrix);
      batch.roofs.push(roofMatrix);
      batch.rooftopUnits.push(...rooftopUnits);
      batch.rooftopVents.push(...rooftopVents);
      batch.balconyFloors.push(...balconyFloors);
      batch.balconyFronts.push(...balconyFronts);
      batch.balconySides.push(...balconySides);
    }

    for (const [cellIndex, batch] of batches) {
      const cell = this._getCityCell(cellIndex * this.cityCellSize + 0.01);
      const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, batch.bodies.length);
      const roofs = new THREE.InstancedMesh(roofGeo, roofMat, batch.roofs.length);
      const rooftopUnitsMesh = new THREE.InstancedMesh(rooftopUnitGeo, rooftopMat, batch.rooftopUnits.length);
      const rooftopVentsMesh = new THREE.InstancedMesh(rooftopVentGeo, rooftopMat, batch.rooftopVents.length);
      const floors = new THREE.InstancedMesh(balconyFloorGeo, balconyMat, batch.balconyFloors.length);
      const fronts = new THREE.InstancedMesh(balconyRailGeo, balconyMat, batch.balconyFronts.length);
      const sides = new THREE.InstancedMesh(balconySideGeo, balconyMat, batch.balconySides.length);
      const cast = this.qualityTier !== "low";
      bodies.castShadow = cast;
      bodies.receiveShadow = cast;
      roofs.castShadow = cast;
      rooftopUnitsMesh.castShadow = cast;
      rooftopVentsMesh.castShadow = cast;
      floors.castShadow = cast;
      fronts.castShadow = cast;
      sides.castShadow = cast;
      batch.bodies.forEach((matrix, index) => bodies.setMatrixAt(index, matrix));
      batch.roofs.forEach((matrix, index) => roofs.setMatrixAt(index, matrix));
      batch.rooftopUnits.forEach((matrix, index) => rooftopUnitsMesh.setMatrixAt(index, matrix));
      batch.rooftopVents.forEach((matrix, index) => rooftopVentsMesh.setMatrixAt(index, matrix));
      batch.balconyFloors.forEach((matrix, index) => floors.setMatrixAt(index, matrix));
      batch.balconyFronts.forEach((matrix, index) => fronts.setMatrixAt(index, matrix));
      batch.balconySides.forEach((matrix, index) => sides.setMatrixAt(index, matrix));
      for (const mesh of [bodies, roofs, rooftopUnitsMesh, rooftopVentsMesh, floors, fronts, sides]) mesh.instanceMatrix.needsUpdate = true;
      cell.add(bodies, roofs, rooftopUnitsMesh, rooftopVentsMesh, floors, fronts, sides);
    }
  }

  _buildMosque(x, z, scale = 1) {
    const group = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.8, metalness: 0.08 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(34, 18, 34), stone);
    base.position.y = 9;
    base.castShadow = true;
    group.add(base);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(15, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), stone);
    dome.position.y = 18;
    group.add(dome);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffcf8a });
    for (const sign of [-1, 1]) {
      const minaret = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.1, 46, 10), stone);
      minaret.position.set(sign * 21, 23, 8);
      group.add(minaret);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7, 10), stone);
      cap.position.set(sign * 21, 50, 8);
      group.add(cap);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.16, 6, 12), glowMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(sign * 21, 34, 8);
      group.add(ring);
    }
    group.position.set(x, 0, z);
    group.scale.setScalar(scale);
    this.group.add(group);
  }

  _buildTower(x, z, height) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xb9c1cc, roughness: 0.6, metalness: 0.3 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(7, 12, height, 24, 3), mat);
    body.position.y = height / 2;
    body.castShadow = true;
    group.add(body);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(7, 26, 24, 2), mat);
    spire.position.y = height + 13;
    group.add(spire);
    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(7.4, 7.4, 1.4, 8),
      new THREE.MeshBasicMaterial({ color: 0xffb35c })
    );
    glow.position.y = height - 8;
    group.add(glow);
    group.position.set(x, 0, z);
    this.group.add(group);
  }

  async _loadGlbBuildings() {
    const urls = ENV_MODELS.buildings || [];
    const lowPower = this.qualityTier === "low";
    const targetCount = this.qualityTier === "low" ? 6 : this.qualityTier === "medium" ? 10 : 14;
    const models = [];
    for (const url of urls) {
      try {
        const model = await this.assets.loadProp(url);
        if (model && this.group) {
          model.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          if (size.y > 0.1 && size.x > 0.1 && size.z > 0.1) models.push({ model, size, minY: box.min.y });
        }
      } catch (error) {
        console.warn("[APEX] Mimari GLB yüklenemedi:", error?.message || error);
      }
    }
    // Harici GLB ağına erişilemezse oyunun çevresi boş kalmasın:
    // repoda bulunan yerel şehir modelleri güvenli yedek olarak yüklenir.
    if (models.length < 2) {
      for (const url of ENV_MODELS.fallbackBuildings || []) {
        try {
          const model = await this.assets.loadProp(url);
          if (!model || !this.group) continue;
          model.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          if (size.y > 0.1 && size.x > 0.1 && size.z > 0.1) {
            models.push({ model, size, minY: box.min.y });
          }
        } catch (error) {
          console.warn("[APEX] Yedek bina GLB yüklenemedi:", error?.message || error);
        }
      }
    }
    if (!this.group || !models.length) return;

    // Yerleşimler pist örneklerinden deterministik üretilir; model tabanı zemine
    // oturtulur, dönüşü yol teğetine göre yapılır ve pist güvenlik payı korunur.
    let placed = 0;
    for (let i = 0; i < targetCount * 3 && placed < targetCount; i++) {
      const entry = models[i % models.length];
      const dist = (i + 0.5) * (this.track.length / targetCount);
      const sample = this.track.sampleAt(dist);
      const side = i % 2 === 0 ? 1 : -1;
      const lateral = 31 + (i % 3) * 4;
      const x = sample.pos.x + sample.right.x * lateral * side;
      const z = sample.pos.z + sample.right.z * lateral * side;
      const targetHeight = 8.5 + (i % 4) * 1.1;
      const scale = targetHeight / entry.size.y;
      const radius = Math.max(entry.size.x, entry.size.z) * scale * 0.52;
      if (!this._fits(x, z, radius)) continue;

      const clone = entry.model.clone(true);
      clone.scale.setScalar(scale);
      clone.position.set(x, -entry.minY * scale, z);
      clone.rotation.y = Math.atan2(sample.tan.x, sample.tan.z) + (i % 3 - 1) * 0.12;
      clone.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = !lowPower;
          obj.receiveShadow = !lowPower;
          if (obj.material) {
            const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
            materials.forEach((material) => {
              material.side = THREE.FrontSide;
              material.needsUpdate = true;
            });
          }
        }
      });
      this._getCityCell(dist).add(clone);
      placed++;
    }
    if (placed < targetCount) {
      console.warn(`[APEX] Mimari yerleşimi: ${placed}/${targetCount} model pist açıklığına sığdı.`);
    }
  }

  _buildLamps() {
    const spacing = 44;
    const count = Math.ceil(this.track.length / spacing) * 2;
    const poleGeo = new THREE.CylinderGeometry(0.12, 0.19, 8.6, 8);
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x303943, metalness: 0.78, roughness: 0.32,
    });
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, count);

    // Direkten armatüre uzanan kısa metal kol ve aerodinamik lamba kasası.
    const armGeo = new THREE.BoxGeometry(1.28, 0.14, 0.18);
    const armMat = new THREE.MeshStandardMaterial({
      color: 0x424c57, metalness: 0.82, roughness: 0.3,
    });
    const arms = new THREE.InstancedMesh(armGeo, armMat, count);

    const headGeo = new THREE.BoxGeometry(1.55, 0.2, 0.72);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0x687481, metalness: 0.68, roughness: 0.3,
    });
    const heads = new THREE.InstancedMesh(headGeo, headMat, count);

    // Geniş LED paneli; emissive yüzey gece presetinde daha belirgin görünür.
    const lensGeo = new THREE.BoxGeometry(1.22, 0.035, 0.48);
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xfff2d2,
      emissive: 0xffd99a,
      emissiveIntensity: 0.48,
      roughness: 0.28,
      metalness: 0.02,
    });
    const lenses = new THREE.InstancedMesh(lensGeo, lensMat, count);
    const diodeGeo = new THREE.BoxGeometry(0.14, 0.018, 0.055);
    const diodeMat = new THREE.MeshBasicMaterial({
      color: 0xfff4d6,
      toneMapped: false,
    });
    const diodes = new THREE.InstancedMesh(diodeGeo, diodeMat, count * 12);

    const dummy = new THREE.Object3D();
    const across = new THREE.Vector3();
    const along = new THREE.Vector3();
    const lampAxis = new THREE.Vector3(1, 0, 0);
    let i = 0;
    const offset = this.track.halfWidth + this.track.shoulder + 1.9;
    for (let d = 0; d < this.track.length; d += spacing) {
      for (const sign of [1, -1]) {
        if (i >= count) break;
        const s = this.track.sampleAt(d + (sign > 0 ? 0 : spacing / 2));
        const x = s.pos.x + s.right.x * offset * sign;
        const z = s.pos.z + s.right.z * offset * sign;

        dummy.position.set(x, 4.3, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poles.setMatrixAt(i, dummy.matrix);

        // Kol, direğin üzerinden yol tarafına doğru uzanır.
        across.set(-s.right.x * sign, 0, -s.right.z * sign).normalize();
        dummy.position.set(x + across.x * 0.62, 8.42, z + across.z * 0.62);
        dummy.quaternion.setFromUnitVectors(lampAxis, across);
        dummy.updateMatrix();
        arms.setMatrixAt(i, dummy.matrix);

        const headX = x + across.x * 1.22;
        const headZ = z + across.z * 1.22;
        dummy.position.set(headX, 8.48, headZ);
        dummy.quaternion.setFromUnitVectors(lampAxis, across);
        dummy.updateMatrix();
        heads.setMatrixAt(i, dummy.matrix);

        dummy.position.set(headX, 8.365, headZ);
        dummy.updateMatrix();
        lenses.setMatrixAt(i, dummy.matrix);

        // Individual LED emitters beneath the diffuser make the fixture read as a real panel.
        along.set(s.tan.x, 0, s.tan.z).normalize();
        for (let row = -1; row <= 1; row += 2) {
          for (let col = 0; col < 6; col++) {
            const lateral = (col - 2.5) * 0.17;
            dummy.position.set(
              headX + across.x * lateral + along.x * row * 0.14,
              8.337,
              headZ + across.z * lateral + along.z * row * 0.14
            );
            dummy.quaternion.setFromUnitVectors(lampAxis, across);
            dummy.updateMatrix();
            diodes.setMatrixAt(i * 12 + (row === -1 ? 0 : 6) + col, dummy.matrix);
          }
        }
        i++;
      }
    }

    for (const mesh of [poles, arms, heads, lenses]) {
      mesh.count = i;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = this.qualityTier === "high" && mesh !== lenses;
      mesh.receiveShadow = this.qualityTier === "high";
    }
    // Each lamp contributes twelve diode instances; do not collapse this batch
    // to the per-lamp count in the shared setup loop above.
    diodes.count = i * 12;
    diodes.instanceMatrix.needsUpdate = true;
    diodes.castShadow = false;
    diodes.receiveShadow = false;
    this.group.add(poles, arms, heads, lenses, diodes);
  }

  _buildRoadsideProps() {
    const interval = 96;
    const count = Math.floor(this.track.length / interval);
    for (let i = 0; i < count; i++) {
      const dist = i * interval + 26;
      const kind = i % 6;
      if (kind === 0) this._buildGrandstand(dist, i % 2 === 0 ? 1 : -1);
      else if (kind === 1) this._buildBillboard(dist, i % 2 === 0 ? -1 : 1);
      else if (kind === 2) this._buildTent(dist);
      else if (kind === 3) this._buildBridgePillar(dist);
      else if (kind === 4) this._buildTunnel(dist);
      else this._buildFlags(dist);
    }
    this._buildBridge();
    this._buildPedestrianBridge();
    this._buildStreetFurniture();
  }

  _buildPedestrianBridge() {
    // Yaya köprüsü pistin üzerinden geçer; ayaklar bariyerlerin dışında kalır.
    const dist = this.track.length * 0.34;
    const sample = this.track.sampleAt(dist);
    const yaw = Math.atan2(sample.tan.x, sample.tan.z);
    const halfSpan = this.track.halfWidth + this.track.shoulder + 5.5;
    const span = halfSpan * 2;
    const group = new THREE.Group();
    const concrete = new THREE.MeshStandardMaterial({ color: 0xb9c3cc, roughness: 0.78, metalness: 0.12 });
    const rail = new THREE.MeshStandardMaterial({ color: 0x3d596c, roughness: 0.38, metalness: 0.72 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(span, 0.7, 3.8), concrete);
    deck.position.y = 8.55;
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    // Twin longitudinal girders and cross members make the bridge read as a structure.
    const dummy = new THREE.Object3D();
    const girders = new THREE.InstancedMesh(
      new THREE.BoxGeometry(span, 0.42, 0.34),
      rail,
      2
    );
    for (let i = 0; i < 2; i++) {
      dummy.position.set(0, 8.02, i === 0 ? -1.42 : 1.42);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      girders.setMatrixAt(i, dummy.matrix);
    }
    girders.instanceMatrix.needsUpdate = true;
    group.add(girders);
    const crossCount = Math.max(4, Math.floor(span / 5));
    const crossGeo = new THREE.BoxGeometry(0.22, 0.28, 3.45);
    const crossMembers = new THREE.InstancedMesh(crossGeo, rail, crossCount);
    for (let i = 0; i < crossCount; i++) {
      const x = -halfSpan + (i / Math.max(1, crossCount - 1)) * span;
      dummy.position.set(x, 8.04, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      crossMembers.setMatrixAt(i, dummy.matrix);
    }
    crossMembers.instanceMatrix.needsUpdate = true;
    group.add(crossMembers);

    const balusterSpacing = 1.85;
    const balusterCount = Math.ceil(span / balusterSpacing) + 1;
    const balusters = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.11, 0.62, 0.11),
      rail,
      balusterCount * 2
    );
    let balusterIndex = 0;
    for (const z of [-1.72, 1.72]) {
      for (let i = 0; i < balusterCount; i++) {
        const x = -halfSpan + (i / Math.max(1, balusterCount - 1)) * span;
        dummy.position.set(x, 9.13, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        balusters.setMatrixAt(balusterIndex++, dummy.matrix);
      }
    }
    balusters.count = balusterIndex;
    balusters.instanceMatrix.needsUpdate = true;
    group.add(balusters);

    for (const z of [-1.72, 1.72]) {
      const handrail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.16, 0.16), rail);
      handrail.position.set(0, 9.35, z);
      group.add(handrail);
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.09, 0.09), rail);
      midRail.position.set(0, 8.98, z);
      group.add(midRail);
    }
    for (const x of [-halfSpan, halfSpan]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.2, 1.0), concrete);
      leg.position.set(x, 4.1, 0);
      leg.castShadow = true;
      group.add(leg);
      // Dış tarafta zemine inen basamaklı erişim; pist açıklığına girmez.
      for (let step = 0; step < 7; step++) {
        const stair = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 0.72), concrete);
        stair.position.set(x + Math.sign(x) * (2.2 + step * 0.52), 0.55 + step * 1.02, 0);
        group.add(stair);
      }
    }
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xffe0a6 });
    for (let x = -halfSpan + 4; x < halfSpan; x += 8) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.42), lightMat);
      lamp.position.set(x, 9.12, 0);
      group.add(lamp);
    }
    group.position.set(sample.pos.x, 0, sample.pos.z);
    group.rotation.y = yaw;
    this.group.add(group);
    this.pedestrianBridge = group;
  }

  _buildStreetFurniture() {
    const count = this.qualityTier === "low" ? 18 : this.qualityTier === "medium" ? 30 : 44;
    const benchMetal = new THREE.MeshStandardMaterial({ color: 0x344958, metalness: 0.68, roughness: 0.42 });
    const benchWood = new THREE.MeshStandardMaterial({ color: 0x98704c, roughness: 0.78 });
    const planterMat = new THREE.MeshStandardMaterial({ color: 0x7d8588, roughness: 0.9 });
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0x356b43, roughness: 0.96 });
    const dummy = new THREE.Object3D();
    const benches = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.16, 0.62), benchWood, count);
    const backs = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.72, 0.12), benchWood, count);
    const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.48, 0.52), benchMetal, count * 2);
    const seatSlats = new THREE.InstancedMesh(new THREE.BoxGeometry(2.16, 0.045, 0.16), benchWood, count * 3);
    const backSlats = new THREE.InstancedMesh(new THREE.BoxGeometry(2.16, 0.13, 0.075), benchWood, count * 3);
    const armPosts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.46, 0.1), benchMetal, count * 2);
    const armRails = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.08, 0.58), benchMetal, count * 2);
    const planters = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.72, 1.25), planterMat, count);
    const shrubs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.72, 7, 5), shrubMat, count * 2);
    let placed = 0;
    for (let i = 0; i < count * 3 && placed < count; i++) {
      const dist = (i * 37.7 + 18) % this.track.length;
      const sample = this.track.sampleAt(dist);
      const side = i % 2 === 0 ? 1 : -1;
      const lateral = this.track.margin + 15 + (i % 3) * 3.5;
      const x = sample.pos.x + sample.right.x * lateral * side;
      const z = sample.pos.z + sample.right.z * lateral * side;
      if (!this._fits(x, z, 2.2)) continue;
      const yaw = Math.atan2(sample.tan.x, sample.tan.z) + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
      const localPoint = (lx, lz) => ({
        x: x + Math.cos(yaw) * lx + Math.sin(yaw) * lz,
        z: z - Math.sin(yaw) * lx + Math.cos(yaw) * lz,
      });
      dummy.position.set(x, 0.58, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      benches.setMatrixAt(placed, dummy.matrix);
      dummy.position.set(x, 1.02, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.updateMatrix();
      backs.setMatrixAt(placed, dummy.matrix);

      for (let k = 0; k < 2; k++) {
        const p = localPoint(k ? 0.82 : -0.82, 0);
        dummy.position.set(p.x, 0.28, p.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        legs.setMatrixAt(placed * 2 + k, dummy.matrix);
      }

      // Three separate timber slats give the seat and backrest a real bench profile.
      for (let k = 0; k < 3; k++) {
        const offset = (k - 1) * 0.19;
        const seat = localPoint(0, offset);
        dummy.position.set(seat.x, 0.685, seat.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        seatSlats.setMatrixAt(placed * 3 + k, dummy.matrix);

        const back = localPoint(0, -0.32);
        dummy.position.set(back.x, 0.83 + k * 0.2, back.z);
        dummy.updateMatrix();
        backSlats.setMatrixAt(placed * 3 + k, dummy.matrix);
      }

      // Metal armrest uprights and rails on both ends.
      for (let k = 0; k < 2; k++) {
        const end = k ? 0.98 : -0.98;
        const post = localPoint(end, -0.02);
        dummy.position.set(post.x, 0.88, post.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        armPosts.setMatrixAt(placed * 2 + k, dummy.matrix);

        const railPoint = localPoint(end, 0.02);
        dummy.position.set(railPoint.x, 1.1, railPoint.z);
        dummy.updateMatrix();
        armRails.setMatrixAt(placed * 2 + k, dummy.matrix);
      }

      dummy.position.set(x + sample.right.x * side * 2.6, 0.36, z + sample.right.z * side * 2.6);
      dummy.rotation.set(0, yaw, 0);
      dummy.updateMatrix();
      planters.setMatrixAt(placed, dummy.matrix);
      for (let k = 0; k < 2; k++) {
        dummy.position.set(x + sample.right.x * side * (2.35 + k * 0.5), 1.0, z + sample.right.z * side * (2.35 + k * 0.5));
        dummy.scale.set(0.85, 0.8 + (k % 2) * 0.2, 0.85);
        dummy.updateMatrix();
        shrubs.setMatrixAt(placed * 2 + k, dummy.matrix);
      }
      placed++;
    }
    for (const mesh of [benches, backs, legs, seatSlats, backSlats, armPosts, armRails, planters, shrubs]) {
      mesh.count = mesh === legs || mesh === armPosts || mesh === armRails || mesh === shrubs
        ? placed * 2
        : mesh === seatSlats || mesh === backSlats
          ? placed * 3
          : placed;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = this.qualityTier !== "low";
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
  }

  _buildBosphorusTraffic() {
    // Uzak su hattında küçük feribot siluetleri; pist fiziğiyle ilişkileri yoktur.
    const ferryMat = new THREE.MeshStandardMaterial({ color: 0xe9e6dc, roughness: 0.72 });
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x263c50, roughness: 0.62, metalness: 0.18 });
    const windowMat = new THREE.MeshBasicMaterial({ color: 0x8dc2d9 });
    const boats = new THREE.Group();
    const rand = seededRandom(2026);
    const center = this._bbox?.center || new THREE.Vector3();
    const positions = [[-640, -430], [520, -620], [760, 380], [-820, 260]];
    for (let i = 0; i < positions.length; i++) {
      const [dx, dz] = positions[i];
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(34, 4.2, 9), hullMat);
      hull.position.y = -3.5;
      boat.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(19, 7, 7), ferryMat);
      cabin.position.set(-1, 2, 0);
      boat.add(cabin);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(10, 3.2, 6), ferryMat);
      upper.position.set(-2, 7, 0);
      boat.add(upper);
      for (let w = 0; w < 6; w++) {
        const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.12), windowMat);
        windowMesh.position.set(-8 + w * 3, 2.3, 3.58);
        boat.add(windowMesh);
      }
      boat.position.set(center.x + dx, -2.5, center.z + dz);
      boat.rotation.y = rand() * Math.PI * 2;
      boats.add(boat);
    }
    this.group.add(boats);
    this.ferries = boats;
  }
  _buildGrandstand(dist, side) {
    const s = this.track.sampleAt(dist);
    const yaw = Math.atan2(s.tan.x, s.tan.z);
    const group = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: 0xdfe3e9, roughness: 0.9, metalness: 0.06 });
    for (let step = 0; step < 5; step++) {
      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(34, 1.1, 2.5), baseMat);
      stepMesh.position.set(0, 0.55 + step * 1.05, step * 2.5);
      stepMesh.receiveShadow = true;
      group.add(stepMesh);
    }
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(34, 0.35, 15),
      new THREE.MeshStandardMaterial({ color: 0xcfd5dd, roughness: 0.7, metalness: 0.2 })
    );
    roof.position.set(0, 7.4, 5);
    roof.rotation.x = -0.12;
    group.add(roof);
    for (const dx of [-16, 16]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.4, 0.4), baseMat);
      post.position.set(dx, 3.7, 11);
      group.add(post);
    }

    const crowdGeo = new THREE.BoxGeometry(0.44, 0.66, 0.44);
    const crowdMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const headGeo = new THREE.SphereGeometry(0.17, 8, 6);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xf0d1b0, roughness: 0.86 });
    const crowdCount = 190;
    const crowd = new THREE.InstancedMesh(crowdGeo, crowdMat, crowdCount);
    const heads = new THREE.InstancedMesh(headGeo, headMat, crowdCount);
    const seatCount = 50;
    const seatGeo = new THREE.BoxGeometry(2.7, 0.13, 0.48);
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x344958, metalness: 0.52, roughness: 0.48 });
    const seats = new THREE.InstancedMesh(seatGeo, seatMat, seatCount);
    const seatBacks = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2.7, 0.42, 0.1),
      seatMat,
      seatCount
    );
    const seatPalette = [0x123f68, 0x176b87, 0xb52e32, 0xe0a52a, 0x263746];
    const colors = new Float32Array(crowdCount * 3);
    const rand = seededRandom(dist + 5);
    const dummy = new THREE.Object3D();
    let seatIndex = 0;
    for (let i = 0; i < crowdCount; i++) {
      const step = Math.floor(rand() * 5);
      const x = -16 + rand() * 32;
      const z = step * 2.5 + rand() * 0.8;
      const scale = 0.85 + rand() * 0.45;
      dummy.position.set(x, 1.35 + step * 1.05, z);
      dummy.scale.setScalar(scale);
      dummy.rotation.y = rand() * 6;
      dummy.updateMatrix();
      crowd.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 1.82 + step * 1.05 + 0.08 * scale, z);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);
      colors[i * 3] = 0.35 + rand() * 0.65;
      colors[i * 3 + 1] = 0.3 + rand() * 0.6;
      colors[i * 3 + 2] = 0.35 + rand() * 0.65;
    }
    for (let row = 0; row < 5; row++) {
      for (let column = 0; column < 10; column++) {
        const x = -15.2 + column * 3.35;
        const z = row * 2.5 + 1.2;
        dummy.position.set(x, 1.18 + row * 1.05, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        seats.setMatrixAt(seatIndex, dummy.matrix);
        dummy.position.y += 0.32;
        dummy.position.z -= 0.22;
        dummy.updateMatrix();
        seatBacks.setMatrixAt(seatIndex, dummy.matrix);
        const seatColor = new THREE.Color(seatPalette[Math.floor(column / 2) % seatPalette.length]);
        seats.setColorAt(seatIndex, seatColor);
        seatBacks.setColorAt(seatIndex, seatColor);
        seatIndex++;
      }
    }
    crowd.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
    heads.instanceColor = new THREE.InstancedBufferAttribute(colors.slice(), 3);
    seats.instanceMatrix.needsUpdate = true;
    seatBacks.instanceMatrix.needsUpdate = true;
    if (seats.instanceColor) seats.instanceColor.needsUpdate = true;
    if (seatBacks.instanceColor) seatBacks.instanceColor.needsUpdate = true;

    // Side access rails and upper perimeter guardrails make the stand read as a venue.
    const railMat = new THREE.MeshStandardMaterial({ color: 0x53616e, metalness: 0.78, roughness: 0.34 });
    const railGeo = new THREE.BoxGeometry(0.12, 0.12, 12.5);
    const rails = new THREE.InstancedMesh(railGeo, railMat, 8);
    const railPosts = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.1, 1.05, 0.1), railMat, 20
    );
    let railIndex = 0;
    let postIndex = 0;
    for (const x of [-16.8, 16.8]) {
      for (const y of [2.2, 4.3, 6.4, 7.15]) {
        dummy.position.set(x, y, 6.25);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rails.setMatrixAt(railIndex++, dummy.matrix);
      }
      for (let z = 0; z <= 10; z += 2.5) {
        dummy.position.set(x, 1.0 + Math.min(z / 2.5, 4) * 1.05, z);
        dummy.updateMatrix();
        railPosts.setMatrixAt(postIndex++, dummy.matrix);
      }
    }
    rails.count = railIndex;
    railPosts.count = postIndex;
    rails.instanceMatrix.needsUpdate = true;
    railPosts.instanceMatrix.needsUpdate = true;
    // Exposed steel roof purlins and edge girders add a readable grandstand structure.
    const trussMat = new THREE.MeshStandardMaterial({
      color: 0x465462, metalness: 0.82, roughness: 0.36,
    });
    const roofRibs = new THREE.InstancedMesh(
      new THREE.BoxGeometry(34.4, 0.16, 0.2), trussMat, 5
    );
    const roofGirders = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.18, 0.18, 15.2), trussMat, 2
    );
    const roofBraces = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.12, 2.1, 0.12), trussMat, 4
    );
    for (let i = 0; i < 5; i++) {
      dummy.position.set(0, 7.12, -2 + i * 3.5);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      roofRibs.setMatrixAt(i, dummy.matrix);
    }
    for (let i = 0; i < 2; i++) {
      dummy.position.set(i === 0 ? -16.7 : 16.7, 7.08, 5);
      dummy.updateMatrix();
      roofGirders.setMatrixAt(i, dummy.matrix);
    }
    let braceIndex = 0;
    for (const x of [-15.8, 15.8]) {
      for (const z of [0.4, 9.6]) {
        dummy.position.set(x, 6.05, z);
        dummy.rotation.set(0, 0, x < 0 ? -0.24 : 0.24);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        roofBraces.setMatrixAt(braceIndex++, dummy.matrix);
      }
    }
    roofRibs.instanceMatrix.needsUpdate = true;
    roofGirders.instanceMatrix.needsUpdate = true;
    roofBraces.instanceMatrix.needsUpdate = true;
    group.add(crowd, heads, seats, seatBacks, rails, railPosts, roofRibs, roofGirders, roofBraces);

    // Tribünün 34 m genişliği yolun enine bakar; merkezi yalnızca 11 m
    // dışarı almak iç kenarı bankete taşıyordu. Yarı genişlik + güvenlik payı ekle.
    const standHalfWidth = 17;
    const offset = this.track.margin + standHalfWidth + 4.5;
    group.position.set(s.pos.x + s.right.x * offset * side, 0, s.pos.z + s.right.z * offset * side);
    group.rotation.y = yaw + (side > 0 ? 0 : Math.PI);
    this.group.add(group);
  }

  _buildBillboard(dist, side) {
    const s = this.track.sampleAt(dist);
    const yaw = Math.atan2(s.tan.x, s.tan.z);
    const group = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0x8b939d, metalness: 0.7, roughness: 0.35 });
    for (const dx of [-3.6, 3.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.34, 7.6, 0.34), postMat);
      post.position.set(dx, 3.8, 0);
      group.add(post);
    }
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    const texts = ["APEX ANADOLU", "MET PRODUCTION", "BOĞAZ GT", "NITRO", "İSTANBUL", "TURBO"];
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, "#111827");
    grad.addColorStop(1, "#2b1b12");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = "#e0a52a";
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 500, 244);
    ctx.fillStyle = "#f7e6bf";
    ctx.font = "800 60px 'Barlow Condensed', Arial Narrow, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(texts[Math.floor(dist / 96) % texts.length], 256, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 4.8),
      new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    );
    panel.position.set(0, 6.9, 0);
    group.add(panel);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x4a5662, metalness: 0.78, roughness: 0.34 });
    const framePieces = [
      [0, 9.34, 0.08, 10.05, 0.18, 0.2],
      [0, 4.46, 0.08, 10.05, 0.18, 0.2],
      [-4.94, 6.9, 0.08, 0.18, 4.9, 0.2],
      [4.94, 6.9, 0.08, 0.18, 4.9, 0.2],
    ];
    for (const [x, y, z, width, height, depth] of framePieces) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), frameMat);
      rail.position.set(x, y, z);
      group.add(rail);
    }
    for (const sign of [-1, 1]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 5.4, 0.14), postMat);
      brace.position.set(sign * 3.15, 6.85, -0.18);
      brace.rotation.z = sign * 0.42;
      group.add(brace);
    }
    const offset = this.track.margin + 11;
    group.position.set(s.pos.x + s.right.x * offset * side, 0, s.pos.z + s.right.z * offset * side);
    group.rotation.y = yaw + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
    this.group.add(group);
  }

  _buildTent(dist) {
    const s = this.track.sampleAt(dist);
    const side = Math.floor(dist / 96) % 2 === 0 ? 1 : -1;
    const offset = this.track.margin + 13;
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.85 });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6, 2.8, 4), mat);
    roof.position.y = 3.6;
    roof.rotation.y = Math.PI / 4;
    group.add(roof);
    for (const [dx, dz] of [
      [-3.2, -3.2],
      [3.2, -3.2],
      [-3.2, 3.2],
      [3.2, 3.2],
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 6), mat);
      post.position.set(dx, 1.3, dz);
      group.add(post);
    }
    group.position.set(s.pos.x + s.right.x * offset * side, 0, s.pos.z + s.right.z * offset * side);
    group.rotation.y = Math.atan2(s.tan.x, s.tan.z);
    this.group.add(group);
  }

  _buildFlags(dist) {
    const s = this.track.sampleAt(dist);
    const offset = this.track.margin + 5.5;
    if (!this.turkishFlagTexture) {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 160;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#e30a17";
      ctx.fillRect(0, 0, 256, 160);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(92, 80, 47, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e30a17";
      ctx.beginPath();
      ctx.arc(108, 70, 38, 0, Math.PI * 2);
      ctx.fill();
      const cx = 151, cy = 80, outer = 22, inner = 9;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const radius = k % 2 === 0 ? outer : inner;
        const angle = -Math.PI / 2 + k * Math.PI / 5;
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      this.turkishFlagTexture = new THREE.CanvasTexture(canvas);
      this.turkishFlagTexture.colorSpace = THREE.SRGBColorSpace;
    }
    const mat = new THREE.MeshStandardMaterial({
      map: this.turkishFlagTexture,
      side: THREE.DoubleSide,
      roughness: 0.8,
    });
    for (const sign of [1, -1]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 5.4, 6),
        new THREE.MeshStandardMaterial({ color: 0xb6bdc6, metalness: 0.6, roughness: 0.35 })
      );
      const x = s.pos.x + s.right.x * offset * sign;
      const z = s.pos.z + s.right.z * offset * sign;
      pole.position.set(x, 2.7, z);
      this.group.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.2), mat);
      flag.position.set(x, 4.7, z);
      flag.rotation.y = Math.atan2(s.tan.x, s.tan.z);
      this.group.add(flag);
    }
  }

  _buildTunnel(dist) {
    if (this._tunnelBuilt) return;
    this._tunnelBuilt = true;
    const length = 76;
    const mat = new THREE.MeshStandardMaterial({ color: 0xd9dde3, roughness: 0.85, metalness: 0.1 });
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xffe0b0 });
    for (let d = dist; d < dist + length; d += 8) {
      const s = this.track.sampleAt(d);
      const yaw = Math.atan2(s.tan.x, s.tan.z);
      const group = new THREE.Group();
      const wallGeo = new THREE.BoxGeometry(0.8, 7, 8.4);
      for (const sign of [1, -1]) {
        const wall = new THREE.Mesh(wallGeo, mat);
        wall.position.set(sign * (this.track.margin + 0.9), 3.5, 0);
        group.add(wall);
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry((this.track.margin + 1.3) * 2, 0.8, 8.4), mat);
      roof.position.set(0, 7.2, 0);
      group.add(roof);
      for (const sign of [1, -1]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 7), lightMat);
        strip.position.set(sign * 4.6, 6.7, 0);
        group.add(strip);
      }

      // Duvar diplerinde yön hissi veren yansıtıcılar; instancing tabletlerde draw call sayısını düşük tutar.
      const reflectorGeo = new THREE.BoxGeometry(0.12, 0.5, 0.16);
      const reflectorMat = new THREE.MeshBasicMaterial({ color: 0xffc66e, toneMapped: false });
      const reflectors = new THREE.InstancedMesh(reflectorGeo, reflectorMat, 6);
      const reflectorDummy = new THREE.Object3D();
      let reflectorIndex = 0;
      for (const sign of [1, -1]) {
        for (const z of [-2.8, 0, 2.8]) {
          reflectorDummy.position.set(sign * (this.track.margin + 0.43), 1.15, z);
          reflectorDummy.rotation.set(0, 0, 0);
          reflectorDummy.updateMatrix();
          reflectors.setMatrixAt(reflectorIndex++, reflectorDummy.matrix);
        }
      }
      reflectors.instanceMatrix.needsUpdate = true;
      group.add(reflectors);

      const rib = new THREE.Mesh(
        new THREE.BoxGeometry((this.track.margin + 0.9) * 2, 0.16, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x8d969f, roughness: 0.72, metalness: 0.18 })
      );
      rib.position.set(0, 6.72, -3.65);
      group.add(rib);

      group.position.set(s.pos.x, 0, s.pos.z);
      group.rotation.y = yaw;
      this.group.add(group);
    }
  }

  _buildBridgePillar(dist) {
    if (this._bridgePillarBuilt) return;
    this._bridgePillarBuilt = true;
    const s = this.track.sampleAt(dist);
    const offset = this.track.margin + 22;
    const mat = new THREE.MeshStandardMaterial({ color: 0xb0b7c1, roughness: 0.7, metalness: 0.35 });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.4, 26, 10), mat);
    pillar.position.set(s.pos.x + s.right.x * offset, 13, s.pos.z + s.right.z * offset);
    this.group.add(pillar);
  }

  _buildBridge() {
    const group = new THREE.Group();
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xc3cad3, roughness: 0.8, metalness: 0.25 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(760, 2.4, 26), deckMat);
    deck.position.y = 30;
    group.add(deck);
    const towerMat = new THREE.MeshStandardMaterial({ color: 0xa9b1bc, roughness: 0.6, metalness: 0.4 });
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xffc46b });
    for (const x of [-190, 190]) {
      for (const z of [-13, 13]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(4, 74, 4), towerMat);
        leg.position.set(x, 37, z);
        group.add(leg);
      }
      for (let k = 0; k < 3; k++) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 30), towerMat);
        brace.position.set(x, 44 + k * 14, 0);
        group.add(brace);
      }
      for (let k = 0; k < 9; k++) {
        const light = new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 5), lightMat);
        light.position.set(x - 20 + k * 5, 71, 0);
        group.add(light);
      }
    }
    const cableMat = new THREE.LineBasicMaterial({ color: 0xdfe7f2, transparent: true, opacity: 0.7 });
    const points = [];
    for (const x of [-190, 190]) {
      for (const z of [-12, 12]) {
        let prev = null;
        for (let i = 0; i <= 40; i++) {
          const t = i / 40;
          const px = x + (t - 0.5) * 380;
          const py = 30 + Math.sin(t * Math.PI) * 42 + (1 - Math.abs(t - 0.5) * 2) * 12;
          const current = new THREE.Vector3(px, py, z);
          if (prev) points.push(prev, current);
          prev = current;
        }
      }
    }
    const cableGeo = new THREE.BufferGeometry().setFromPoints(points);
    group.add(new THREE.LineSegments(cableGeo, cableMat));
    for (let i = 0; i < 40; i++) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 5), lightMat);
      lamp.position.set(-370 + i * 19, 31.6, 13.4);
      group.add(lamp);
    }
    group.position.set(-120, -7, -760);
    group.rotation.y = 0.22;
    this.group.add(group);
    this.bridge = group;
  }

  async _loadGlbRoadsideProps() {
    const lowPower = this.qualityTier === "low";
    const targetCount = this.qualityTier === "low" ? 6 : this.qualityTier === "medium" ? 9 : 12;
    const models = [];
    for (const url of ENV_MODELS.props || []) {
      try {
        const model = await this.assets.loadProp(url);
        if (!this.group) return;
        if (!model) continue;
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        if (size.x > 0.1 && size.y > 0.1 && size.z > 0.1) {
          // Yatay ayak izi, döndürme açısı ne olursa olsun çevresindeki
          // en geniş daireyle yaklaşıklandığı için pist sınırı güvenli kalır.
          const footprint = Math.hypot(size.x, size.z) * 0.5;
          models.push({ model, size, minY: box.min.y, footprint });
        }
      } catch (error) {
        console.warn("[APEX] Pist kenarı GLB yüklenemedi:", error?.message || error);
      }
    }
    if (!this.group || !models.length) return;

    const rand = seededRandom(742);
    let placed = 0;
    let attempts = 0;
    const maxAttempts = targetCount * 24;
    while (placed < targetCount && attempts < maxAttempts) {
      const entry = models[attempts % models.length];
      const dist = rand() * this.track.length;
      const sample = this.track.sampleAt(dist);
      const side = rand() > 0.5 ? 1 : -1;
      const targetHeight = 4.5 + rand() * 3.5;
      const scale = targetHeight / entry.size.y;
      const radius = entry.footprint * scale;
      // Sabit bir merkez mesafesi büyük modelleri bankete yaklaştırabiliyordu.
      // Modelin gerçek yatay yarıçapına göre dışarı taşı ve iki metre ek pay bırak.
      const lateral = this.track.margin + radius + 6 + rand() * 8;
      const x = sample.pos.x + sample.right.x * lateral * side;
      const z = sample.pos.z + sample.right.z * lateral * side;
      attempts++;
      if (!this._fits(x, z, radius + 1.5)) continue;

      const prop = entry.model.clone(true);
      prop.scale.setScalar(scale);
      prop.position.set(x, -entry.minY * scale, z);
      prop.rotation.y = Math.atan2(sample.tan.x, sample.tan.z) + (rand() - 0.5) * 0.18;
      prop.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = !lowPower;
        obj.receiveShadow = false;
        obj.frustumCulled = true;
      });
      this._getCityCell(dist).add(prop);
      placed++;
    }
    if (placed < targetCount) {
      console.warn(`[APEX] Pist kenarı dekor yerleşimi: ${placed}/${targetCount}; güvenli boşluk korunarak bazı modeller atlandı.`);
    }
  }

  /** Pist kenarında yürüyen seyirciler */
  _buildPedestrians() {
    const count = this.qualityTier === "low" ? 48 : this.qualityTier === "medium" ? 72 : 96;
    const bodyGeo = new THREE.CapsuleGeometry(0.26, 0.72, 4, 8);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
    const headGeo = new THREE.SphereGeometry(0.19, 8, 6);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xe8c9a8, roughness: 0.8 });

    this.walkerBodies = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
    this.walkerHeads = new THREE.InstancedMesh(headGeo, headMat, count);
    const limbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
    const armGeo = new THREE.CapsuleGeometry(0.075, 0.38, 3, 6);
    const legGeo = new THREE.CapsuleGeometry(0.09, 0.42, 3, 6);
    this.walkerArms = new THREE.InstancedMesh(armGeo, limbMat, count * 2);
    this.walkerLegs = new THREE.InstancedMesh(legGeo, limbMat, count * 2);
    // Reuse one transform helper across frames instead of allocating an Object3D per frame.
    this._walkerDummy = new THREE.Object3D();
    const colors = new Float32Array(count * 3);
    const rand = seededRandom(311);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = 0.2 + rand() * 0.8;
      colors[i * 3 + 1] = 0.2 + rand() * 0.8;
      colors[i * 3 + 2] = 0.2 + rand() * 0.8;
      this.walkers.push({
        dist: rand() * this.track.length,
        lateral: (this.track.margin + 3.8 + rand() * 2.8) * (rand() > 0.5 ? 1 : -1),
        speed: (rand() > 0.5 ? 1 : -1) * (0.6 + rand() * 1.4),
        phase: rand() * Math.PI * 2,
        scale: 0.9 + rand() * 0.25,
      });
    }
    const limbColors = new Float32Array(count * 2 * 3);
    for (let i = 0; i < count; i++) {
      for (let side = 0; side < 2; side++) {
        const index = (i * 2 + side) * 3;
        limbColors[index] = colors[i * 3];
        limbColors[index + 1] = colors[i * 3 + 1];
        limbColors[index + 2] = colors[i * 3 + 2];
      }
    }
    this.walkerBodies.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
    this.walkerArms.instanceColor = new THREE.InstancedBufferAttribute(limbColors.slice(), 3);
    this.walkerLegs.instanceColor = new THREE.InstancedBufferAttribute(limbColors.slice(), 3);
    this.walkerBodies.castShadow = this.qualityTier === "high";
    this.walkerArms.castShadow = this.qualityTier === "high";
    this.walkerLegs.castShadow = this.qualityTier === "high";
    this.group.add(this.walkerBodies, this.walkerHeads, this.walkerArms, this.walkerLegs);
    this._updateWalkers(0);
  }

  _updateWalkers(dt) {
    if (!this.walkerBodies || !this._walkerDummy) return;
    const dummy = this._walkerDummy;
    for (let i = 0; i < this.walkers.length; i++) {
      const w = this.walkers[i];
      w.dist += w.speed * dt * 1.6;
      w.phase += dt * Math.abs(w.speed) * 5;
      const s = this.track.sampleAt(w.dist);
      const bob = Math.abs(Math.sin(w.phase)) * 0.09;
      const x = s.pos.x + s.right.x * w.lateral;
      const z = s.pos.z + s.right.z * w.lateral;
      const yaw = Math.atan2(s.tan.x, s.tan.z) + (w.speed > 0 ? 0 : Math.PI);
      dummy.position.set(x, 0.62 + bob, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(w.scale);
      dummy.updateMatrix();
      this.walkerBodies.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 1.28 + bob, z);
      dummy.scale.setScalar(w.scale);
      dummy.updateMatrix();
      this.walkerHeads.setMatrixAt(i, dummy.matrix);

      for (let side = 0; side < 2; side++) {
        const sign = side === 0 ? -1 : 1;
        const swing = Math.sin(w.phase + side * Math.PI) * 0.34;
        const index = i * 2 + side;
        dummy.position.set(x + s.right.x * sign * 0.2 * w.scale, 0.82 + bob, z + s.right.z * sign * 0.2 * w.scale);
        dummy.rotation.set(swing, yaw, sign * -0.08);
        dummy.scale.setScalar(w.scale);
        dummy.updateMatrix();
        this.walkerArms.setMatrixAt(index, dummy.matrix);

        dummy.position.set(x + s.right.x * sign * 0.105 * w.scale, 0.28 + bob, z + s.right.z * sign * 0.105 * w.scale);
        dummy.rotation.set(-swing * 0.8, yaw, 0);
        dummy.scale.setScalar(w.scale);
        dummy.updateMatrix();
        this.walkerLegs.setMatrixAt(index, dummy.matrix);
      }
    }
    this.walkerBodies.instanceMatrix.needsUpdate = true;
    this.walkerHeads.instanceMatrix.needsUpdate = true;
    this.walkerArms.instanceMatrix.needsUpdate = true;
    this.walkerLegs.instanceMatrix.needsUpdate = true;
  }

  _buildTrees() {
    // Önce gerçek, dokulu GLB ağaçları yükle; ağ erişimi yoksa instanced yedekleri kullan.
    this._loadGlbTrees();
  }

  async _loadGlbTrees() {
    const lowPower = this.qualityTier === "low";
    const targetCount = this.qualityTier === "low" ? 34 : this.qualityTier === "medium" ? 54 : 76;
    const models = [];
    for (const url of ENV_MODELS.trees || []) {
      try {
        const model = await this.assets.loadProp(url);
        if (!this.group) return;
        if (!model) continue;
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        if (size.x > 0.1 && size.y > 0.1 && size.z > 0.1) {
          models.push({ model, size, minY: box.min.y });
        }
      } catch (error) {
        console.warn("[APEX] Ağaç GLB yüklenemedi:", error?.message || error);
      }
    }
    if (!this.group) return;
    if (!models.length) {
      this._buildFallbackTrees();
      return;
    }

    const rand = seededRandom(931);
    let placed = 0;
    let attempts = 0;
    while (placed < targetCount && attempts < targetCount * 18) {
      attempts++;
      const entry = models[placed % models.length];
      const spot = this._spot(this.track.margin + 10, 112);
      const targetHeight = 8.5 + rand() * 7.5;
      const scale = targetHeight / entry.size.y;
      const radius = Math.max(entry.size.x, entry.size.z) * scale * 0.42;
      if (!this._fits(spot.x, spot.z, radius)) continue;

      const tree = entry.model.clone(true);
      tree.scale.setScalar(scale);
      tree.position.set(spot.x, -entry.minY * scale, spot.z);
      tree.rotation.y = rand() * Math.PI * 2;
      tree.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = !lowPower;
        obj.receiveShadow = false;
        obj.frustumCulled = true;
      });
      this._getCityCell(spot.dist).add(tree);
      placed++;
    }
    if (placed < targetCount) {
      console.warn(`[APEX] GLB ağaç yerleşimi: ${placed}/${targetCount}`);
    }
  }

  _buildFallbackTrees() {
    const count = this.qualityTier === "low" ? 90 : this.qualityTier === "medium" ? 140 : 190;
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 3.6, 5);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1 });
    const leafGeo = new THREE.ConeGeometry(2.3, 6.6, 7);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.95 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, count);
    leaves.castShadow = this.qualityTier === "high";
    const dummy = new THREE.Object3D();
    const rand = seededRandom(31);
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 40) {
      guard++;
      const spot = this._spot(this.track.margin + 4, 90);
      if (!this._fits(spot.x, spot.z, 2.6)) continue;
      const scale = 0.8 + rand() * 0.9;
      dummy.position.set(spot.x, 1.8 * scale, spot.z);
      dummy.rotation.set(0, rand() * 6, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);
      dummy.position.set(spot.x, 5.8 * scale, spot.z);
      dummy.updateMatrix();
      leaves.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    trunks.count = placed;
    leaves.count = placed;
    trunks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    this.group.add(trunks, leaves);
  }

  _buildRain() {
    const count = this.qualityTier === "low" ? 700 : this.qualityTier === "medium" ? 1300 : 2200;
    // Each drop is a short slanted line segment rather than a round point.
    const positions = new Float32Array(count * 2 * 3);
    const rand = seededRandom(55);
    for (let i = 0; i < count; i++) {
      const x = (rand() - 0.5) * 80;
      const y = rand() * 40;
      const z = (rand() - 0.5) * 80;
      const offset = i * 6;
      positions[offset] = x;
      positions[offset + 1] = y;
      positions[offset + 2] = z;
      positions[offset + 3] = x - 0.12;
      positions[offset + 4] = y - 0.82;
      positions[offset + 5] = z - 0.04;
    }
    const geo = new THREE.BufferGeometry();
    const positionAttribute = new THREE.BufferAttribute(positions, 3);
    positionAttribute.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("position", positionAttribute);
    const mat = new THREE.LineBasicMaterial({
      color: 0xc8ddf2,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.rain = new THREE.LineSegments(geo, mat);
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.group.add(this.rain);
    this._rainPositions = positions;
  }

  applyPreset(name) {
    const preset = TIME_PRESETS[name] || TIME_PRESETS.day;
    this.timeOfDay = name;
    this.skyMat.uniforms.uTop.value.setHex(preset.skyTop);
    this.skyMat.uniforms.uBottom.value.setHex(preset.skyBottom);
    this.skyMat.uniforms.uGlow.value.setHex(preset.glow);
    this.skyMat.uniforms.uSunPower.value = preset.sunDisc ?? 1;
    this.seaMat.uniforms.uFogColor.value.setHex(preset.fog);
    this.seaMat.uniforms.uFogDensity.value = preset.fogDensity;
    this.starMat.opacity = preset.stars;
    this.stars.visible = preset.stars > 0.02;
    this.sunSprite.visible = (preset.sunDisc ?? 0) > 0.05;
    this.sunSpriteMat.opacity = preset.sunDisc ?? 0;
    this.moon.visible = name === "night";
    this.moonMat.opacity = 0.95;
    this.clouds.visible = (preset.clouds ?? 0) > 0.02;
    this.cloudSprites.forEach(({ sprite }) => {
      sprite.material.opacity = 0.25 + (preset.clouds ?? 0) * 0.6;
      sprite.material.color.setHex(name === "sunset" ? 0xffd7b0 : name === "night" ? 0x9fb2cc : 0xffffff);
    });
    this.hemi.color.setHex(preset.ambient);
    this.hemi.intensity = preset.ambientIntensity;
    this.ambient.intensity = preset.ambientIntensity * 0.35;
    this.sun.color.setHex(preset.sun);
    this.sun.intensity = preset.sunIntensity;
    this.scene.fog = new THREE.FogExp2(preset.fog, preset.fogDensity);
    this.scene.background = null;
    const lit = name === "night" ? 0.9 : name === "sunset" ? 0.35 : 0.05;
    this.cityMats.forEach((m) => {
      m.emissiveIntensity = lit;
    });
    this.houseMats.forEach((m) => {
      m.emissiveIntensity = lit * 0.7;
    });
    const road = this.track?.roadMaterial;
    if (road && !this.rainOn) {
      road.color.setHex(name === "day" ? 0x343a42 : name === "sunset" ? 0x38383d : 0x292e36);
    }
  }

  setRain(on) {
    this.rainOn = on;
    if (this.rain) this.rain.visible = on;
    const road = this.track?.roadMaterial;
    if (road) {
      road.roughness = on ? 0.48 : 0.99;
      road.metalness = on ? 0.04 : 0;
      if (road.bumpMap) road.bumpScale = on ? 0.032 : 0.05;
      const dryRoadColor = this.timeOfDay === "day"
        ? 0x343a42
        : this.timeOfDay === "sunset" ? 0x38383d : 0x292e36;
      road.color.setHex(on ? 0x343a42 : dryRoadColor);
      road.needsUpdate = true;
    }
  }

  update(dt, camera, playerPos) {
    this._time += dt;
    this.seaMat.uniforms.uTime.value = this._time;
    this._updateCityCells(camera, dt);

    if (this.sun && playerPos) {
      this.sun.position.set(playerPos.x + 110, 150, playerPos.z + 75);
      this.sun.target.position.set(playerPos.x, 0, playerPos.z);
      this.sun.target.updateMatrixWorld();
      this.sunSprite.position.set(playerPos.x + 1300, 1150, playerPos.z + 900);
    }
    if (this.clouds && this.clouds.visible) {
      for (const { sprite, speed } of this.cloudSprites) {
        sprite.position.x += speed * dt * 3;
        if (sprite.position.x > 1600) sprite.position.x = -1600;
      }
    }

    this._updateWalkers(dt);

    if (this.rainOn && this.rain) {
      const pos = this._rainPositions;
      const cx = camera.position.x;
      const cz = camera.position.z;
      for (let i = 0; i < pos.length / 6; i++) {
        const offset = i * 6;
        pos[offset + 1] -= dt * 34;
        if (pos[offset + 1] < 0) {
          pos[offset] = (Math.random() - 0.5) * 80;
          pos[offset + 1] = 34 + Math.random() * 8;
          pos[offset + 2] = (Math.random() - 0.5) * 80;
        }
        pos[offset + 3] = pos[offset] - 0.12;
        pos[offset + 4] = pos[offset + 1] - 0.82;
        pos[offset + 5] = pos[offset + 2] - 0.04;
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
      this.rain.position.set(cx, 0, cz);
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    this.group.traverse((obj) => {
      if (obj.geometry && !geometries.has(obj.geometry)) {
        geometries.add(obj.geometry);
        obj.geometry.dispose();
      }
      const mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
      mats.forEach((m) => {
        if (!m || materials.has(m)) return;
        materials.add(m);
        Object.keys(m).forEach((k) => {
          const value = m[k];
          if (value?.isTexture && !textures.has(value)) {
            textures.add(value);
            value.dispose();
          }
        });
        m.dispose();
      });
    });
    this.scene.remove(this.group);
    this.group = null;
    this._walkerDummy = null;
    this.walkers = [];
    if (this.scene.fog) this.scene.fog = null;
  }
}