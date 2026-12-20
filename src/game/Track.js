import * as THREE from "three";
import { TRACK } from "./config";
import { clamp, asphaltTexture, concreteTexture, grassTexture, kerbTexture, dashTexture, checkerTexture, bannerTexture } from "./utils";

/**
 * Pist: asfalt, kırmızı-beyaz kerb, beyaz kenar çizgileri, orta şerit,
 * start grid, beton bariyer + reklam panoları.
 */
export default class Track {
  constructor(scene) {
    this.scene = scene;
    this.width = TRACK.width;
    this.halfWidth = TRACK.width / 2;
    this.shoulder = TRACK.shoulder;
    this.laps = TRACK.laps;
    this.group = new THREE.Group();
    this.group.name = "track";
    scene.add(this.group);
    this._scratch = { pos: new THREE.Vector3(), tan: new THREE.Vector3(), right: new THREE.Vector3() };

    this._buildCurve();
    this._buildSamples();
    this._buildRoad();
    this._buildRacingGroove();
    this._buildMarkings();
    this._buildBarriers();
    this._buildSafetyFence();
    this._buildSponsors();
    this._buildGate();
    this._buildMinimap();

    // Çevre yerleşimi için güvenli sınır
    this.margin = this.halfWidth + this.shoulder + 1.6;
  }

  _buildCurve() {
    const pts = TRACK.controlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const curve = new THREE.CatmullRomCurve3(pts, true, "centripetal", 0.5);
    curve.arcLengthDivisions = 1200;
    const raw = curve.getLength();
    const k = TRACK.targetLength / raw;
    this.curve = new THREE.CatmullRomCurve3(
      pts.map((p) => p.clone().multiplyScalar(k)),
      true,
      "centripetal",
      0.5
    );
    this.curve.arcLengthDivisions = 2000;
    this.length = this.curve.getLength();
    this.scaleFactor = k;
  }

  _buildSamples() {
    this.count = Math.max(600, Math.round(this.length / 2.5));
    this.step = this.length / this.count;
    this.samples = [];
    for (let i = 0; i < this.count; i++) {
      const u = i / this.count;
      const p = this.curve.getPointAt(u);
      const t = this.curve.getTangentAt(u).normalize();
      const r = new THREE.Vector3(-t.z, 0, t.x).normalize();
      this.samples.push({ p, t, r, dist: i * this.step, u, curvature: 0 });
    }
    for (let i = 0; i < this.count; i++) {
      const a = this.samples[(i - 4 + this.count) % this.count].t;
      const b = this.samples[(i + 4) % this.count].t;
      const angle = Math.acos(clamp(a.dot(b), -1, 1));
      this.samples[i].curvature = angle / (8 * this.step);
    }
    const s0 = this.samples[0];
    this.startYaw = Math.atan2(s0.t.x, s0.t.z);
    this.startPosition = s0.p.clone();
  }

  _ribbon(offset, width, y, material, { uScale = 1, vScale = 1 / 8 } = {}) {
    const n = this.count;
    const positions = new Float32Array((n + 1) * 2 * 3);
    const uvs = new Float32Array((n + 1) * 2 * 2);
    const indices = [];
    for (let i = 0; i <= n; i++) {
      const s = this.samples[i % n];
      const ox = s.r.x * offset;
      const oz = s.r.z * offset;
      const hw = width / 2;
      const lx = s.p.x + ox + s.r.x * hw;
      const lz = s.p.z + oz + s.r.z * hw;
      const rx = s.p.x + ox - s.r.x * hw;
      const rz = s.p.z + oz - s.r.z * hw;
      const vi = i * 2;
      positions[vi * 3] = lx;
      positions[vi * 3 + 1] = y;
      positions[vi * 3 + 2] = lz;
      positions[vi * 3 + 3] = rx;
      positions[vi * 3 + 4] = y;
      positions[vi * 3 + 5] = rz;
      const v = i === n ? n * this.step * vScale : i * this.step * vScale;
      uvs[vi * 2] = 0;
      uvs[vi * 2 + 1] = v;
      uvs[vi * 2 + 2] = uScale;
      uvs[vi * 2 + 3] = v;
      if (i < n) {
        const a = i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.receiveShadow = true;
    return mesh;
  }

  _buildRoad() {
    // Asfalt — gündüz için daha açık ton
    const asphalt = new THREE.MeshStandardMaterial({
      map: asphaltTexture(),
      color: 0x30343a,
      roughness: 0.99,
      metalness: 0,
    
    });
    asphalt.map.repeat.set(1, 1);
    // Fine aggregate relief breaks highlights across the asphalt surface.
    asphalt.bumpMap = asphalt.map.clone();
    asphalt.bumpMap.colorSpace = THREE.NoColorSpace;
    asphalt.bumpMap.repeat.copy(asphalt.map.repeat);
    asphalt.bumpMap.needsUpdate = true;
    asphalt.bumpScale = 0.05;
    this.roadMaterial = asphalt;
    this.road = this._ribbon(0, this.width, 0, asphalt);
    this.road.name = "asphalt";
    this.group.add(this.road);

    // Banket (açık beton)
    const concrete = concreteTexture();
    concrete.repeat.set(1, 0.28);
    const shoulderMat = new THREE.MeshStandardMaterial({
      map: concrete,
      color: 0xc2c5c8,
      roughness: 0.96,
      metalness: 0,
    });
    this.group.add(this._ribbon(this.halfWidth + this.shoulder / 2, this.shoulder, -0.03, shoulderMat));
    this.group.add(this._ribbon(-(this.halfWidth + this.shoulder / 2), this.shoulder, -0.03, shoulderMat));

    // Textured grass verge outside the curb.
    const grass = grassTexture();
    grass.repeat.set(1, 0.035);
    const vergeMat = new THREE.MeshStandardMaterial({
      map: grass,
      color: 0x9aa77d,
      roughness: 1,
      metalness: 0,
    });
    this.group.add(this._ribbon(this.halfWidth + this.shoulder + 3, 6, -0.07, vergeMat));
    this.group.add(this._ribbon(-(this.halfWidth + this.shoulder + 3), 6, -0.07, vergeMat));

    // Kırmızı-beyaz kerb
    const kerbMat = new THREE.MeshStandardMaterial({
      map: kerbTexture(),
      roughness: 0.88,
      metalness: 0,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    this.group.add(this._ribbon(this.halfWidth + 0.58, 1.16, 0.035, kerbMat, { vScale: 1 / 5 }));
    this.group.add(this._ribbon(-(this.halfWidth + 0.58), 1.16, 0.035, kerbMat, { vScale: 1 / 5 }));

    // Blue-white paved runoff bands sit inside the existing concrete shoulder.
    // A tiny canvas texture repeats along the full circuit without extra meshes.
    const runoffCanvas = document.createElement("canvas");
    runoffCanvas.width = 128;
    runoffCanvas.height = 256;
    const runoffCtx = runoffCanvas.getContext("2d");
    runoffCtx.fillStyle = "#176d9c";
    runoffCtx.fillRect(0, 0, 128, 256);
    runoffCtx.fillStyle = "#edf3f7";
    for (let y = -64; y < 320; y += 64) {
      runoffCtx.beginPath();
      runoffCtx.moveTo(0, y + 24);
      runoffCtx.lineTo(128, y - 16);
      runoffCtx.lineTo(128, y + 24);
      runoffCtx.lineTo(0, y + 64);
      runoffCtx.closePath();
      runoffCtx.fill();
    }
    // Subtle rubber transfer and grime break up the otherwise perfectly clean paint.
    runoffCtx.save();
    runoffCtx.globalCompositeOperation = "multiply";
    for (let i = 0; i < 34; i++) {
      const x = (i * 47 + 19) % 128;
      const y = (i * 83 + 31) % 256;
      const width = 5 + (i % 5) * 3;
      runoffCtx.fillStyle = i % 3 === 0 ? "rgba(25, 31, 35, 0.22)" : "rgba(92, 100, 103, 0.13)";
      runoffCtx.beginPath();
      runoffCtx.ellipse(x, y, width, 1.2 + (i % 3) * 0.7, (i % 7) * 0.16, 0, Math.PI * 2);
      runoffCtx.fill();
    }
    runoffCtx.restore();
    runoffCtx.strokeStyle = "rgba(35, 43, 48, 0.18)";
    runoffCtx.lineWidth = 1;
    for (let y = 0; y <= 256; y += 64) {
      runoffCtx.beginPath();
      runoffCtx.moveTo(0, y);
      runoffCtx.lineTo(128, y + 12);
      runoffCtx.stroke();
    }
    const runoffTexture = new THREE.CanvasTexture(runoffCanvas);
    runoffTexture.colorSpace = THREE.SRGBColorSpace;
    runoffTexture.wrapS = THREE.RepeatWrapping;
    runoffTexture.wrapT = THREE.RepeatWrapping;
    runoffTexture.repeat.set(1, 1);
    const runoffMat = new THREE.MeshStandardMaterial({
      map: runoffTexture,
      roughness: 0.92,
      metalness: 0,
    });
    this.group.add(this._ribbon(this.halfWidth + 2.25, 0.9, 0.008, runoffMat, { vScale: 1 / 5 }));
    this.group.add(this._ribbon(-(this.halfWidth + 2.25), 0.9, 0.008, runoffMat, { vScale: 1 / 5 }));
  }

  _buildRacingGroove() {
    // Viraj yönünü örnekleyerek ideal çizgiyi apeks tarafına hafifçe taşır.
    // Tek bir ribbon mesh kullanılır; pist boyunca yeni draw call oluşturmaz.
    const n = this.count;
    const positions = new Float32Array((n + 1) * 2 * 3);
    const uvs = new Float32Array((n + 1) * 2 * 2);
    const indices = [];
    const grooveWidth = 0.72;
    const edge = grooveWidth * 0.5;

    for (let i = 0; i <= n; i++) {
      const s = this.samples[i % n];
      const before = this.samples[(i - 4 + n) % n].t;
      const after = this.samples[(i + 4) % n].t;
      const signedTurn = Math.atan2(
        before.x * after.z - before.z * after.x,
        clamp(before.dot(after), -1, 1)
      );
      const curvature = signedTurn / (8 * this.step);
      const lateral = clamp(curvature * 108, -2.6, 2.6);
      const centerX = s.p.x + s.r.x * lateral;
      const centerZ = s.p.z + s.r.z * lateral;
      const vi = i * 2;
      positions[vi * 3] = centerX + s.r.x * edge;
      positions[vi * 3 + 1] = 0.014;
      positions[vi * 3 + 2] = centerZ + s.r.z * edge;
      positions[vi * 3 + 3] = centerX - s.r.x * edge;
      positions[vi * 3 + 4] = 0.014;
      positions[vi * 3 + 5] = centerZ - s.r.z * edge;
      const v = i * this.step / 7;
      uvs[vi * 2] = 0;
      uvs[vi * 2 + 1] = v;
      uvs[vi * 2 + 2] = 1;
      uvs[vi * 2 + 3] = v;
      if (i < n) {
        const a = i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const rubber = new THREE.MeshStandardMaterial({
      color: 0x25292d,
      roughness: 1,
      metalness: 0,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const groove = new THREE.Mesh(geometry, rubber);
    groove.name = "rubber-racing-groove";
    groove.receiveShadow = false;
    groove.castShadow = false;
    this.group.add(groove);
  }

  _buildMarkings() {
    const white = new THREE.MeshBasicMaterial({ color: 0xf7fafc, transparent: false });
    // Kenar çizgileri (kalın, net)
    this.group.add(this._ribbon(this.halfWidth - 0.62, 0.34, 0.018, white));
    this.group.add(this._ribbon(-(this.halfWidth - 0.62), 0.34, 0.018, white));

    // Orta şerit — kesikli
    const dashMat = new THREE.MeshBasicMaterial({
      map: dashTexture(),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    this.group.add(this._ribbon(0, 0.3, 0.02, dashMat, { vScale: 1 / 10 }));

    // Viraj apekslerinde sarı uyarı bandı
    const warnMat = new THREE.MeshBasicMaterial({ color: 0xf0b429, transparent: true, opacity: 0.9 });
    const bandGeo = new THREE.PlaneGeometry(1.6, 0.26);
    bandGeo.rotateX(-Math.PI / 2);
    const tight = this.samples.filter((s) => s.curvature > 0.02);
    for (let i = 0; i < tight.length; i += 3) {
      const s = tight[i];
      const yaw = Math.atan2(s.t.x, s.t.z);
      const band = new THREE.Mesh(bandGeo, warnMat);
      band.position.set(s.p.x, 0.022, s.p.z);
      band.rotation.y = yaw;
      this.group.add(band);
    }

    // Start / finiş damalı çizgi
    const startMat = new THREE.MeshBasicMaterial({ map: checkerTexture(14, 2), transparent: true });
    const lineGeo = new THREE.PlaneGeometry(this.width, 2.0);
    lineGeo.rotateX(-Math.PI / 2);
    const line = new THREE.Mesh(lineGeo, startMat);
    const s0 = this.samples[0];
    line.position.set(s0.p.x, 0.024, s0.p.z);
    line.rotation.y = this.startYaw;
    this.group.add(line);

    this._buildStartGrid();
  }

  _buildStartGrid() {
    const gridMat = new THREE.MeshBasicMaterial({ color: 0xf7fafc, transparent: true, opacity: 0.92 });
    for (let slot = 0; slot < 8; slot++) {
      const dist = this.length - 14 - slot * 8.5;
      const s = this.sampleAt(dist);
      const side = slot % 2 === 0 ? -1 : 1;
      const lateral = side * (this.halfWidth * 0.45);
      const yaw = Math.atan2(s.tan.x, s.tan.z);
      const g = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.3), gridMat);
      bar.rotation.x = -Math.PI / 2;
      g.add(bar);
      for (const dx of [-1.5, 1.5]) {
        const side2 = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 3.4), gridMat);
        side2.rotation.x = -Math.PI / 2;
        side2.position.set(dx, 0, 1.7);
        g.add(side2);
      }
      g.position.set(s.pos.x + s.right.x * lateral, 0.019, s.pos.z + s.right.z * lateral);
      g.rotation.y = yaw;
      this.group.add(g);
    }
  }

  _buildBarriers() {
    const segLen = 6;
    const perSide = Math.ceil(this.length / segLen);
    const total = perSide * 2;
    const offset = this.halfWidth + this.shoulder + 0.55;

    // Beton bloklar, yarış pisti standardında dönüşümlü renkli paneller ve metal üst korkuluk.
    const wallGeo = new THREE.BoxGeometry(0.42, 1.05, segLen + 0.1);
    // Fine aggregate, vertical rain streaks and old splash marks give each
    // concrete barrier a weathered surface without adding per-panel meshes.
    const wallCanvas = document.createElement("canvas");
    wallCanvas.width = 128;
    wallCanvas.height = 128;
    const wallCtx = wallCanvas.getContext("2d");
    wallCtx.fillStyle = "#aeb4ba";
    wallCtx.fillRect(0, 0, 128, 128);
    const wallPixels = wallCtx.createImageData(128, 128);
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const i = (y * 128 + x) * 4;
        const grain = ((x * 37 + y * 71 + x * y * 13) % 29) - 14;
        const wash = Math.max(0, Math.sin((x * 0.19) + (y * 0.025)) * 7);
        const value = Math.max(0, Math.min(255, 174 + grain - wash));
        wallPixels.data[i] = value;
        wallPixels.data[i + 1] = Math.max(0, value + 3);
        wallPixels.data[i + 2] = Math.max(0, value + 6);
        wallPixels.data[i + 3] = 255;
      }
    }
    wallCtx.putImageData(wallPixels, 0, 0);
    wallCtx.save();
    wallCtx.globalAlpha = 0.2;
    for (let i = 0; i < 17; i++) {
      const x = (i * 43 + 11) % 128;
      const height = 18 + ((i * 31) % 82);
      wallCtx.fillStyle = i % 2 ? "#59636b" : "#e0e3e5";
      wallCtx.fillRect(x, 0, 1 + (i % 3), height);
    }
    wallCtx.restore();
    wallCtx.fillStyle = "rgba(53, 61, 67, 0.16)";
    wallCtx.fillRect(0, 116, 128, 12);
    const wallTexture = new THREE.CanvasTexture(wallCanvas);
    wallTexture.colorSpace = THREE.SRGBColorSpace;
    wallTexture.wrapS = THREE.RepeatWrapping;
    wallTexture.wrapT = THREE.RepeatWrapping;
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTexture, color: 0xffffff, roughness: 0.91, metalness: 0.025,
    });
    const walls = new THREE.InstancedMesh(wallGeo, wallMat, total);
    walls.receiveShadow = true;
    walls.castShadow = true;

    const stripGeo = new THREE.BoxGeometry(0.46, 0.26, segLen);
    const stripMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.58, metalness: 0.06 });
    const strips = new THREE.InstancedMesh(stripGeo, stripMat, total);

    const railGeo = new THREE.BoxGeometry(0.12, 0.12, segLen);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.8, roughness: 0.3 });
    const rails = new THREE.InstancedMesh(railGeo, railMat, total);

    // Korkuluk arkasındaki dikey bağlantı ayakları, iki uçta bir tekrarlanır.
    const postGeo = new THREE.BoxGeometry(0.16, 1.18, 0.2);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x68727e, metalness: 0.72, roughness: 0.38 });
    const posts = new THREE.InstancedMesh(postGeo, postMat, total * 2);
    posts.castShadow = true;

    // Gece sürüşünde farları yakalayan küçük reflektörler.
    const markerGeo = new THREE.BoxGeometry(0.07, 0.16, 0.34);
    const markerMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, emissive: 0x252525, roughness: 0.42, metalness: 0.12,
    });
    const markers = new THREE.InstancedMesh(markerGeo, markerMat, total);
    const reflectorGeo = new THREE.BoxGeometry(0.025, 0.12, 0.24);
    const reflectorMat = new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      emissive: 0x8a6428,
      emissiveIntensity: 0.28,
      roughness: 0.3,
      metalness: 0.08,
    });
    const reflectors = new THREE.InstancedMesh(reflectorGeo, reflectorMat, total);

    // Recessed-looking panel fasteners add scale cues to the concrete barrier.
    // Both batches are instanced across the full circuit to keep draw calls flat.
    const washerGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.026, 10);
    washerGeo.rotateZ(Math.PI / 2);
    const washerMat = new THREE.MeshStandardMaterial({
      color: 0x59636d, metalness: 0.78, roughness: 0.42,
    });
    const washers = new THREE.InstancedMesh(washerGeo, washerMat, total * 4);
    const boltGeo = new THREE.CylinderGeometry(0.043, 0.043, 0.034, 6);
    boltGeo.rotateZ(Math.PI / 2);
    const boltMat = new THREE.MeshStandardMaterial({
      color: 0xc1c8cf, metalness: 0.88, roughness: 0.3,
    });
    const bolts = new THREE.InstancedMesh(boltGeo, boltMat, total * 4);

    const dummy = new THREE.Object3D();
    let idx = 0;
    let postIdx = 0;
    const red = new THREE.Color(0xc91d28);
    const white = new THREE.Color(0xf0f2f4);
    for (let i = 0; i < perSide; i++) {
      const sample = this.sampleAt(i * segLen);
      const yaw = Math.atan2(sample.tan.x, sample.tan.z);
      for (const sign of [1, -1]) {
        const px = sample.pos.x + sample.right.x * offset * sign;
        const pz = sample.pos.z + sample.right.z * offset * sign;
        dummy.rotation.set(0, yaw, 0);

        dummy.position.set(px, 0.52, pz);
        dummy.updateMatrix();
        walls.setMatrixAt(idx, dummy.matrix);
        const panelTint = new THREE.Color(0xffffff).multiplyScalar(
          0.94 + ((i * 7 + (sign > 0 ? 3 : 0)) % 9) * 0.012
        );
        walls.setColorAt(idx, panelTint);

        dummy.position.y = 1.16;
        dummy.updateMatrix();
        strips.setMatrixAt(idx, dummy.matrix);
        strips.setColorAt(idx, i % 2 === 0 ? red : white);

        dummy.position.y = 1.34;
        dummy.updateMatrix();
        rails.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(px + sample.right.x * sign * 0.27, 0.59, pz + sample.right.z * sign * 0.27);
        dummy.scale.set(1, 1, 1);
        for (const longitudinal of [-2.65, 2.65]) {
          dummy.position.set(
            px + sample.right.x * sign * 0.27 + sample.tan.x * longitudinal,
            0.59,
            pz + sample.right.z * sign * 0.27 + sample.tan.z * longitudinal
          );
          dummy.updateMatrix();
          posts.setMatrixAt(postIdx++, dummy.matrix);
        }

        dummy.position.set(
          px + sample.right.x * sign * 0.245,
          0.94,
          pz + sample.right.z * sign * 0.245
        );
        dummy.updateMatrix();
        markers.setMatrixAt(idx, dummy.matrix);

        // A small amber retroreflective face catches headlights from either approach.
        dummy.position.x += sample.right.x * sign * 0.045;
        dummy.position.z += sample.right.z * sign * 0.045;
        dummy.updateMatrix();
        reflectors.setMatrixAt(idx, dummy.matrix);

        // Two fasteners at the top and bottom of each exposed wall panel.
        let fastenerIndex = idx * 4;
        for (const longitudinal of [-2.25, 2.25]) {
          for (const height of [0.28, 0.76]) {
            dummy.position.set(
              px + sample.right.x * sign * 0.218 + sample.tan.x * longitudinal,
              height,
              pz + sample.right.z * sign * 0.218 + sample.tan.z * longitudinal
            );
            dummy.rotation.set(0, yaw, 0);
            dummy.updateMatrix();
            washers.setMatrixAt(fastenerIndex, dummy.matrix);

            dummy.position.x += sample.right.x * sign * 0.018;
            dummy.position.z += sample.right.z * sign * 0.018;
            dummy.updateMatrix();
            bolts.setMatrixAt(fastenerIndex, dummy.matrix);
            fastenerIndex++;
          }
        }
        idx++;
      }
    }
    walls.instanceMatrix.needsUpdate = true;
    strips.instanceMatrix.needsUpdate = true;
    rails.instanceMatrix.needsUpdate = true;
    posts.count = postIdx;
    posts.instanceMatrix.needsUpdate = true;
    markers.instanceMatrix.needsUpdate = true;
    reflectors.instanceMatrix.needsUpdate = true;
    washers.instanceMatrix.needsUpdate = true;
    bolts.instanceMatrix.needsUpdate = true;
    this.group.add(walls, strips, rails, posts, markers, reflectors, washers, bolts);
    this.barriers = walls;
  }

  _buildSafetyFence() {
    // Catch fencing behind the concrete wall: posts, rails and a light instanced
    // diamond lattice. The lattice is deliberately coarse for mobile GPU budgets.
    const spacing = 12;
    const segments = Math.ceil(this.length / spacing);
    const sides = 2;
    const postGeo = new THREE.BoxGeometry(0.09, 4.6, 0.09);
    const postMat = new THREE.MeshStandardMaterial({
      color: 0x59636d, metalness: 0.82, roughness: 0.34,
    });
    const cableGeo = new THREE.BoxGeometry(0.035, 0.035, spacing + 0.18);
    const cableMat = new THREE.MeshStandardMaterial({
      color: 0x9ba6b0, metalness: 0.9, roughness: 0.28,
    });
    const latticeGeo = new THREE.BoxGeometry(0.018, 0.018, 2.2);
    const latticeMat = new THREE.MeshStandardMaterial({
      color: 0x7e8993, metalness: 0.78, roughness: 0.42,
    });
    const posts = new THREE.InstancedMesh(postGeo, postMat, (segments + 1) * sides);
    const cables = new THREE.InstancedMesh(cableGeo, cableMat, segments * sides * 3);
    const latticeA = new THREE.InstancedMesh(latticeGeo, latticeMat, segments * sides * 21);
    const latticeB = new THREE.InstancedMesh(latticeGeo, latticeMat, segments * sides * 21);
    const dummy = new THREE.Object3D();
    const offset = this.halfWidth + this.shoulder + 1.12;
    let postIndex = 0;
    let cableIndex = 0;
    let latticeAIndex = 0;
    let latticeBIndex = 0;

    for (let i = 0; i <= segments; i++) {
      const dist = Math.min(i * spacing, this.length - 0.01);
      const sample = this.sampleAt(dist);
      const yaw = Math.atan2(sample.tan.x, sample.tan.z);
      for (const sign of [1, -1]) {
        const x = sample.pos.x + sample.right.x * offset * sign;
        const z = sample.pos.z + sample.right.z * offset * sign;
        dummy.position.set(x, 3.45, z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        posts.setMatrixAt(postIndex++, dummy.matrix);
      }
    }

    for (let i = 0; i < segments; i++) {
      const segmentStart = i * spacing;
      const sample = this.sampleAt(segmentStart + spacing * 0.5);
      const yaw = Math.atan2(sample.tan.x, sample.tan.z);
      for (const sign of [1, -1]) {
        const x = sample.pos.x + sample.right.x * offset * sign;
        const z = sample.pos.z + sample.right.z * offset * sign;
        for (const y of [1.65, 2.9, 4.15]) {
          dummy.position.set(x, y, z);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          cables.setMatrixAt(cableIndex++, dummy.matrix);
        }

        // Three vertical rows by seven columns per 12 m panel. Crossing
        // diagonal rods form a readable catch-fence diamond pattern.
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 7; col++) {
            const panelSample = this.sampleAt(segmentStart + (col + 0.5) * (spacing / 7));
            const px = panelSample.pos.x + panelSample.right.x * offset * sign;
            const pz = panelSample.pos.z + panelSample.right.z * offset * sign;
            const py = 2.0 + row * 1.5;
            dummy.position.set(px, py, pz);
            dummy.rotation.set(Math.PI / 4, yaw, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            latticeA.setMatrixAt(latticeAIndex++, dummy.matrix);
            dummy.rotation.set(-Math.PI / 4, yaw, 0);
            dummy.updateMatrix();
            latticeB.setMatrixAt(latticeBIndex++, dummy.matrix);
          }
        }
      }
    }
    posts.count = postIndex;
    cables.count = cableIndex;
    latticeA.count = latticeAIndex;
    latticeB.count = latticeBIndex;
    posts.instanceMatrix.needsUpdate = true;
    cables.instanceMatrix.needsUpdate = true;
    latticeA.instanceMatrix.needsUpdate = true;
    latticeB.instanceMatrix.needsUpdate = true;
    posts.castShadow = this.qualityTier !== "low";
    cables.castShadow = false;
    latticeA.castShadow = false;
    latticeB.castShadow = false;
    for (const mesh of [posts, cables, latticeA, latticeB]) {
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    this.safetyFence = { posts, cables, latticeA, latticeB };
  }

  _buildSponsors() {
    const texts = ["APEX ANADOLU", "MET PRODUCTION", "BOĞAZ GT", "NITRO", "İSTANBUL", "TURBO"];
    const spacing = 46;
    const perSide = Math.floor(this.length / spacing);
    const capacity = perSide * 2;
    const geo = new THREE.PlaneGeometry(7.4, 1.0);
    const mats = texts.map(
      (text) => new THREE.MeshBasicMaterial({ map: bannerTexture(text), transparent: true, toneMapped: false })
    );

    // Her tabela ayrı Mesh olduğunda uzun pistte yüzlerce draw call oluşuyordu.
    // Metin dokusu başına tek InstancedMesh kullanarak aynı görseli az draw call ile koru.
    const boards = mats.map((mat) => new THREE.InstancedMesh(geo, mat, capacity));
    const counts = new Array(mats.length).fill(0);
    const dummy = new THREE.Object3D();
    const offset = this.halfWidth + this.shoulder + 0.75;

    for (let i = 0; i < perSide; i++) {
      const dist = i * spacing + 12;
      const s = this.sampleAt(dist);
      const yaw = Math.atan2(s.tan.x, s.tan.z);
      for (const sign of [1, -1]) {
        const materialIndex = (i + (sign > 0 ? 0 : 3)) % texts.length;
        dummy.position.set(
          s.pos.x + s.right.x * offset * sign,
          0.62,
          s.pos.z + s.right.z * offset * sign
        );
        dummy.rotation.set(0, yaw + (sign > 0 ? Math.PI / 2 : -Math.PI / 2), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        boards[materialIndex].setMatrixAt(counts[materialIndex]++, dummy.matrix);
      }
    }

    for (let i = 0; i < boards.length; i++) {
      boards[i].count = counts[i];
      boards[i].instanceMatrix.needsUpdate = true;
      boards[i].frustumCulled = true;
      this.group.add(boards[i]);
    }
  }

  _buildGate() {
    const s0 = this.samples[0];
    const gate = new THREE.Group();
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x222a36, metalness: 0.65, roughness: 0.32 });
    const pillarGeo = new THREE.BoxGeometry(0.7, 8.2, 0.7);
    const offset = this.halfWidth + this.shoulder - 0.4;
    for (const sign of [1, -1]) {
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(s0.p.x + s0.r.x * offset * sign, 4.1, s0.p.z + s0.r.z * offset * sign);
      pillar.castShadow = true;
      gate.add(pillar);
    }
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(offset * 2 + 0.7, 1.7, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x141a24, metalness: 0.55, roughness: 0.35 })
    );
    beam.position.set(s0.p.x, 8.4, s0.p.z);
    beam.rotation.y = -this.startYaw;
    gate.add(beam);

    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(offset * 1.7, 1.5),
      new THREE.MeshBasicMaterial({ map: bannerTexture("APEX ANADOLU  ·  START / FINISH"), transparent: true, toneMapped: false })
    );
    banner.position.set(s0.p.x - s0.t.x * 0.45, 8.4, s0.p.z - s0.t.z * 0.45);
    banner.rotation.y = Math.PI - this.startYaw;
    gate.add(banner);

    this.startLights = [];
    for (let i = 0; i < 5; i++) {
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0x2a0a0a, toneMapped: false })
      );
      const lateral = (i - 2) * 1.8;
      lamp.position.set(
        s0.p.x + s0.r.x * lateral - s0.t.x * 0.55,
        7.3,
        s0.p.z + s0.r.z * lateral - s0.t.z * 0.55
      );
      gate.add(lamp);
      this.startLights.push(lamp);
    }
    this.group.add(gate);
  }

  _buildMinimap() {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const s of this.samples) {
      minX = Math.min(minX, s.p.x);
      maxX = Math.max(maxX, s.p.x);
      minZ = Math.min(minZ, s.p.z);
      maxZ = Math.max(maxZ, s.p.z);
    }
    const w = maxX - minX || 1;
    const h = maxZ - minZ || 1;
    const scale = 1 / Math.max(w, h);
    const ox = (1 - w * scale) / 2;
    const oz = (1 - h * scale) / 2;
    this._map = { minX, minZ, scale, ox, oz };
    this.minimap = this.samples
      .filter((_, i) => i % 6 === 0)
      .map((s) => ({
        x: ox + (s.p.x - minX) * scale,
        y: oz + (s.p.z - minZ) * scale,
      }));
  }

  toMinimap(x, z) {
    const m = this._map;
    if (!m) return { x: 0.5, y: 0.5 };
    return { x: m.ox + (x - m.minX) * m.scale, y: m.oz + (z - m.minZ) * m.scale };
  }

  sampleAt(dist) {
    const len = this.length;
    let d = dist % len;
    if (d < 0) d += len;
    const f = d / this.step;
    const i0 = Math.floor(f) % this.count;
    const i1 = (i0 + 1) % this.count;
    const t = f - Math.floor(f);
    const a = this.samples[i0];
    const b = this.samples[i1];
    const out = this._scratch;
    out.pos.lerpVectors(a.p, b.p, t);
    out.tan.lerpVectors(a.t, b.t, t).normalize();
    out.right.lerpVectors(a.r, b.r, t).normalize();
    return out;
  }

  curvatureAhead(dist, range = 60) {
    let max = 0;
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const d = dist + (range / steps) * i;
      let idx = Math.floor((d % this.length) / this.step) % this.count;
      if (idx < 0) idx += this.count;
      max = Math.max(max, this.samples[idx].curvature);
    }
    return max;
  }

  query(x, z, hint = -1) {
    const s = this.samples;
    const n = this.count;
    let bestI = 0;
    let bestD = Infinity;
    if (hint >= 0) {
      for (let k = -26; k <= 26; k++) {
        const i = (hint + k + n) % n;
        const dx = x - s[i].p.x;
        const dz = z - s[i].p.z;
        const d = dx * dx + dz * dz;
        if (d < bestD) {
          bestD = d;
          bestI = i;
        }
      }
    } else {
      for (let i = 0; i < n; i += 2) {
        const dx = x - s[i].p.x;
        const dz = z - s[i].p.z;
        const d = dx * dx + dz * dz;
        if (d < bestD) {
          bestD = d;
          bestI = i;
        }
      }
    }
    const a = s[bestI];
    const b = s[(bestI + 1) % n];
    const abx = b.p.x - a.p.x;
    const abz = b.p.z - a.p.z;
    const denom = abx * abx + abz * abz || 1;
    const t = clamp(((x - a.p.x) * abx + (z - a.p.z) * abz) / denom, 0, 1);
    const px = a.p.x + abx * t;
    const pz = a.p.z + abz * t;
    const rx = a.r.x * (1 - t) + b.r.x * t;
    const rz = a.r.z * (1 - t) + b.r.z * t;
    const lateral = (x - px) * rx + (z - pz) * rz;
    return {
      index: bestI,
      lateral,
      dist: bestI * this.step + t * this.step,
      rightX: rx,
      rightZ: rz,
      tanX: a.t.x,
      tanZ: a.t.z,
      curvature: a.curvature,
    };
  }

  setStartLights(count, green) {
    if (!this.startLights) return;
    this.startLights.forEach((lamp, i) => {
      if (green) {
        lamp.material.color.setHex(0x27e07a);
      } else if (i < count) {
        lamp.material.color.setHex(0xff2d2d);
      } else {
        lamp.material.color.setHex(0x2a0a0a);
      }
    });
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
  }
}