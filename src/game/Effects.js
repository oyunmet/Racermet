import * as THREE from "three";
import { smokeTexture, glowTexture } from "./utils";

class ParticlePool {
  constructor(scene, count, texture, { additive = false, color = 0xdfe4ec, pixelScale = 320 } = {}) {
    this.count = count;
    this.cursor = 0;
    this.particles = new Array(count).fill(null).map(() => ({
      life: 0,
      maxLife: 1,
      vel: new THREE.Vector3(),
      size: 1,
      grow: 1,
      gravity: 0,
      drag: 0.9,
      alpha: 1,
    }));

    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3 + 1] = -9999;
    }
    const geo = new THREE.BufferGeometry();
    const positionAttribute = new THREE.BufferAttribute(positions, 3);
    const sizeAttribute = new THREE.BufferAttribute(sizes, 1);
    const alphaAttribute = new THREE.BufferAttribute(alphas, 1);
    positionAttribute.setUsage(THREE.DynamicDrawUsage);
    sizeAttribute.setUsage(THREE.DynamicDrawUsage);
    alphaAttribute.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("position", positionAttribute);
    geo.setAttribute("aSize", sizeAttribute);
    geo.setAttribute("aAlpha", alphaAttribute);

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTex: { value: texture },
        uColor: { value: new THREE.Color(color) },
        uPixelScale: { value: pixelScale },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aAlpha;
        uniform float uPixelScale;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (uPixelScale / max(1.0, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uTex;
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uTex, gl_PointCoord);
          float a = t.a * vAlpha;
          if (a < 0.01) discard;
          gl_FragColor = vec4(uColor, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });

    this.geometry = geo;
    this.material = mat;
    this.texture = texture;
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.positions = positions;
    this.sizes = sizes;
    this.alphas = alphas;
  }

  spawn({ x, y, z, vx = 0, vy = 0, vz = 0, size = 1, life = 1, grow = 1, gravity = 0, drag = 0.9 }) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.count;
    const p = this.particles[i];
    p.life = life;
    p.maxLife = life;
    p.size = size;
    p.grow = grow;
    p.gravity = gravity;
    p.drag = drag;
    p.vel.set(vx, vy, vz);
    this.positions[i * 3] = x;
    this.positions[i * 3 + 1] = y;
    this.positions[i * 3 + 2] = z;
    this.sizes[i] = size;
    this.alphas[i] = 1;
  }

  update(dt) {
    const { positions, sizes, alphas } = this;
    for (let i = 0; i < this.count; i++) {
      const p = this.particles[i];
      if (p.life <= 0) {
        if (alphas[i] !== 0) alphas[i] = 0;
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) {
        alphas[i] = 0;
        positions[i * 3 + 1] = -9999;
        continue;
      }
      const damping = Math.pow(p.drag, dt * 60);
      p.vel.multiplyScalar(damping);
      p.vel.y += p.gravity * dt;
      positions[i * 3] += p.vel.x * dt;
      positions[i * 3 + 1] += p.vel.y * dt;
      positions[i * 3 + 2] += p.vel.z * dt;
      const t = 1 - p.life / p.maxLife;
      sizes[i] = p.size * (1 + p.grow * t);
      alphas[i] = Math.max(0, 1 - t * t);
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aSize.needsUpdate = true;
    this.geometry.attributes.aAlpha.needsUpdate = true;
  }

  dispose() {
    this.points.parent?.remove(this.points);
    this.geometry.dispose();
    this.material.dispose();
    this.texture?.dispose?.();
  }
}

export default class Effects {
  constructor(scene) {
    this.scene = scene;
    this.smoke = new ParticlePool(scene, 380, smokeTexture(), { color: 0xe6e9ef });
    this.sparks = new ParticlePool(scene, 220, glowTexture(), {
      additive: true,
      color: 0xffb066,
      pixelScale: 210,
    });
    this.marks = this._createMarks(150);
    this.confettiMesh = null;
    this.confetti = [];
    this.flames = [];
    this.flameResources = null;
    this.disposed = false;
    this.flameTime = 0;
  }

  _createMarks(count) {
    const geo = new THREE.PlaneGeometry(0.3, 1.05);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x08090b,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -6,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.frustumCulled = false;
    mesh.count = count;
    const dummy = new THREE.Object3D();
    dummy.position.set(0, -999, 0);
    dummy.updateMatrix();
    for (let i = 0; i < count; i++) mesh.setMatrixAt(i, dummy.matrix);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceMatrix.needsUpdate = true;
    this.scene.add(mesh);
    this._markIndex = 0;
    this._marksDirty = false;
    this._markDummy = dummy;
    return mesh;
  }

  setWetSurface(wet) {
    if (!this.marks?.material) return;
    this.marks.material.color.setHex(wet ? 0x202a32 : 0x08090b);
    this.marks.material.opacity = wet ? 0.28 : 0.42;
  }

  addTireMark(x, z, yaw, scale = 1) {
    const dummy = this._markDummy;
    dummy.position.set(x, 0.025, z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(scale, 1, 1);
    dummy.updateMatrix();
    this.marks.setMatrixAt(this._markIndex, dummy.matrix);
    this._marksDirty = true;
    this._markIndex = (this._markIndex + 1) % this.marks.count;
  }

  emitSmoke(pos, count = 2, spread = 0.8, upward = 1.2) {
    for (let i = 0; i < count; i++) {
      this.smoke.spawn({
        x: pos.x + (Math.random() - 0.5) * spread,
        y: 0.2 + Math.random() * 0.3,
        z: pos.z + (Math.random() - 0.5) * spread,
        vx: (Math.random() - 0.5) * 1.4,
        vy: upward * (0.5 + Math.random() * 0.8),
        vz: (Math.random() - 0.5) * 1.4,
        size: 2.2 + Math.random() * 1.6,
        life: 0.9 + Math.random() * 0.7,
        grow: 2.4,
        gravity: 0.6,
        drag: 0.94,
      });
    }
  }

  emitSparks(pos, dir, count = 14) {
    for (let i = 0; i < count; i++) {
      this.sparks.spawn({
        x: pos.x,
        y: 0.35 + Math.random() * 0.4,
        z: pos.z,
        vx: dir.x * (2 + Math.random() * 7) + (Math.random() - 0.5) * 4,
        vy: 1.5 + Math.random() * 4,
        vz: dir.z * (2 + Math.random() * 7) + (Math.random() - 0.5) * 4,
        size: 0.35 + Math.random() * 0.5,
        life: 0.35 + Math.random() * 0.45,
        grow: 0.6,
        gravity: -9,
        drag: 0.96,
      });
    }
  }

  attachNitroFlames(carGroup) {
    const geo = new THREE.ConeGeometry(0.14, 0.9, 8, 1, true);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x63b8ff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const inner = mat.clone();
    inner.color.setHex(0xffffff);
    this.flameResources = { geometry: geo, outerMaterial: mat, innerMaterial: inner };
    for (const sign of [-1, 1]) {
      const flame = new THREE.Mesh(geo, mat);
      flame.position.set(sign * 0.42, 0.5, -2.16);
      flame.visible = false;
      const core = new THREE.Mesh(geo, inner);
      core.scale.set(0.5, 0.5, 0.6);
      flame.add(core);
      carGroup.add(flame);
      this.flames.push(flame);
    }
    return {
      setActive: (active, intensity = 1, dt = 1 / 60) => {
        this.flameTime += Math.min(dt, 0.05);
        const pulse = 0.88 + Math.sin(this.flameTime * 34) * 0.1 + Math.sin(this.flameTime * 19) * 0.05;
        for (let i = 0; i < this.flames.length; i++) {
          const flame = this.flames[i];
          flame.visible = active;
          if (active) {
            const sidePulse = pulse * (i === 0 ? 0.98 : 1.02);
            flame.scale.set(sidePulse, sidePulse, (1.05 + intensity * 1.05) * sidePulse);
          }
        }
      },
    };
  }

  burstConfetti(origin) {
    if (!this.confettiMesh) {
      const geo = new THREE.BoxGeometry(0.16, 0.05, 0.24);
      const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
      const mesh = new THREE.InstancedMesh(geo, mat, 220);
      mesh.frustumCulled = false;
      const colors = new Float32Array(220 * 3);
      const palette = [
        [0.85, 0.1, 0.15],
        [0.95, 0.75, 0.2],
        [0.95, 0.96, 1],
        [0.2, 0.6, 0.95],
      ];
      for (let i = 0; i < 220; i++) {
        const c = palette[i % palette.length];
        colors[i * 3] = c[0];
        colors[i * 3 + 1] = c[1];
        colors[i * 3 + 2] = c[2];
      }
      mesh.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
      this.scene.add(mesh);
      this.confettiMesh = mesh;
      this._confDummy = new THREE.Object3D();
    }
    this.confetti = [];
    for (let i = 0; i < 220; i++) {
      this.confetti.push({
        pos: new THREE.Vector3(origin.x + (Math.random() - 0.5) * 6, origin.y + 6 + Math.random() * 5, origin.z + (Math.random() - 0.5) * 6),
        vel: new THREE.Vector3((Math.random() - 0.5) * 5, 1 + Math.random() * 4, (Math.random() - 0.5) * 5),
        rot: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        spin: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        life: 4 + Math.random() * 2,
      });
    }
    this.confettiMesh.visible = true;
  }

  update(dt) {
    this.smoke.update(dt);
    this.sparks.update(dt);
    if (this._marksDirty) {
      this.marks.instanceMatrix.needsUpdate = true;
      this._marksDirty = false;
    }

    if (this.confetti.length) {
      const dummy = this._confDummy;
      let alive = 0;
      for (let i = 0; i < this.confetti.length; i++) {
        const c = this.confetti[i];
        c.life -= dt;
        if (c.life > 0) {
          alive++;
          c.vel.y -= 4.2 * dt;
          c.vel.multiplyScalar(0.995);
          c.pos.addScaledVector(c.vel, dt);
          c.rot.addScaledVector(c.spin, dt);
          if (c.pos.y < 0.05) {
            c.pos.y = 0.05;
            c.vel.set(0, 0, 0);
          }
        }
        dummy.position.copy(c.pos);
        dummy.rotation.set(c.rot.x, c.rot.y, c.rot.z);
        dummy.updateMatrix();
        this.confettiMesh.setMatrixAt(i, dummy.matrix);
      }
      this.confettiMesh.instanceMatrix.needsUpdate = true;
      if (alive === 0) {
        this.confetti = [];
        this.confettiMesh.visible = false;
      }
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.smoke.dispose();
    this.sparks.dispose();
    this.marks.parent?.remove(this.marks);
    this.marks.geometry.dispose();
    this.marks.material.dispose();
    if (this.confettiMesh) {
      this.confettiMesh.parent?.remove(this.confettiMesh);
      this.confettiMesh.geometry.dispose();
      this.confettiMesh.material.dispose();
    }
    for (const flame of this.flames) flame.parent?.remove(flame);
    this.flames = [];
    if (this.flameResources) {
      this.flameResources.geometry.dispose();
      this.flameResources.outerMaterial.dispose();
      this.flameResources.innerMaterial.dispose();
      this.flameResources = null;
    }
  }
}