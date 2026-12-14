import * as THREE from "three";
import { TRACK } from "./config";
import { clamp, asphaltTexture, kerbTexture, dashTexture, checkerTexture, bannerTexture } from "./utils";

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
    this._buildMarkings();
    this._buildBarriers();
    this._buildGate();
    this._buildMinimap();
  }

  _buildCurve() {
    const pts = TRACK.controlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z));
    let curve = new THREE.CatmullRomCurve3(pts, true, "centripetal", 0.5);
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
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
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
    const asphalt = new THREE.MeshStandardMaterial({
      map: asphaltTexture(),
      color: 0x9aa0aa,
      roughness: 0.86,
      metalness: 0.08,
    });
    this.roadMaterial = asphalt;
    this.road = this._ribbon(0, this.width, 0, asphalt);
    this.road.name = "asphalt";
    this.group.add(this.road);

    const shoulderMat = new THREE.MeshStandardMaterial({ color: 0x2a2d34, roughness: 0.95, metalness: 0.02 });
    this.group.add(this._ribbon(this.halfWidth + this.shoulder / 2, this.shoulder, -0.03, shoulderMat));
    this.group.add(this._ribbon(-(this.halfWidth + this.shoulder / 2), this.shoulder, -0.03, shoulderMat));

    // Kerb şeritleri
    const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTexture(), roughness: 0.7, metalness: 0.05 });
    kerbMat.map.repeat.set(1, 1);
    this.group.add(this._ribbon(this.halfWidth + 0.45, 0.9, 0.03, kerbMat, { vScale: 1 / 4 }));
    this.group.add(this._ribbon(-(this.halfWidth + 0.45), 0.9, 0.03, kerbMat, { vScale: 1 / 4 }));
  }

  _buildMarkings() {
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xdfe6ee, transparent: true, opacity: 0.85 });
    this.group.add(this._ribbon(this.halfWidth - 0.5, 0.18, 0.012, lineMat));
    this.group.add(this._ribbon(-(this.halfWidth - 0.5), 0.18, 0.012, lineMat));

    const dashMat = new THREE.MeshBasicMaterial({
      map: dashTexture(),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    dashMat.map.repeat.set(1, 1);
    this.group.add(this._ribbon(0, 0.28, 0.014, dashMat, { vScale: 1 / 9 }));

    // Start / finiş çizgisi
    const startMat = new THREE.MeshBasicMaterial({ map: checkerTexture(14, 2), transparent: true });
    const lineGeo = new THREE.PlaneGeometry(this.width, 1.8);
    lineGeo.rotateX(-Math.PI / 2);
    const line = new THREE.Mesh(lineGeo, startMat);
    const s0 = this.samples[0];
    line.position.set(s0.p.x, 0.02, s0.p.z);
    line.rotation.y = this.startYaw;
    this.group.add(line);
  }

  _buildBarriers() {
    const segLen = 6;
    const perSide = Math.ceil(this.length / segLen);
    const total = perSide * 2;
    const barrierGeo = new THREE.BoxGeometry(0.16, TRACK.barrierHeight, segLen + 0.15);
    const barrierMat = new THREE.MeshStandardMaterial({ color: 0x3b4353, metalness: 0.65, roughness: 0.42 });
    const bars = new THREE.InstancedMesh(barrierGeo, barrierMat, total);
    bars.castShadow = false;
    bars.receiveShadow = true;

    const stripGeo = new THREE.BoxGeometry(0.2, 0.07, segLen);
    const stripMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
    const strips = new THREE.InstancedMesh(stripGeo, stripMat, total);

    const dummy = new THREE.Object3D();
    const offset = this.halfWidth + this.shoulder + 0.1;
    let idx = 0;
    for (let i = 0; i < perSide; i++) {
      const dist = i * segLen;
      const sample = this.sampleAt(dist);
      const yaw = Math.atan2(sample.tan.x, sample.tan.z);
      for (const sign of [1, -1]) {
        const px = sample.pos.x + sample.right.x * offset * sign;
        const pz = sample.pos.z + sample.right.z * offset * sign;
        dummy.position.set(px, TRACK.barrierHeight / 2, pz);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        bars.setMatrixAt(idx, dummy.matrix);
        dummy.position.y = TRACK.barrierHeight + 0.02;
        dummy.updateMatrix();
        strips.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }
    bars.instanceMatrix.needsUpdate = true;
    strips.instanceMatrix.needsUpdate = true;
    this.group.add(bars, strips);
    this.barriers = bars;
  }

  _buildGate() {
    const s0 = this.samples[0];
    const gate = new THREE.Group();
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1d222c, metalness: 0.6, roughness: 0.35 });
    const pillarGeo = new THREE.BoxGeometry(0.6, 7.2, 0.6);
    const offset = this.halfWidth + this.shoulder - 0.6;
    for (const sign of [1, -1]) {
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(s0.p.x + s0.r.x * offset * sign, 3.6, s0.p.z + s0.r.z * offset * sign);
      gate.add(pillar);
    }
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(offset * 2 + 0.6, 1.5, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x0e1116, metalness: 0.5, roughness: 0.4 })
    );
    beam.position.set(s0.p.x, 7.4, s0.p.z);
    beam.rotation.y = -this.startYaw;
    gate.add(beam);

    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(offset * 1.5, 1.35),
      new THREE.MeshBasicMaterial({ map: bannerTexture("APEX ANADOLU  ·  START / FINISH"), transparent: true })
    );
    banner.position.set(s0.p.x - s0.t.x * 0.4, 7.4, s0.p.z - s0.t.z * 0.4);
    banner.rotation.y = Math.PI - this.startYaw;
    gate.add(banner);

    this.startLights = [];
    for (let i = 0; i < 5; i++) {
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0x2a0a0a })
      );
      const lateral = (i - 2) * 1.6;
      lamp.position.set(
        s0.p.x + s0.r.x * lateral - s0.t.x * 0.5,
        6.5,
        s0.p.z + s0.r.z * lateral - s0.t.z * 0.5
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
  }
}