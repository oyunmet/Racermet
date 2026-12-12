import * as THREE from "three";
import { scatterPaddock, scatterVillage } from "./buildings";
import { addTrackDetail } from "./trackDetail";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCurve(def) {
  const pts = [];
  const n = 12;
  const [a, b, c] = def.harmonics;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const r = def.base * (1 + a * Math.sin(3 * t) + b * Math.cos(2 * t) + c * Math.sin(5 * t));
    pts.push(
      new THREE.Vector3(
        Math.cos(t) * r * def.stretch[0],
        0,
        Math.sin(t) * r * def.stretch[1]
      )
    );
  }
  return new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.5);
}

export function sampleTrack(curve, count = 720) {
  const pts = curve.getSpacedPoints(count);
  const samples = [];
  let dist = 0;
  for (let i = 0; i < count; i++) {
    const p = pts[i];
    const prev = pts[(i - 1 + count) % count];
    const next = pts[(i + 1) % count];
    const tangent = next.clone().sub(prev).normalize();
    const right = new THREE.Vector3(-tangent.z, 0, tangent.x);
    samples.push({ pos: p.clone(), tangent, right, dist });
    dist += p.distanceTo(next);
  }
  return { samples, total: dist };
}

function ribbonGeometry(samples, a, b, y, vScale = 8) {
  const n = samples.length;
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i < n; i++) {
    const s = samples[i];
    const pa = s.pos.clone().addScaledVector(s.right, a);
    const pb = s.pos.clone().addScaledVector(s.right, b);
    pos.push(pa.x, y, pa.z, pb.x, y, pb.z);
    nor.push(0, 1, 0, 0, 1, 0);
    const v = s.dist / vScale;
    uv.push(0, v, Math.abs(b - a) / vScale, v);
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    idx.push(i * 2, j * 2, i * 2 + 1, i * 2 + 1, j * 2, j * 2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function kerbGeometry(samples, inner, outer, y) {
  const n = samples.length;
  const pos = [];
  const col = [];
  const nor = [];
  const idx = [];
  const red = new THREE.Color("#c8382c");
  const white = new THREE.Color("#e8e6e2");
  for (let i = 0; i < n; i++) {
    const s = samples[i];
    const pa = s.pos.clone().addScaledVector(s.right, inner);
    const pb = s.pos.clone().addScaledVector(s.right, outer);
    pos.push(pa.x, y, pa.z, pb.x, y, pb.z);
    nor.push(0, 1, 0, 0, 1, 0);
    const c = Math.floor(i / 6) % 2 === 0 ? red : white;
    col.push(c.r, c.g, c.b, c.r, c.g, c.b);
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    idx.push(i * 2, j * 2, i * 2 + 1, i * 2 + 1, j * 2, j * 2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function dashGeometry(samples, y) {
  const n = samples.length;
  const pos = [];
  const nor = [];
  const idx = [];
  let quad = 0;
  const half = 0.14;
  const step = 14;
  const len = 6;
  for (let i = 0; i < n; i += step) {
    for (let k = 0; k < 2; k++) {
      const s = samples[(i + k * len) % n];
      const pa = s.pos.clone().addScaledVector(s.right, -half);
      const pb = s.pos.clone().addScaledVector(s.right, half);
      pos.push(pa.x, y, pa.z, pb.x, y, pb.z);
      nor.push(0, 1, 0, 0, 1, 0);
    }
    const b = quad * 4;
    idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    quad += 1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

function asphaltTexture() {
  if (typeof document === "undefined") return null;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#3a3d41";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 5200; i++) {
    const g = 30 + Math.random() * 70;
    ctx.fillStyle = `rgba(${g},${g},${g + 6},0.55)`;
    const w = Math.random() > 0.9 ? 2 : 1;
    ctx.fillRect(Math.random() * size, Math.random() * size, w, w);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function checkerTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#f2f2f2" : "#151515";
      ctx.fillRect(x * 8, y * 8, 8, 8);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addPropInstances(group, samples, halfWidth, spec, rng, density) {
  for (const item of spec) {
    const count = Math.max(2, Math.round(item.count * density));
    const mesh = new THREE.InstancedMesh(item.geometry, item.material, count);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const s = samples[Math.floor(rng() * samples.length)];
      const side = rng() > 0.5 ? 1 : -1;
      const offset = halfWidth + 9 + rng() * item.spread;
      const sx = item.min[0] + rng() * (item.max[0] - item.min[0]);
      const sy = item.min[1] + rng() * (item.max[1] - item.min[1]);
      const sz = item.min[2] + rng() * (item.max[2] - item.min[2]);
      dummy.position.copy(s.pos).addScaledVector(s.right, offset * side);
      dummy.position.y = sy * 0.5 - 0.05;
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
  }
}

function propSpec(themeKey) {
  const specs = {
    city: [
      { geometry: new THREE.BoxGeometry(1, 1, 1), material: new THREE.MeshStandardMaterial({ color: "#d8cfbe", roughness: 0.9 }), count: 26, min: [5, 4, 5], max: [10, 13, 9], spread: 78 },
      { geometry: new THREE.CylinderGeometry(0.34, 0.44, 1, 8), material: new THREE.MeshStandardMaterial({ color: "#e9e3d6", roughness: 0.85 }), count: 7, min: [1, 12, 1], max: [1.4, 22, 1.4], spread: 90 },
      { geometry: new THREE.ConeGeometry(0.55, 1, 7), material: new THREE.MeshStandardMaterial({ color: "#22402c", roughness: 1 }), count: 44, min: [2.4, 8, 2.4], max: [4, 15, 4], spread: 60 },
    ],
    fairy: [
      { geometry: new THREE.CylinderGeometry(0.34, 1, 1, 7), material: new THREE.MeshStandardMaterial({ color: "#c9a488", roughness: 0.95 }), count: 46, min: [4, 9, 4], max: [8, 20, 8], spread: 74 },
      { geometry: new THREE.ConeGeometry(0.9, 1, 7), material: new THREE.MeshStandardMaterial({ color: "#b08f6f", roughness: 0.95 }), count: 22, min: [3, 3, 3], max: [5, 6, 5], spread: 80 },
    ],
    forest: [
      { geometry: new THREE.CylinderGeometry(0.12, 0.2, 1, 6), material: new THREE.MeshStandardMaterial({ color: "#4a3524", roughness: 1 }), count: 80, min: [1, 3, 1], max: [1.4, 5, 1.4], spread: 70 },
      { geometry: new THREE.ConeGeometry(0.9, 1, 7), material: new THREE.MeshStandardMaterial({ color: "#1e3d2b", roughness: 1 }), count: 80, min: [4, 10, 4], max: [7, 18, 7], spread: 70 },
      { geometry: new THREE.BoxGeometry(1, 1, 1), material: new THREE.MeshStandardMaterial({ color: "#6b5340", roughness: 0.95 }), count: 10, min: [5, 4, 6], max: [8, 7, 9], spread: 84 },
    ],
    olive: [
      { geometry: new THREE.CylinderGeometry(0.14, 0.22, 1, 6), material: new THREE.MeshStandardMaterial({ color: "#5b4a35", roughness: 1 }), count: 60, min: [1, 2.5, 1], max: [1.6, 4, 1.6], spread: 64 },
      { geometry: new THREE.IcosahedronGeometry(0.7, 0), material: new THREE.MeshStandardMaterial({ color: "#5f7346", roughness: 1, flatShading: true }), count: 60, min: [3.4, 3, 3.4], max: [5.4, 5, 5.4], spread: 64 },
      { geometry: new THREE.BoxGeometry(1, 1, 1), material: new THREE.MeshStandardMaterial({ color: "#eef0ea", roughness: 0.9 }), count: 12, min: [4, 3.5, 4], max: [7, 6, 7], spread: 82 },
    ],
    snow: [
      { geometry: new THREE.ConeGeometry(0.85, 1, 7), material: new THREE.MeshStandardMaterial({ color: "#dbe6ee", roughness: 1 }), count: 70, min: [4, 10, 4], max: [7, 19, 7], spread: 68 },
      { geometry: new THREE.IcosahedronGeometry(0.7, 0), material: new THREE.MeshStandardMaterial({ color: "#94a2b0", roughness: 0.9, flatShading: true }), count: 34, min: [3, 2, 3], max: [7, 5, 7], spread: 72 },
    ],
  };
  return specs[themeKey] || specs.city;
}

function buildRamp(def, samples, group) {
  const n = samples.length;
  const idx = Math.floor((def.s % 1) * n);
  const base = samples[idx];
  const start = base.pos.clone().addScaledVector(base.tangent, -def.length * 0.5);

  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(def.length, 0);
  shape.lineTo(def.length, def.height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: def.width,
    bevelEnabled: false,
    steps: 1,
  });
  geo.translate(0, 0, -def.width / 2);
  geo.rotateY(-Math.PI / 2);

  const mat = new THREE.MeshStandardMaterial({ color: "#4a4f56", roughness: 0.55, metalness: 0.6 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(start);
  mesh.rotation.y = Math.atan2(base.tangent.x, base.tangent.z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  const stripMat = new THREE.MeshStandardMaterial({ color: "#e5b02c", roughness: 0.5, metalness: 0.4 });
  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.12, def.length),
      stripMat
    );
    strip.position.set((side * def.width) / 2, def.height * 0.5, def.length * 0.5);
    strip.rotation.x = -Math.atan2(def.height, def.length);
    mesh.add(strip);
  }

  return {
    start,
    dir: base.tangent.clone(),
    right: base.right.clone(),
    length: def.length,
    width: def.width,
    height: def.height,
  };
}

export function buildTrack(def, quality) {
  const density = quality?.props ?? 1;
  const group = new THREE.Group();
  const curve = makeCurve(def);
  const { samples, total } = sampleTrack(curve);
  const count = samples.length;
  const halfWidth = def.halfWidth || 8.5;
  const theme = def.themeColors;

  const asphalt = asphaltTexture();
  if (asphalt) {
    asphalt.wrapS = THREE.RepeatWrapping;
    asphalt.wrapT = THREE.RepeatWrapping;
  }
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphalt,
    bumpMap: asphalt,
    bumpScale: theme.wet ? 0.1 : 0.3,
    roughnessMap: asphalt,
    color: theme.road,
    roughness: theme.wet ? 0.26 : 0.74,
    metalness: 0.04,
    envMapIntensity: theme.wet ? 1.6 : 0.7,
    side: THREE.DoubleSide,
  });

  const road = new THREE.Mesh(ribbonGeometry(samples, -halfWidth, halfWidth, 0.02, 7), roadMat);
  road.receiveShadow = true;
  group.add(road);

  const lineMat = new THREE.MeshStandardMaterial({
    color: "#e9ecef",
    roughness: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    side: THREE.DoubleSide,
  });
  group.add(new THREE.Mesh(ribbonGeometry(samples, halfWidth - 0.7, halfWidth - 0.42, 0.035), lineMat));
  group.add(new THREE.Mesh(ribbonGeometry(samples, -halfWidth + 0.42, -halfWidth + 0.7, 0.035), lineMat));

  const dashMat = new THREE.MeshStandardMaterial({
    color: "#dfe4e8",
    roughness: 0.7,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    side: THREE.DoubleSide,
  });
  group.add(new THREE.Mesh(dashGeometry(samples, 0.04), dashMat));

  const kerbMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.75,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  group.add(new THREE.Mesh(kerbGeometry(samples, halfWidth - 1.4, halfWidth - 0.05, 0.06), kerbMat));
  group.add(new THREE.Mesh(kerbGeometry(samples, -halfWidth + 0.05, -halfWidth + 1.4, 0.06), kerbMat));

  // Bariyerler
  const barrierGeo = new THREE.BoxGeometry(0.5, 1.0, 6.2);
  const barrierMat = new THREE.MeshStandardMaterial({
    color: theme.barrier,
    roughness: 0.6,
    metalness: 0.25,
  });
  const step = 8;
  const perSide = Math.ceil(count / step);
  const barriers = new THREE.InstancedMesh(barrierGeo, barrierMat, perSide * 2);
  const dummy = new THREE.Object3D();
  let bi = 0;
  for (let i = 0; i < count; i += step) {
    const s = samples[i];
    for (const side of [-1, 1]) {
      dummy.position.copy(s.pos).addScaledVector(s.right, (halfWidth + 1.5) * side);
      dummy.position.y = 0.5;
      dummy.rotation.set(0, Math.atan2(s.tangent.x, s.tangent.z), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      barriers.setMatrixAt(bi, dummy.matrix);
      bi += 1;
    }
  }
  barriers.instanceMatrix.needsUpdate = true;
  barriers.castShadow = true;
  group.add(barriers);

  // Zemin
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2800, 2800),
    new THREE.MeshStandardMaterial({ color: theme.ground, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  group.add(ground);

  // Uzak dağ silüeti
  const rng = mulberry32(def.seed || 1);
  const mountainMat = new THREE.MeshStandardMaterial({
    color: theme.mountain,
    roughness: 1,
    flatShading: true,
  });
  const mountains = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5), mountainMat, 46);
  for (let i = 0; i < 46; i++) {
    const angle = (i / 46) * Math.PI * 2 + rng() * 0.1;
    const radius = 720 + rng() * 320;
    const h = 90 + rng() * 220;
    dummy.position.set(Math.cos(angle) * radius, h * 0.5 - 10, Math.sin(angle) * radius);
    dummy.rotation.set(0, rng() * Math.PI, 0);
    dummy.scale.set(140 + rng() * 130, h, 140 + rng() * 130);
    dummy.updateMatrix();
    mountains.setMatrixAt(i, dummy.matrix);
  }
  mountains.instanceMatrix.needsUpdate = true;
  group.add(mountains);

  // Viraj uyarı panoları: keskin virajların dış tarafına yerleştirilir.
  const chevronMarks = [];
  for (let i = 0; i < count; i += 6) {
    const a = samples[i];
    const b = samples[(i + 9) % count];
    const dot = a.tangent.dot(b.tangent);
    if (dot > 0.93) continue;
    const cross = a.tangent.x * b.tangent.z - a.tangent.z * b.tangent.x;
    chevronMarks.push({ s: a, side: cross > 0 ? -1 : 1, sharp: 1 - dot });
  }
  if (chevronMarks.length) {
    const chevronMat = new THREE.MeshStandardMaterial({
      color: "#e8c33a",
      emissive: new THREE.Color("#3a2f06"),
      roughness: 0.5,
      metalness: 0.15,
    });
    const chevrons = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2.4, 0.8, 0.12),
      chevronMat,
      chevronMarks.length
    );
    chevronMarks.forEach((m, i) => {
      dummy.position.copy(m.s.pos).addScaledVector(m.s.right, (halfWidth + 1.9) * m.side);
      dummy.position.y = 0.9;
      dummy.rotation.set(0, Math.atan2(m.s.tangent.x, m.s.tangent.z), 0);
      dummy.scale.set(1, 1 + m.sharp * 1.8, 1);
      dummy.updateMatrix();
      chevrons.setMatrixAt(i, dummy.matrix);
    });
    chevrons.instanceMatrix.needsUpdate = true;
    chevrons.castShadow = true;
    group.add(chevrons);
  }

  // Çevre nesneleri
  addPropInstances(group, samples, halfWidth, propSpec(theme.props), rng, density);

  // GLB köy yerleşimi (Kenney CC0 evler ve ağaçlar) — yüklenince sahneye eklenir
  scatterVillage(group, samples, halfWidth, rng);
  // Padok: çadırlar, takım kamyonları, motosiklet ve seyirci figürleri
  scatterPaddock(group, samples, halfWidth, rng);

  // Başlangıç çizgisi
  const checker = checkerTexture();
  if (checker) {
    checker.repeat.set(6, 1);
    const start = samples[0];
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(halfWidth * 2, 3),
      new THREE.MeshStandardMaterial({ map: checker, roughness: 0.7 })
    );
    line.rotation.x = -Math.PI / 2;
    line.rotation.z = -Math.atan2(start.tangent.x, start.tangent.z);
    line.position.copy(start.pos);
    line.position.y = 0.05;
    group.add(line);
  }

  const ramps = (def.ramps || []).map((r) => buildRamp(r, samples, group));

  // Yarış detay katmanı: kerb, lastik duvarı, pano, tribün, kule, görevli, tabela
  addTrackDetail(group, { samples, halfWidth, theme, rng, quality: density });

  return { group, samples, count, total, halfWidth, ramps };
}