import * as THREE from "three";

const VERT = `
  attribute float aLife;
  attribute float aSize;
  attribute vec3 aColor;
  varying float vLife;
  varying vec3 vColor;
  void main() {
    vLife = aLife;
    vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (260.0 / max(1.0, -mv.z)) * (0.45 + aLife * 0.85);
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAG = `
  uniform float uOpacity;
  varying float vLife;
  varying vec3 vColor;
  void main() {
    vec2 d = gl_PointCoord - vec2(0.5);
    float r = length(d);
    if (r > 0.5) discard;
    float a = smoothstep(0.5, 0.05, r) * vLife;
    gl_FragColor = vec4(vColor, a * uOpacity);
  }
`;

function createSystem(count, opacity, additive) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const life = new Float32Array(count);
  const size = new Float32Array(count);
  const vel = new Float32Array(count * 3);
  const decay = new Float32Array(count);

  for (let i = 0; i < count; i++) positions[i * 3 + 1] = -9999;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aLife", new THREE.BufferAttribute(life, 1));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(size, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: opacity } },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;

  return { points, geometry, material, positions, colors, life, size, vel, decay, count, cursor: 0 };
}

function spawn(sys, x, y, z, vx, vy, vz, sz, seconds, color, gravity) {
  const i = sys.cursor;
  sys.cursor = (sys.cursor + 1) % sys.count;
  const i3 = i * 3;
  sys.positions[i3] = x;
  sys.positions[i3 + 1] = y;
  sys.positions[i3 + 2] = z;
  sys.colors[i3] = color.r;
  sys.colors[i3 + 1] = color.g;
  sys.colors[i3 + 2] = color.b;
  sys.vel[i3] = vx;
  sys.vel[i3 + 1] = vy;
  sys.vel[i3 + 2] = vz;
  sys.size[i] = sz;
  sys.life[i] = 1;
  sys.decay[i] = 1 / Math.max(0.15, seconds);
  sys.gravity = gravity;
}

function updateSystem(sys, dt, gravity) {
  const { positions, vel, life, decay, count } = sys;
  let touched = false;
  for (let i = 0; i < count; i++) {
    if (life[i] <= 0) continue;
    touched = true;
    life[i] = Math.max(0, life[i] - decay[i] * dt);
    const i3 = i * 3;
    vel[i3 + 1] += gravity * dt;
    positions[i3] += vel[i3] * dt;
    positions[i3 + 1] += vel[i3 + 1] * dt;
    positions[i3 + 2] += vel[i3 + 2] * dt;
  }
  if (touched) {
    sys.geometry.attributes.position.needsUpdate = true;
    sys.geometry.attributes.aLife.needsUpdate = true;
    sys.geometry.attributes.aColor.needsUpdate = true;
    sys.geometry.attributes.aSize.needsUpdate = true;
  }
}

const SMOKE = new THREE.Color("#d9dfe6");
const SPARK = new THREE.Color("#ffb15c");
const NITRO = new THREE.Color("#4ff0d6");

export default class Vfx {
  constructor(scene, { count = 300, theme } = {}) {
    this.scene = scene;
    const half = Math.max(60, Math.round(count / 2));
    this.smoke = createSystem(half, 0.42, false);
    this.spark = createSystem(half, 0.9, true);
    scene.add(this.smoke.points);
    scene.add(this.spark.points);
    this.dustColor = new THREE.Color(theme?.ground || "#8a8f96").lerp(
      new THREE.Color("#ffffff"),
      0.55
    );
    this._t = 0;
  }

  _puff(x, y, z, heading, spread, size, seconds, color) {
    const fx = Math.sin(heading);
    const fz = Math.cos(heading);
    const rx = fz;
    const rz = -fx;
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? 0.85 : -0.85;
      const jitter = (Math.random() - 0.5) * spread;
      spawn(
        this.smoke,
        x - fx * 1.7 + rx * side,
        y + 0.28,
        z - fz * 1.7 + rz * side,
        -fx * (1.6 + Math.random()) + jitter,
        0.9 + Math.random() * 0.9,
        -fz * (1.6 + Math.random()) + jitter,
        size * (0.85 + Math.random() * 0.4),
        seconds * (0.8 + Math.random() * 0.4),
        color,
        0.35
      );
    }
  }

  drift(x, y, z, heading, intensity) {
    if (this._t < 0.045) return;
    this._t = 0;
    this._puff(x, y, z, heading, 0.9, 1.5 + intensity * 1.4, 0.85, SMOKE);
  }

  dust(x, y, z, heading) {
    if (this._t < 0.09) return;
    this._t = 0;
    this._puff(x, y, z, heading, 1.4, 1.9, 1.1, this.dustColor);
  }

  nitro(x, y, z, heading) {
    const fx = Math.sin(heading);
    const fz = Math.cos(heading);
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? 0.42 : -0.42;
      spawn(
        this.spark,
        x - fx * 2.15 + fz * side,
        y + 0.45,
        z - fz * 2.15 - fx * side,
        -fx * (7 + Math.random() * 4) + (Math.random() - 0.5) * 1.6,
        0.6 + Math.random() * 1.2,
        -fz * (7 + Math.random() * 4) + (Math.random() - 0.5) * 1.6,
        0.5 + Math.random() * 0.4,
        0.32,
        Math.random() > 0.5 ? NITRO : SPARK,
        0
      );
    }
  }

  land(x, y, z, force) {
    const n = Math.min(16, 6 + Math.round(force));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + Math.random();
      const sp = 2 + Math.random() * 3;
      spawn(
        this.smoke,
        x + Math.cos(a) * 0.9,
        y + 0.2,
        z + Math.sin(a) * 0.9,
        Math.cos(a) * sp,
        1 + Math.random() * 1.6,
        Math.sin(a) * sp,
        1.4 + Math.random(),
        0.8,
        this.dustColor,
        0.4
      );
    }
  }

  impact(x, y, z) {
    for (let k = 0; k < 12; k++) {
      const a = Math.random() * Math.PI * 2;
      spawn(
        this.spark,
        x,
        y,
        z,
        Math.cos(a) * (2 + Math.random() * 5),
        1 + Math.random() * 3,
        Math.sin(a) * (2 + Math.random() * 5),
        0.4 + Math.random() * 0.3,
        0.4,
        SPARK,
        -9
      );
    }
  }

  update(dt) {
    this._t += dt;
    updateSystem(this.smoke, dt, 0.4);
    updateSystem(this.spark, dt, -9);
  }

  dispose() {
    for (const sys of [this.smoke, this.spark]) {
      this.scene.remove(sys.points);
      sys.geometry.dispose();
      sys.material.dispose();
    }
  }
}