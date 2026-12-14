import * as THREE from "three";
import { TIME_PRESETS, ENV_MODELS } from "./config";
import { clamp, seededRandom, windowTexture, glowTexture, smoothstep } from "./utils";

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
    this.timeOfDay = settings.timeOfDay || "night";
    this.rainOn = !!settings.rain;
    this._centerPts = track.samples.filter((_, i) => i % 8 === 0).map((s) => s.p);
    this._time = 0;

    this._buildLights();
    this._buildSky();
    this._buildSea();
    this._buildGround();
    this._buildHills();
    this._buildCity();
    this._buildLamps();
    this._buildRoadsideProps();
    this._buildTrees();
    this._buildRain();
    this.applyPreset(this.timeOfDay);
    this.setRain(this.rainOn);
  }

  _buildLights() {
    this.hemi = new THREE.HemisphereLight(0x334466, 0x0a0c12, 0.6);
    this.group.add(this.hemi);
    this.ambient = new THREE.AmbientLight(0x223355, 0.35);
    this.group.add(this.ambient);

    this.sun = new THREE.DirectionalLight(0x9fb4dd, 0.9);
    this.sun.position.set(80, 120, 60);
    this.sun.castShadow = true;
    const lowPower = (typeof window !== "undefined" && window.innerWidth < 900) || this.settings.quality === "low";
    this.sun.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 260;
    this.sun.shadow.camera.left = -48;
    this.sun.shadow.camera.right = 48;
    this.sun.shadow.camera.top = 48;
    this.sun.shadow.camera.bottom = -48;
    this.sun.shadow.bias = -0.0009;
    this.sun.shadow.normalBias = 0.03;
    this.group.add(this.sun);
    this.sun.target = new THREE.Object3D();
    this.group.add(this.sun.target);
  }

  _buildSky() {
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x040610) },
        uBottom: { value: new THREE.Color(0x16223a) },
        uGlow: { value: new THREE.Color(0x2a3a5e) },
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
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 col = mix(uBottom, uTop, smoothstep(-0.08, 0.65, h));
          col += uGlow * pow(max(0.0, 1.0 - abs(h)), 5.0) * 0.55;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 20), this.skyMat);
    this.group.add(this.sky);

    const starGeo = new THREE.BufferGeometry();
    const starCount = 1400;
    const positions = new Float32Array(starCount * 3);
    const rand = seededRandom(9);
    for (let i = 0; i < starCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(rand() * 0.9);
      const r = 2100;
      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      positions[i * 3 + 1] = Math.cos(phi) * r * 0.85 + 60;
      positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xdce7ff,
      size: 2.4,
      sizeAttenuation: false,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      fog: false,
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.group.add(this.stars);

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
  }

  _buildSea() {
    const geo = new THREE.PlaneGeometry(6000, 6000, 1, 1);
    geo.rotateX(-Math.PI / 2);
    this.seaMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color(0x040a14) },
        uShallow: { value: new THREE.Color(0x0d2038) },
        uGlow: { value: new THREE.Color(0xffd7a0) },
        uFogColor: { value: new THREE.Color(0x0a1120) },
        uFogDensity: { value: 0.0016 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying float vDist;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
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
        void main() {
          vec2 p = vUv * 140.0;
          float w = sin(p.x * 0.7 + uTime * 0.9) * 0.5 + sin(p.y * 0.55 - uTime * 0.7) * 0.5;
          float w2 = sin((p.x + p.y) * 1.3 + uTime * 1.6) * 0.5 + 0.5;
          float sparkle = pow(w2, 22.0);
          vec3 col = mix(uDeep, uShallow, 0.5 + 0.35 * w);
          col += uGlow * sparkle * 0.22;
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
    const geo = new THREE.PlaneGeometry(size.x + 320, size.z + 320, 1, 1);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: 0x11161d, roughness: 0.98, metalness: 0.02 });
    this.ground = new THREE.Mesh(geo, mat);
    this.ground.position.set(center.x, -0.12, center.z);
    this.ground.receiveShadow = true;
    this.group.add(this.ground);

    // Şehir zemini (daha açık asfalt/beton)
    const cityGeo = new THREE.PlaneGeometry(size.x + 120, size.z + 120, 1, 1);
    cityGeo.rotateX(-Math.PI / 2);
    const cityMat = new THREE.MeshStandardMaterial({ color: 0x1a2029, roughness: 0.92, metalness: 0.05 });
    this.cityGround = new THREE.Mesh(cityGeo, cityMat);
    this.cityGround.position.set(center.x, -0.08, center.z);
    this.group.add(this.cityGround);
    this._bbox = { center, size };
  }

  _buildHills() {
    const rand = seededRandom(21);
    const mat = new THREE.MeshStandardMaterial({ color: 0x0d1a1c, roughness: 1, metalness: 0 });
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + rand() * 0.2;
      const radius = 900 + rand() * 400;
      const height = 90 + rand() * 130;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(260 + rand() * 220, height, 7, 1), mat);
      cone.position.set(
        this._bbox.center.x + Math.cos(angle) * radius,
        height / 2 - 12,
        this._bbox.center.z + Math.sin(angle) * radius
      );
      cone.rotation.y = rand() * 6;
      this.group.add(cone);
    }
  }

  _clearance(x, z) {
    let min = Infinity;
    for (const p of this._centerPts) {
      const dx = x - p.x;
      const dz = z - p.z;
      const d = dx * dx + dz * dz;
      if (d < min) min = d;
    }
    return Math.sqrt(min);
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
    };
  }

  _buildCity() {
    const types = 6;
    const perType = 14;
    const rand = seededRandom(77);
    for (let t = 0; t < types; t++) {
      const tex = windowTexture(t * 13 + 3, 0.08);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0xffffff,
        emissiveIntensity: 0.85,
        color: 0x2a3340,
        roughness: 0.75,
        metalness: 0.15,
      });
      const w = 14 + t * 3;
      const d = 14 + ((t * 7) % 12);
      const h = 26 + t * 11;
      const geo = new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.InstancedMesh(geo, mat, perType);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      const dummy = new THREE.Object3D();
      let placed = 0;
      let guard = 0;
      while (placed < perType && guard < perType * 40) {
        guard++;
        const spot = this._spot(34, 120);
        if (this._clearance(spot.x, spot.z) < 26) continue;
        const scale = 0.7 + rand() * 0.9;
        dummy.position.set(spot.x, (h * scale) / 2 - 0.1, spot.z);
        dummy.rotation.set(0, spot.yaw + rand() * 0.7, 0);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(placed, dummy.matrix);
        placed++;
      }
      mesh.count = placed;
      mesh.instanceMatrix.needsUpdate = true;
      this.group.add(mesh);
    }

    // Cami ve kule siluetleri
    this._buildMosque(-380, 470, 1);
    this._buildTower(690, 430, 74);
    this._buildTower(-660, -330, 58);

    // GLB binalar (repodan)
    this._loadGlbBuildings();
  }

  _buildMosque(x, z, scale = 1) {
    const group = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: 0x2c3444, roughness: 0.8, metalness: 0.1 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(34, 18, 34), stone);
    base.position.y = 9;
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
    const mat = new THREE.MeshStandardMaterial({ color: 0x232b38, roughness: 0.6, metalness: 0.4 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(7, 12, height, 8), mat);
    body.position.y = height / 2;
    group.add(body);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(7, 26, 8), mat);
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
    const rand = seededRandom(123);
    for (let i = 0; i < ENV_MODELS.buildings.length; i++) {
      const model = await this.assets.loadProp(ENV_MODELS.buildings[i]);
      if (!model || !this.group) continue;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const targetHeight = 16 + rand() * 26;
      const scale = targetHeight / (size.y || 1);
      for (let k = 0; k < 2; k++) {
        const spot = this._spot(36, 95);
        if (this._clearance(spot.x, spot.z) < 24) continue;
        const clone = model.clone();
        clone.scale.setScalar(scale);
        clone.position.set(spot.x, 0, spot.z);
        clone.rotation.y = rand() * Math.PI * 2;
        this.group.add(clone);
      }
    }
  }

  _buildLamps() {
    const spacing = 42;
    const count = Math.floor(this.track.length / spacing) * 2;
    const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 8.4, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b313c, metalness: 0.7, roughness: 0.4 });
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, count);

    const headGeo = new THREE.SphereGeometry(0.34, 8, 6);
    const headMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
    const heads = new THREE.InstancedMesh(headGeo, headMat, count);

    const poolGeo = new THREE.CircleGeometry(7, 16);
    poolGeo.rotateX(-Math.PI / 2);
    const poolMat = new THREE.MeshBasicMaterial({
      map: glowTexture(),
      color: 0xffc98a,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pools = new THREE.InstancedMesh(poolGeo, poolMat, count);

    const dummy = new THREE.Object3D();
    let i = 0;
    const offset = this.track.halfWidth + this.track.shoulder + 1.4;
    for (let d = 0; d < this.track.length; d += spacing) {
      for (const sign of [1, -1]) {
        if (i >= count) break;
        const s = this.track.sampleAt(d + (sign > 0 ? 0 : spacing / 2));
        const x = s.pos.x + s.right.x * offset * sign;
        const z = s.pos.z + s.right.z * offset * sign;
        dummy.position.set(x, 4.2, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poles.setMatrixAt(i, dummy.matrix);
        dummy.position.set(x, 8.3, z);
        dummy.updateMatrix();
        heads.setMatrixAt(i, dummy.matrix);
        dummy.position.set(x, 0.06, z);
        dummy.updateMatrix();
        pools.setMatrixAt(i, dummy.matrix);
        i++;
      }
    }
    poles.count = i;
    heads.count = i;
    pools.count = i;
    poles.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    pools.instanceMatrix.needsUpdate = true;
    this.group.add(poles, heads, pools);
  }

  _buildRoadsideProps() {
    const interval = 100;
    const count = Math.floor(this.track.length / interval);
    for (let i = 0; i < count; i++) {
      const dist = i * interval + 30;
      const kind = i % 6;
      if (kind === 0) this._buildGrandstand(dist, i % 2 === 0 ? 1 : -1);
      else if (kind === 1) this._buildBillboard(dist, i % 2 === 0 ? -1 : 1);
      else if (kind === 2) this._buildTent(dist);
      else if (kind === 3) this._buildBridgePillar(dist);
      else if (kind === 4) this._buildTunnel(dist);
      else this._buildFlags(dist);
    }
    this._buildBridge();
  }

  _buildGrandstand(dist, side) {
    const s = this.track.sampleAt(dist);
    const yaw = Math.atan2(s.tan.x, s.tan.z);
    const group = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.9, metalness: 0.1 });
    for (let step = 0; step < 4; step++) {
      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(30, 1.1, 2.4), baseMat);
      stepMesh.position.set(0, 0.55 + step * 1.0, step * 2.4);
      group.add(stepMesh);
    }
    const crowdGeo = new THREE.BoxGeometry(0.42, 0.62, 0.42);
    const crowdMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const crowd = new THREE.InstancedMesh(crowdGeo, crowdMat, 130);
    const colors = new Float32Array(130 * 3);
    const rand = seededRandom(dist + 5);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 130; i++) {
      const step = Math.floor(rand() * 4);
      dummy.position.set(-14 + rand() * 28, 1.35 + step * 1.0, step * 2.4 + rand() * 0.6);
      dummy.scale.setScalar(0.8 + rand() * 0.5);
      dummy.rotation.y = rand() * 6;
      dummy.updateMatrix();
      crowd.setMatrixAt(i, dummy.matrix);
      const tone = 0.35 + rand() * 0.65;
      colors[i * 3] = tone * (0.5 + rand() * 0.5);
      colors[i * 3 + 1] = tone * (0.4 + rand() * 0.5);
      colors[i * 3 + 2] = tone * (0.5 + rand() * 0.5);
    }
    crowd.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
    group.add(crowd);
    const offset = this.track.halfWidth + this.track.shoulder + 9;
    group.position.set(s.pos.x + s.right.x * offset * side, 0, s.pos.z + s.right.z * offset * side);
    group.rotation.y = yaw + (side > 0 ? 0 : Math.PI);
    this.group.add(group);
  }

  _buildBillboard(dist, side) {
    const s = this.track.sampleAt(dist);
    const yaw = Math.atan2(s.tan.x, s.tan.z);
    const group = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0x2a303a, metalness: 0.7, roughness: 0.4 });
    for (const dx of [-3.4, 3.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7, 0.3), postMat);
      post.position.set(dx, 3.5, 0);
      group.add(post);
    }
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    const texts = ["APEX ANADOLU", "BOĞAZ GECESİ", "TUR 3 / 3", "NITRO", "İSTANBUL"];
    ctx.fillStyle = "#0b0e14";
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = "#c8102e";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 242);
    ctx.fillStyle = "#f5d98b";
    ctx.font = "800 62px 'Barlow Condensed', Arial Narrow, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(texts[Math.floor(dist / 100) % texts.length], 256, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 4.5),
      new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    );
    panel.position.set(0, 6.4, 0);
    group.add(panel);
    const offset = this.track.halfWidth + this.track.shoulder + 7;
    group.position.set(s.pos.x + s.right.x * offset * side, 0, s.pos.z + s.right.z * offset * side);
    group.rotation.y = yaw + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
    this.group.add(group);
  }

  _buildTent(dist) {
    const s = this.track.sampleAt(dist);
    const side = Math.floor(dist / 100) % 2 === 0 ? 1 : -1;
    const offset = this.track.halfWidth + this.track.shoulder + 8;
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xd8dde5, roughness: 0.85 });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.5, 2.6, 4), mat);
    roof.position.y = 3.4;
    roof.rotation.y = Math.PI / 4;
    group.add(roof);
    for (const [dx, dz] of [
      [-3, -3],
      [3, -3],
      [-3, 3],
      [3, 3],
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 6), mat);
      post.position.set(dx, 1.2, dz);
      group.add(post);
    }
    group.position.set(
      s.pos.x + s.right.x * offset * side,
      0,
      s.pos.z + s.right.z * offset * side
    );
    group.rotation.y = Math.atan2(s.tan.x, s.tan.z);
    this.group.add(group);
  }

  _buildFlags(dist) {
    const s = this.track.sampleAt(dist);
    const offset = this.track.halfWidth + this.track.shoulder + 5.5;
    const mat = new THREE.MeshStandardMaterial({ color: 0xc8102e, side: THREE.DoubleSide, roughness: 0.8 });
    for (const sign of [1, -1]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.07, 5, 6),
        new THREE.MeshStandardMaterial({ color: 0x9aa3b0, metalness: 0.6, roughness: 0.4 })
      );
      const x = s.pos.x + s.right.x * offset * sign;
      const z = s.pos.z + s.right.z * offset * sign;
      pole.position.set(x, 2.5, z);
      this.group.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), mat);
      flag.position.set(x, 4.4, z);
      flag.rotation.y = Math.atan2(s.tan.x, s.tan.z);
      this.group.add(flag);
    }
  }

  _buildTunnel(dist) {
    if (this._tunnelBuilt) return;
    this._tunnelBuilt = true;
    const start = dist;
    const length = 70;
    const mat = new THREE.MeshStandardMaterial({ color: 0x161b23, roughness: 0.85, metalness: 0.15 });
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xffe0b0 });
    for (let d = start; d < start + length; d += 8) {
      const s = this.track.sampleAt(d);
      const yaw = Math.atan2(s.tan.x, s.tan.z);
      const group = new THREE.Group();
      const wallGeo = new THREE.BoxGeometry(0.7, 7, 8.4);
      for (const sign of [1, -1]) {
        const wall = new THREE.Mesh(wallGeo, mat);
        wall.position.set(sign * (this.track.halfWidth + 2.6), 3.5, 0);
        group.add(wall);
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry((this.track.halfWidth + 3) * 2, 0.7, 8.4), mat);
      roof.position.set(0, 7.1, 0);
      group.add(roof);
      for (const sign of [1, -1]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 7), lightMat);
        strip.position.set(sign * 4.4, 6.6, 0);
        group.add(strip);
      }
      group.position.set(s.pos.x, 0, s.pos.z);
      group.rotation.y = yaw;
      this.group.add(group);
    }
  }

  _buildBridgePillar(dist) {
    if (this._bridgePillarBuilt) return;
    this._bridgePillarBuilt = true;
    const s = this.track.sampleAt(dist);
    const side = 1;
    const offset = this.track.halfWidth + this.track.shoulder + 16;
    const mat = new THREE.MeshStandardMaterial({ color: 0x252c38, roughness: 0.7, metalness: 0.4 });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.4, 26, 10), mat);
    pillar.position.set(
      s.pos.x + s.right.x * offset * side,
      13,
      s.pos.z + s.right.z * offset * side
    );
    this.group.add(pillar);
  }

  _buildBridge() {
    const group = new THREE.Group();
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x1d2430, roughness: 0.8, metalness: 0.3 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(760, 2.4, 26), deckMat);
    deck.position.y = 30;
    group.add(deck);
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x2a3342, roughness: 0.6, metalness: 0.5 });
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
    // Kablolar
    const cableMat = new THREE.LineBasicMaterial({ color: 0x9fb0c8, transparent: true, opacity: 0.6 });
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

    // Köprü üstü ışık şeritleri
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

  _buildTrees() {
    const count = 160;
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 3.4, 5);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x2a2118, roughness: 1 });
    const leafGeo = new THREE.ConeGeometry(2.1, 6.2, 7);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x12261c, roughness: 0.95 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, count);
    const dummy = new THREE.Object3D();
    const rand = seededRandom(31);
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 30) {
      guard++;
      const spot = this._spot(16, 70);
      if (this._clearance(spot.x, spot.z) < 14) continue;
      const scale = 0.7 + rand() * 0.8;
      dummy.position.set(spot.x, 1.7 * scale, spot.z);
      dummy.rotation.set(0, rand() * 6, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);
      dummy.position.set(spot.x, 5.4 * scale, spot.z);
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
    const count = 2200;
    const positions = new Float32Array(count * 3);
    const rand = seededRandom(55);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 80;
      positions[i * 3 + 1] = rand() * 40;
      positions[i * 3 + 2] = (rand() - 0.5) * 80;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xa9c3e0,
      size: 0.24,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.rain = new THREE.Points(geo, mat);
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.group.add(this.rain);
    this._rainPositions = positions;
  }

  applyPreset(name) {
    const preset = TIME_PRESETS[name] || TIME_PRESETS.night;
    this.timeOfDay = name;
    this.skyMat.uniforms.uTop.value.setHex(preset.skyTop);
    this.skyMat.uniforms.uBottom.value.setHex(preset.skyBottom);
    this.skyMat.uniforms.uGlow.value.setHex(preset.glow);
    this.seaMat.uniforms.uFogColor.value.setHex(preset.fog);
    this.seaMat.uniforms.uFogDensity.value = preset.fogDensity;
    this.starMat.opacity = preset.stars;
    this.stars.visible = preset.stars > 0.02;
    this.moon.visible = name !== "day";
    this.moonMat.opacity = name === "sunset" ? 0.5 : 0.95;
    this.hemi.color.setHex(preset.ambient);
    this.hemi.intensity = preset.ambientIntensity;
    this.ambient.intensity = preset.ambientIntensity * 0.45;
    this.sun.color.setHex(preset.sun);
    this.sun.intensity = preset.sunIntensity;
    this.scene.fog = new THREE.FogExp2(preset.fog, preset.fogDensity);
    this.scene.background = null;
    const road = this.track?.roadMaterial;
    if (road && !this.rainOn) {
      road.color.setHex(name === "day" ? 0xb6bcc6 : 0x9aa0aa);
    }
  }

  setRain(on) {
    this.rainOn = on;
    if (this.rain) this.rain.visible = on;
    const road = this.track?.roadMaterial;
    if (road) {
      road.roughness = on ? 0.24 : 0.86;
      road.metalness = on ? 0.45 : 0.08;
      road.color.setHex(on ? 0x6f757e : this.timeOfDay === "day" ? 0xb6bcc6 : 0x9aa0aa);
      road.needsUpdate = true;
    }
  }

  update(dt, camera, playerPos) {
    this._time += dt;
    this.seaMat.uniforms.uTime.value = this._time;

    if (this.sun && playerPos) {
      this.sun.position.set(playerPos.x + 70, 110, playerPos.z + 55);
      this.sun.target.position.set(playerPos.x, 0, playerPos.z);
      this.sun.target.updateMatrixWorld();
    }

    if (this.rainOn && this.rain) {
      const pos = this._rainPositions;
      const cx = camera.position.x;
      const cz = camera.position.z;
      for (let i = 0; i < pos.length / 3; i++) {
        pos[i * 3 + 1] -= dt * 34;
        if (pos[i * 3 + 1] < 0) {
          pos[i * 3 + 1] = 34 + Math.random() * 8;
          pos[i * 3] = (Math.random() - 0.5) * 80;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 80;
        }
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
      this.rain.position.set(cx, 0, cz);
    }
  }

  dispose() {
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      const mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
      mats.forEach((m) => {
        Object.keys(m).forEach((k) => {
          if (m[k] && m[k].isTexture) m[k].dispose();
        });
        m.dispose();
      });
    });
    this.scene.remove(this.group);
    this.group = null;
    if (this.scene.fog) this.scene.fog = null;
  }
}