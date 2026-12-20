import * as THREE from "three";

/**
 * Mod bazlı pist engelleri.
 * cones      → koni ve lastik yığınları (klasik)
 * gates      → neon geçiş kapıları (drift, puan)
 * checkpoints→ kontrol kemerleri (zamana karşı, puan)
 * moving     → yuvarlanan variller (eleme)
 */
export default class Obstacles {
  constructor(scene, track, kind) {
    this.scene = scene;
    this.track = track;
    this.kind = kind || "cones";
    this.group = new THREE.Group();
    this.group.name = "obstacles";
    scene.add(this.group);
    this.items = [];
    this.time = 0;
    this._dummy = new THREE.Object3D();
    this._build();
  }

  _build() {
    if (this.kind === "gates") this._buildGates();
    else if (this.kind === "checkpoints") this._buildCheckpoints();
    else if (this.kind === "moving") this._buildMoving();
    else this._buildCones();
  }

  _buildCones() {
    const clusters = 18;
    const perCluster = 4;
    const coneGeo = new THREE.ConeGeometry(0.26, 0.78, 10);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xff6a1a, roughness: 0.6, metalness: 0.05 });
    const cones = new THREE.InstancedMesh(coneGeo, coneMat, clusters * perCluster);
    cones.castShadow = true;

    const tireGeo = new THREE.TorusGeometry(0.42, 0.16, 6, 12);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.95 });
    const tires = new THREE.InstancedMesh(tireGeo, tireMat, clusters * 3);

    let ci = 0;
    let ti = 0;
    for (let c = 0; c < clusters; c++) {
      const dist = 120 + c * (this.track.length / clusters);
      const s = this.track.sampleAt(dist);
      const yaw = Math.atan2(s.tan.x, s.tan.z);
      const baseLat = ((c % 2 === 0 ? 1 : -1) * (this.track.halfWidth * 0.42)) + ((c % 3) - 1) * 1.4;
      for (let k = 0; k < perCluster; k++) {
        const lat = baseLat + (k - 1.5) * 1.5;
        const item = { dist: dist + k * 0.6, lateral: lat, radius: 0.85, type: "cone", index: ci, knocked: false };
        this.items.push(item);
        this._dummy.position.set(
          s.pos.x + s.right.x * lat + s.tan.x * (k * 0.6),
          0.4,
          s.pos.z + s.right.z * lat + s.tan.z * (k * 0.6)
        );
        this._dummy.rotation.set(0, yaw, 0);
        this._dummy.updateMatrix();
        cones.setMatrixAt(ci, this._dummy.matrix);
        ci++;
      }
      for (let k = 0; k < 3; k++) {
        const lat = baseLat - 3.6 + k * 0.1;
        this._dummy.position.set(s.pos.x + s.right.x * lat, 0.18 + k * 0.34, s.pos.z + s.right.z * lat);
        this._dummy.rotation.set(Math.PI / 2, yaw, 0);
        this._dummy.updateMatrix();
        tires.setMatrixAt(ti, this._dummy.matrix);
        ti++;
      }
      this.items.push({ dist: dist + 0.5, lateral: baseLat - 3.5, radius: 1.1, type: "tires" });
    }
    cones.instanceMatrix.needsUpdate = true;
    tires.instanceMatrix.needsUpdate = true;
    this.cones = cones;
    this.group.add(cones, tires);
  }

  _buildGates() {
    const count = 14;
    const postGeo = new THREE.BoxGeometry(0.42, 3.6, 0.42);
    const barGeo = new THREE.BoxGeometry(1, 0.34, 0.34);
    for (let i = 0; i < count; i++) {
      const dist = 100 + i * (this.track.length / count);
      const s = this.track.sampleAt(dist);
      const yaw = Math.atan2(s.tan.x, s.tan.z);
      const half = this.track.halfWidth - 1.1;
      const hue = i % 2 === 0 ? 0x00e5ff : 0xff3ea5;
      const mat = new THREE.MeshStandardMaterial({
        color: hue,
        emissive: hue,
        emissiveIntensity: 2.2,
        roughness: 0.35,
        metalness: 0.2,
      });
      const gate = new THREE.Group();
      for (const sign of [1, -1]) {
        const post = new THREE.Mesh(postGeo, mat);
        post.position.set(sign * half, 1.8, 0);
        gate.add(post);
      }
      const bar = new THREE.Mesh(barGeo, mat);
      bar.scale.x = half * 2;
      bar.position.y = 3.55;
      gate.add(bar);
      gate.position.set(s.pos.x, 0, s.pos.z);
      gate.rotation.y = yaw;
      this.group.add(gate);
      this.items.push({ dist, lateral: 0, radius: half, type: "gate", passed: false });
    }
  }

  _buildCheckpoints() {
    const count = 10;
    const postGeo = new THREE.BoxGeometry(0.5, 5.2, 0.5);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1c2430, metalness: 0.6, roughness: 0.35 });
    for (let i = 0; i < count; i++) {
      const dist = 140 + i * (this.track.length / count);
      const s = this.track.sampleAt(dist);
      const yaw = Math.atan2(s.tan.x, s.tan.z);
      const half = this.track.halfWidth + 0.6;
      const arch = new THREE.Group();
      for (const sign of [1, -1]) {
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(sign * half, 2.6, 0);
        arch.add(post);
      }
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(half * 2, 0.7, 0.6),
        new THREE.MeshStandardMaterial({ color: 0xf5d98b, emissive: 0xf5d98b, emissiveIntensity: 0.7, roughness: 0.4 })
      );
      top.position.y = 5.1;
      arch.add(top);
      arch.position.set(s.pos.x, 0, s.pos.z);
      arch.rotation.y = yaw;
      this.group.add(arch);
      this.items.push({ dist, lateral: 0, radius: half, type: "checkpoint", passed: false });
    }
  }

  _buildMoving() {
    const count = 12;
    const barrelGeo = new THREE.CylinderGeometry(0.62, 0.62, 1.5, 14);
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0xe0a52a, roughness: 0.5, metalness: 0.25 });
    const barrels = new THREE.InstancedMesh(barrelGeo, barrelMat, count);
    barrels.castShadow = true;
    for (let i = 0; i < count; i++) {
      const dist = 130 + i * (this.track.length / count);
      const item = {
        dist,
        lateral: 0,
        radius: 0.95,
        type: "barrel",
        index: i,
        phase: (i / count) * Math.PI * 2,
        amp: this.track.halfWidth - 2.2,
        speed: 0.5 + (i % 3) * 0.18,
      };
      this.items.push(item);
    }
    barrels.instanceMatrix.needsUpdate = true;
    this.barrels = barrels;
    this.group.add(barrels);
    this._updateBarrels(0);
  }

  _updateBarrels() {
    if (!this.barrels) return;
    for (const item of this.items) {
      if (item.type !== "barrel") continue;
      const s = this.track.sampleAt(item.dist);
      const lat = Math.sin(this.time * item.speed + item.phase) * item.amp;
      item.lateral = lat;
      this._dummy.position.set(s.pos.x + s.right.x * lat, 0.75, s.pos.z + s.right.z * lat);
      this._dummy.rotation.set(0, this.time * 2, Math.PI / 2);
      this._dummy.updateMatrix();
      this.barrels.setMatrixAt(item.index, this._dummy.matrix);
    }
    this.barrels.instanceMatrix.needsUpdate = true;
  }

  _knock(item) {
    if (item.knocked || item.index === undefined || !this.cones) return;
    item.knocked = true;
    const s = this.track.sampleAt(item.dist);
    this._dummy.position.set(
      s.pos.x + s.right.x * (item.lateral + Math.sign(item.lateral || 1) * 4),
      0.2,
      s.pos.z + s.right.z * (item.lateral + Math.sign(item.lateral || 1) * 4)
    );
    this._dummy.rotation.set(Math.PI / 2, item.dist, 0);
    this._dummy.updateMatrix();
    this.cones.setMatrixAt(item.index, this._dummy.matrix);
    this.cones.instanceMatrix.needsUpdate = true;
  }

  update(dt, player, lap = 1) {
    this.time += dt;
    if (this.kind === "moving") this._updateBarrels();

    const info = this.track.query(player.pos.x, player.pos.z, player.hint);
    let hits = 0;
    let passed = 0;
    const len = this.track.length;

    for (const item of this.items) {
      let dd = info.dist - item.dist;
      if (dd > len / 2) dd -= len;
      if (dd < -len / 2) dd += len;

      if (item.type === "gate" || item.type === "checkpoint") {
        // Puan kapıları ve kontrol noktaları her turda yeniden kullanılabilir.
        // Aynı tur içinde tekrar tetiklenmelerini önlemek için son geçilen turu sakla.
        if (item.passedLap !== lap && Math.abs(dd) < 2.4 && Math.abs(info.lateral) < item.radius) {
          item.passedLap = lap;
          passed += 1;
        }
        continue;
      }

      if (item.knocked) continue;

      if (Math.abs(dd) < 1.7 && Math.abs(info.lateral - item.lateral) < item.radius) {
        if (item.type === "cone") {
          this._knock(item);
          hits = Math.max(hits, 0.25);
        } else {
          item.knocked = true;
          hits = Math.max(hits, 0.85);
        }
      }
    }
    return { hits, passed };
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
        if (m && !materials.has(m)) {
          materials.add(m);
          m.dispose();
        }
      });
    });
    this.scene.remove(this.group);
  }
}