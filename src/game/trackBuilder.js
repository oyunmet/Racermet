import * as THREE from "three";

const SEGMENTS = 720;

function loop(R, harmonics, count = 18) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const r =
      R *
      (1 +
        harmonics.reduce((acc, [amp, freq, phase]) => acc + amp * Math.sin(freq * t + phase), 0));
    pts.push([Math.cos(t) * r, Math.sin(t) * r]);
  }
  return pts;
}

function makeRoadTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#2b313c";
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 3200; i++) {
    const g = 18 + Math.random() * 46;
    ctx.fillStyle = `rgba(${g},${g},${g + 6},${Math.random() * 0.4})`;
    ctx.fillRect(Math.random() * 128, Math.random() * 256, 2, 2);
  }
  ctx.fillStyle = "rgba(238,240,246,0.8)";
  ctx.fillRect(4, 0, 3, 256);
  ctx.fillRect(121, 0, 3, 256);
  ctx.fillStyle = "rgba(245,200,90,0.5)";
  ctx.fillRect(62, 24, 4, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makeWindowTexture(base, lit) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 64, 128);
  for (let y = 6; y < 124; y += 12) {
    for (let x = 6; x < 60; x += 12) {
      const on = Math.random() > 0.42;
      ctx.fillStyle = on ? lit : "rgba(255,255,255,0.05)";
      ctx.fillRect(x, y, 7, 6);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeFacadeTexture(theme) {
  const pal =
    theme === "night"
      ? { wall: "#3d4659", trim: "#2a3243", glass: "#ffe3a8", door: "#1d2433", lit: true }
      : theme === "sunset"
        ? { wall: "#efe1cd", trim: "#d9c4a7", glass: "#7d6b58", door: "#8d5a3e", lit: false }
        : { wall: "#f7f2e7", trim: "#e3d9c7", glass: "#6d8798", door: "#8a6a4a", lit: false };
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = pal.wall;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = pal.trim;
  ctx.fillRect(0, 110, 128, 18);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const x = 15 + col * 58;
      const y = 14 + row * 42;
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.fillRect(x - 3, y - 3, 42, 34);
      ctx.fillStyle = pal.glass;
      ctx.fillRect(x, y, 36, 28);
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(x + 17, y, 2, 28);
      ctx.fillRect(x, y + 13, 36, 2);
      if (pal.lit) {
        ctx.fillStyle = "rgba(255,214,140,0.35)";
        ctx.fillRect(x, y, 36, 28);
      }
    }
  }
  ctx.fillStyle = pal.door;
  ctx.fillRect(52, 90, 24, 28);
  ctx.fillStyle = "rgba(255,255,255,0.32)";
  ctx.fillRect(52, 90, 24, 3);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function instanced(parent, geometry, material, transforms) {
  if (!transforms.length) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  transforms.forEach((t, i) => {
    pos.set(t.x, t.y || 0, t.z);
    q.setFromAxisAngle(up, t.rot || 0);
    scl.set(t.sx || 1, t.sy || 1, t.sz || 1);
    m.compose(pos, q, scl);
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  return mesh;
}

function makeSky(top, bottom) {
  const geo = new THREE.SphereGeometry(4000, 24, 16);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(top) },
      bottomColor: { value: new THREE.Color(bottom) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vPos;
      void main() {
        float h = normalize(vPos).y;
        float t = pow(clamp(h * 0.5 + 0.5, 0.0, 1.0), 1.15);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -1;
  return mesh;
}

function makeGlowTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.22, "rgba(255,255,255,0.5)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function buildTrack(def, quality = "medium") {
  const v3 = def.points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(v3, true, "catmullrom", 0.5);
  const length = curve.getLength();
  const N = SEGMENTS;
  const pts = curve.getSpacedPoints(N).slice(0, N);
  const ds = length / N;
  const halfWidth = def.width / 2;

  const tang = [];
  const right = [];
  for (let i = 0; i < N; i++) {
    const a = pts[(i - 1 + N) % N];
    const b = pts[(i + 1) % N];
    const tx = b.x - a.x;
    const tz = b.z - a.z;
    const len = Math.hypot(tx, tz) || 1;
    tang.push({ x: tx / len, z: tz / len });
    right.push({ x: -tz / len, z: tx / len });
  }
  const curv = [];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const cross = tang[i].x * tang[j].z - tang[i].z * tang[j].x;
    curv.push(cross / ds);
  }

  const sampleAt = (s) => {
    const t = ((s % length) + length) % length;
    const f = t / ds;
    const i = Math.floor(f) % N;
    const j = (i + 1) % N;
    const a = f - Math.floor(f);
    const p0 = pts[i];
    const p1 = pts[j];
    let tx = tang[i].x + (tang[j].x - tang[i].x) * a;
    let tz = tang[i].z + (tang[j].z - tang[i].z) * a;
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl;
    tz /= tl;
    return {
      x: p0.x + (p1.x - p0.x) * a,
      z: p0.z + (p1.z - p0.z) * a,
      tx,
      tz,
      rx: -tz,
      rz: tx,
      curv: curv[i],
    };
  };

  const group = new THREE.Group();
  const roadTex = makeRoadTexture();

  // ---------- road surface ----------
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= N; i++) {
    const k = i % N;
    const p = pts[k];
    const r = right[k];
    const d = i * ds;
    pos.push(p.x + r.x * halfWidth, 0, p.z + r.z * halfWidth);
    pos.push(p.x - r.x * halfWidth, 0, p.z - r.z * halfWidth);
    uv.push(0, d / 8, 1, d / 8);
    if (i < N) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  roadGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  roadGeo.setIndex(idx);
  roadGeo.computeVertexNormals();
  const roadMat = new THREE.MeshLambertMaterial({
    map: roadTex,
    side: THREE.DoubleSide,
    color: 0xffffff,
  });
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.frustumCulled = false;
  group.add(road);

  // ---------- shoulders ----------
  const shoulderMat = new THREE.MeshLambertMaterial({
    color: def.theme === "day" ? 0x7f9357 : def.theme === "sunset" ? 0x8a6242 : 0x39424f,
    side: THREE.DoubleSide,
  });
  for (const side of [-1, 1]) {
    const p2 = [];
    const u2 = [];
    const i2 = [];
    for (let i = 0; i <= N; i++) {
      const k = i % N;
      const p = pts[k];
      const r = right[k];
      const inner = side * halfWidth;
      const outer = side * (halfWidth + 7);
      p2.push(p.x + r.x * inner, -0.06, p.z + r.z * inner);
      p2.push(p.x + r.x * outer, -0.06, p.z + r.z * outer);
      u2.push(0, i * ds / 12, 1, i * ds / 12);
      if (i < N) {
        const a = i * 2;
        i2.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute("position", new THREE.Float32BufferAttribute(p2, 3));
    g2.setAttribute("uv", new THREE.Float32BufferAttribute(u2, 2));
    g2.setIndex(i2);
    g2.computeVertexNormals();
    const m2 = new THREE.Mesh(g2, shoulderMat);
    m2.frustumCulled = false;
    group.add(m2);
  }

  // ---------- barriers ----------
  const wallColors = {
    night: { wall: 0x1b2030, glow: 0xff3d7f },
    sunset: { wall: 0x3a2a2a, glow: 0xffb066 },
    day: { wall: 0x2a3540, glow: 0x2de1c2 },
  };
  const wc = wallColors[def.theme] || wallColors.day;
  const wallMat = new THREE.MeshLambertMaterial({ color: wc.wall, side: THREE.DoubleSide });
  const glowMat = new THREE.MeshBasicMaterial({ color: wc.glow, side: THREE.DoubleSide });
  const wallH = 1.25;

  for (const side of [-1, 1]) {
    const wp = [];
    const wi = [];
    const gp = [];
    const gi = [];
    for (let i = 0; i <= N; i++) {
      const k = i % N;
      const p = pts[k];
      const r = right[k];
      const lat = side * (halfWidth + 0.5);
      const x = p.x + r.x * lat;
      const z = p.z + r.z * lat;
      wp.push(x, 0, z, x, wallH, z);
      gp.push(x, wallH, z, x, wallH + 0.16, z);
      if (i < N) {
        const a = i * 2;
        wi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        gi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3));
    wg.setIndex(wi);
    wg.computeVertexNormals();
    const wall = new THREE.Mesh(wg, wallMat);
    wall.frustumCulled = false;
    group.add(wall);

    const gg = new THREE.BufferGeometry();
    gg.setAttribute("position", new THREE.Float32BufferAttribute(gp, 3));
    gg.setIndex(gi);
    gg.computeVertexNormals();
    const glow = new THREE.Mesh(gg, glowMat);
    glow.frustumCulled = false;
    group.add(glow);
  }

const ramps = (def.ramps || []).map((frac, i) => {
 const s0 = frac * length;
 const len = 22;
 const height = 3.2;
 return {
 s0,
 s1: s0 + len,
 length: len,
 height,
 slope: (height / len) * 1.5,
 launchBoost: def.rampBoost || 1.15,
 id: i,
 };
 });


  for (const ramp of ramps) {
    const segs = 8;
    const p2 = [];
    const u2 = [];
    const i2 = [];
    for (let i = 0; i <= segs; i++) {
      const s = ramp.s0 + (ramp.s1 - ramp.s0) * (i / segs);
      const smp = sampleAt(s);
      const y = ramp.height * Math.pow(i / segs, 1.5);
      p2.push(smp.x + smp.rx * halfWidth, y, smp.z + smp.rz * halfWidth);
      p2.push(smp.x - smp.rx * halfWidth, y, smp.z - smp.rz * halfWidth);
      u2.push(0, i * 0.4, 1, i * 0.4);
      if (i < segs) {
        const a = i * 2;
        i2.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const base = (segs + 1) * 2;
    const end = sampleAt(ramp.s1);
    p2.push(end.x + end.rx * halfWidth, ramp.height, end.z + end.rz * halfWidth);
    p2.push(end.x - end.rx * halfWidth, ramp.height, end.z - end.rz * halfWidth);
    p2.push(end.x + end.rx * halfWidth, 0, end.z + end.rz * halfWidth);
    p2.push(end.x - end.rx * halfWidth, 0, end.z - end.rz * halfWidth);
    u2.push(0, 0, 1, 0, 0, 1, 1, 1);
    i2.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p2, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(u2, 2));
    g.setIndex(i2);
    g.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({
      color: def.theme === "night" ? 0x2b3040 : 0x9a7a52,
      side: THREE.DoubleSide,
      emissive: def.theme === "night" ? 0x120a1a : 0x000000,
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    group.add(mesh);
  }

  // ---------- start gate ----------
  {
    const smp = sampleAt(0);
    const gate = new THREE.Group();
    const pillarMat = new THREE.MeshLambertMaterial({ color: 0x1a1e28 });
    const pillarGeo = new THREE.BoxGeometry(0.9, 8, 0.9);
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(side * (halfWidth + 1.4), 4, 0);
      gate.add(pillar);
    }
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry((halfWidth + 1.9) * 2, 1.6, 1.2),
      new THREE.MeshLambertMaterial({ color: 0x101319 })
    );
    beam.position.y = 8;
    gate.add(beam);
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry((halfWidth + 1.9) * 2, 0.35, 1.4),
      new THREE.MeshBasicMaterial({ color: def.accent })
    );
    strip.position.y = 7.1;
    gate.add(strip);
    gate.position.set(smp.x, 0, smp.z);
    gate.rotation.y = Math.atan2(smp.tx, smp.tz);
    group.add(gate);
  }

  // ---------- ground ----------
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(2600, 48),
    new THREE.MeshLambertMaterial({ color: def.groundColor })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.35;
  group.add(ground);

  if (def.theme === "day") {
    const sea = new THREE.Mesh(
      new THREE.RingGeometry(420, 2400, 64),
      new THREE.MeshLambertMaterial({ color: 0x1f6f9c, emissive: 0x06253a })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -1.2;
    group.add(sea);
  }

  // ---------- sky, sun & stars ----------
  group.add(makeSky(def.fog.color, def.sky.bottom));

  {
    const sun = def.sun || { color: 0xffe6b8, size: 40, pos: [700, 360, -520] };
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeGlowTexture(),
        color: sun.color,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      })
    );
    halo.scale.setScalar(sun.size * 6);
    halo.position.set(...sun.pos);
    group.add(halo);

    const disc = new THREE.Mesh(
      new THREE.SphereGeometry(sun.size, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })
    );
    disc.position.set(...sun.pos);
    group.add(disc);
  }

  if (def.theme === "night") {
    const starPos = [];
    for (let i = 0; i < 700; i++) {
      const r = 2200;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.random() * Math.PI * 0.42;
      starPos.push(
        Math.cos(th) * Math.cos(ph) * r,
        Math.sin(ph) * r + 100,
        Math.sin(th) * Math.cos(ph) * r
      );
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      sg,
      new THREE.PointsMaterial({ color: 0xbfd4ff, size: 6, sizeAttenuation: true, transparent: true, opacity: 0.85 })
    );
    stars.frustumCulled = false;
    group.add(stars);
  }

  // ---------- lights ----------
  group.add(new THREE.AmbientLight(def.lights.ambient.color, def.lights.ambient.intensity));
  group.add(
    new THREE.HemisphereLight(def.lights.hemi.sky, def.lights.hemi.ground, def.lights.hemi.intensity)
  );
  const dir = new THREE.DirectionalLight(def.lights.dir.color, def.lights.dir.intensity);
  dir.position.set(...def.lights.dir.pos);
  group.add(dir);

  // ---------- decorations ----------
  const density = quality === "low" ? 0.8 : quality === "high" ? 2 : 1.3;
  const step = 22 / density;
  const deco = {
    building: [],
    pole: [],
    tree: [],
    olive: [],
    rock: [],
    chimney: [],
    house: [],
    sign: [],
    mountain: [],
  };

  for (let s = 0; s < length; s += step) {
    for (const side of [-1, 1]) {
      const smp = sampleAt(s + Math.random() * step);
      const lat = side * (halfWidth + 10 + Math.random() * 32);
      const x = smp.x + smp.rx * lat;
      const z = smp.z + smp.rz * lat;
      const rot = Math.random() * Math.PI * 2;
      const rnd = Math.random();

      if (def.theme === "night") {
        if (rnd < 0.26) {
          const h = 16 + Math.random() * 40;
          deco.building.push({ x, z, rot, sx: 9 + Math.random() * 9, sy: h, sz: 9 + Math.random() * 9, y: h / 2 });
        } else if (rnd < 0.5) {
          deco.house.push({ x, z, rot, sx: 6 + Math.random() * 6, sy: 5 + Math.random() * 4, sz: 6 + Math.random() * 6 });
        } else if (rnd < 0.7) {
          deco.tree.push({ x, z, rot, sx: 1.1, sy: 1.1, sz: 1.1 });
        } else if (rnd < 0.87) {
          deco.pole.push({ x, z, rot, sx: 1, sy: 1, sz: 1 });
        } else {
          deco.sign.push({ x, z, rot, sx: 1, sy: 1, sz: 1 });
        }
      } else if (def.theme === "sunset") {
        if (rnd < 0.3) {
          const h = 14 + Math.random() * 22;
          deco.chimney.push({ x, z, rot, sx: 1 + Math.random() * 0.5, sy: h / 14, sz: 1 + Math.random() * 0.5 });
        } else if (rnd < 0.48) {
          deco.rock.push({ x, z, rot, sx: 2 + Math.random() * 4, sy: 1.6 + Math.random() * 3, sz: 2 + Math.random() * 4 });
        } else if (rnd < 0.66) {
          deco.house.push({ x, z, rot, sx: 6 + Math.random() * 5, sy: 4 + Math.random() * 3, sz: 6 + Math.random() * 5 });
        } else if (rnd < 0.84) {
          deco.tree.push({ x, z, rot, sx: 0.9, sy: 0.9, sz: 0.9 });
        } else {
          deco.sign.push({ x, z, rot, sx: 1, sy: 1, sz: 1 });
        }
      } else {
        if (rnd < 0.3) {
          deco.olive.push({ x, z, rot, sx: 1 + Math.random() * 0.4, sy: 1 + Math.random() * 0.4, sz: 1 + Math.random() * 0.4 });
        } else if (rnd < 0.48) {
          deco.house.push({ x, z, rot, sx: 6 + Math.random() * 5, sy: 4 + Math.random() * 3, sz: 6 + Math.random() * 5 });
        } else if (rnd < 0.64) {
          deco.rock.push({ x, z, rot, sx: 1.5 + Math.random() * 2.5, sy: 1.2 + Math.random() * 2, sz: 1.5 + Math.random() * 2.5 });
        } else if (rnd < 0.82) {
          deco.pole.push({ x, z, rot, sx: 1, sy: 1, sz: 1 });
        } else {
          deco.sign.push({ x, z, rot, sx: 1, sy: 1, sz: 1 });
        }
      }
    }
  }

  // ikinci sıra: uzakta ev ve binalar
  for (let s = 0; s < length; s += step * 2.2) {
    const smp = sampleAt(s);
    for (const side of [-1, 1]) {
      const lat = side * (halfWidth + 55 + Math.random() * 95);
      const x = smp.x + smp.rx * lat;
      const z = smp.z + smp.rz * lat;
      const rot = Math.random() * Math.PI * 2;
      if (def.theme === "night" && Math.random() < 0.5) {
        const h = 18 + Math.random() * 30;
        deco.building.push({ x, z, rot, sx: 10 + Math.random() * 10, sy: h, sz: 10 + Math.random() * 10, y: h / 2 });
      } else {
        deco.house.push({ x, z, rot, sx: 8 + Math.random() * 8, sy: 6 + Math.random() * 5, sz: 8 + Math.random() * 8 });
      }
    }
  }

  // ufuk dağları
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + Math.random() * 0.12;
    const r = 900 + Math.random() * 700;
    const h = 140 + Math.random() * 240;
    deco.mountain.push({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      rot: Math.random() * Math.PI,
      sx: 180 + Math.random() * 220,
      sy: h,
      sz: 180 + Math.random() * 220,
    });
  }

  if (def.theme === "night") {
    const winTex = makeWindowTexture("#0d1220", "#ffd9a0");
    const bMat = new THREE.MeshLambertMaterial({
      map: winTex,
      emissive: 0xffffff,
      emissiveMap: winTex,
      emissiveIntensity: 0.75,
      color: 0x8a93a8,
    });
    instanced(group, new THREE.BoxGeometry(1, 1, 1), bMat, deco.building);
  }

  if (deco.chimney.length) {
    const cMat = new THREE.MeshLambertMaterial({ color: 0xb07856 });
    const cGeo = new THREE.CylinderGeometry(1.7, 3.1, 14, 8);
    instanced(group, cGeo, cMat, deco.chimney.map((t) => ({ ...t, y: (14 * t.sy) / 2 })));
    const capMat = new THREE.MeshLambertMaterial({ color: 0x8d5a3e });
    instanced(
      group,
      new THREE.ConeGeometry(2.2, 4, 8),
      capMat,
      deco.chimney.map((t) => ({ ...t, y: 14 * t.sy + 1.4, sx: t.sx, sz: t.sz }))
    );
  }

  if (deco.rock.length) {
    const rMat = new THREE.MeshLambertMaterial({ color: def.theme === "sunset" ? 0xa86b48 : 0x8b8b7a });
    instanced(group, new THREE.DodecahedronGeometry(1, 0), rMat, deco.rock);
  }

  if (deco.tree.length || deco.olive.length) {
    const all = [...deco.tree, ...deco.olive];
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x4a3524 });
    instanced(
      group,
      new THREE.CylinderGeometry(0.32, 0.45, 3, 6),
      trunkMat,
      all.map((t) => ({ ...t, y: 1.5 }))
    );
    const leafColor =
      def.theme === "day" ? 0x6f8f4a : def.theme === "sunset" ? 0x5b7a44 : 0x46664f;
    const leafMat = new THREE.MeshLambertMaterial({ color: leafColor });
    instanced(
      group,
      new THREE.ConeGeometry(2.4, 6, 7),
      leafMat,
      all.map((t) => ({ ...t, y: 5.4, sx: t.sx, sy: t.sy, sz: t.sz }))
    );
  }

  if (deco.house.length) {
    const facade = makeFacadeTexture(def.theme);
    facade.wrapS = THREE.RepeatWrapping;
    facade.wrapT = THREE.RepeatWrapping;
    const hMat = new THREE.MeshLambertMaterial({
      map: facade,
      emissive: def.theme === "night" ? 0xffffff : 0x000000,
      emissiveMap: def.theme === "night" ? facade : null,
      emissiveIntensity: 0.3,
    });
    instanced(
      group,
      new THREE.BoxGeometry(1, 1, 1),
      hMat,
      deco.house.map((t) => ({ ...t, y: t.sy / 2 }))
    );
    const roofMat = new THREE.MeshLambertMaterial({
      color: def.theme === "night" ? 0x7a3a44 : def.theme === "sunset" ? 0xb85a4a : 0xd4683f,
    });
    instanced(
      group,
      new THREE.ConeGeometry(1, 1, 4),
      roofMat,
      deco.house.map((t) => ({
        x: t.x,
        z: t.z,
        rot: t.rot + Math.PI / 4,
        sx: t.sx * 0.76,
        sy: t.sy * 0.6,
        sz: t.sz * 0.76,
        y: t.sy + t.sy * 0.3,
      }))
    );
    const chimneyMat = new THREE.MeshLambertMaterial({
      color: def.theme === "sunset" ? 0xa9694a : 0xd9d2c6,
    });
    instanced(
      group,
      new THREE.BoxGeometry(1, 1, 1),
      chimneyMat,
      deco.house
        .filter((_, i) => i % 3 === 0)
        .map((t) => ({
          x: t.x + t.sx * 0.24,
          z: t.z - t.sz * 0.18,
          rot: t.rot,
          sx: Math.max(0.7, t.sx * 0.1),
          sy: t.sy * 0.36,
          sz: Math.max(0.7, t.sz * 0.1),
          y: t.sy + t.sy * 0.42,
        }))
    );
  }

  if (deco.pole.length) {
    const poleMat = new THREE.MeshLambertMaterial({ color: 0x2a2f3a });
    instanced(
      group,
      new THREE.CylinderGeometry(0.16, 0.22, 9, 5),
      poleMat,
      deco.pole.map((t) => ({ ...t, y: 4.5 }))
    );
    const lampMat = new THREE.MeshBasicMaterial({ color: def.theme === "night" ? 0xffe0a0 : 0xfff6dd });
    instanced(
      group,
      new THREE.BoxGeometry(1.1, 0.28, 0.5),
      lampMat,
      deco.pole.map((t) => ({ ...t, y: 9.1 }))
    );
  }

  if (def.theme === "sunset") {
    const balloonMat = new THREE.MeshLambertMaterial({ color: 0xff8a5c, emissive: 0x552010 });
    const balloonPos = [];
    for (let i = 0; i < 8; i++) {
      const s = (i / 8) * length + 30;
      const smp = sampleAt(s);
      balloonPos.push({
        x: smp.x + smp.rx * (60 + Math.random() * 120),
        y: 45 + Math.random() * 55,
        z: smp.z + smp.rz * (60 + Math.random() * 120),
        sx: 4,
        sy: 5,
        sz: 4,
      });
    }
    instanced(group, new THREE.SphereGeometry(1, 10, 8), balloonMat, balloonPos);
  }

  if (deco.mountain.length) {
    const mColor =
      def.theme === "night" ? 0x5d7196 : def.theme === "sunset" ? 0xc48f6b : 0xa7bb8f;
    const mMat = new THREE.MeshLambertMaterial({ color: mColor });
    instanced(
      group,
      new THREE.ConeGeometry(1, 1, 7),
      mMat,
      deco.mountain.map((t) => ({ ...t, y: t.sy / 2 - 30 }))
    );
  }

  if (deco.sign.length) {
    const postMat = new THREE.MeshLambertMaterial({ color: 0x3a4152 });
    instanced(
      group,
      new THREE.CylinderGeometry(0.14, 0.18, 3.4, 5),
      postMat,
      deco.sign.map((t) => ({ ...t, y: 1.7 }))
    );
    const panelMat = new THREE.MeshLambertMaterial({
      color: def.accent,
      emissive: def.accent,
      emissiveIntensity: 0.35,
    });
    instanced(
      group,
      new THREE.BoxGeometry(3.4, 1.5, 0.18),
      panelMat,
      deco.sign.map((t) => ({ ...t, y: 3.9 }))
    );
  }

  // grandstands near the start
  {
    const standMat = new THREE.MeshLambertMaterial({ color: 0x2b3140 });
    const seatMat = new THREE.MeshLambertMaterial({ color: def.accent, emissive: 0x120a14 });
    for (let i = 0; i < 4; i++) {
      const s = i < 2 ? -18 - i * 22 : 26 + (i - 2) * 22;
      const smp = sampleAt(s);
      const sgn = i % 2 === 0 ? 1 : -1;
      const lat = sgn * (halfWidth + 16);
      const stand = new THREE.Group();
      for (let t = 0; t < 3; t++) {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(26, 1.2, 3.4), standMat);
        tier.position.set(0, 0.6 + t * 1.2, t * 3);
        stand.add(tier);
        const seats = new THREE.Mesh(new THREE.BoxGeometry(24, 0.4, 1.6), seatMat);
        seats.position.set(0, 1.3 + t * 1.2, t * 3);
        stand.add(seats);
      }
      stand.position.set(smp.x + smp.rx * lat, 0, smp.z + smp.rz * lat);
      stand.rotation.y = Math.atan2(smp.tx, smp.tz) + (sgn > 0 ? Math.PI : 0);
      group.add(stand);
    }
  }

  // ---------- altınlar ----------
  const pickups = [];
  {
    const coinGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.13, 20);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xffc93c,
      metalness: 0.95,
      roughness: 0.2,
      emissive: 0x9a6a00,
      emissiveIntensity: 0.6,
      envMapIntensity: 1.5,
    });
    const perGroup = quality === "low" ? 3 : 4;
    const gap = quality === "low" ? 92 : 66;
    const clampLat = (v) => Math.max(-(halfWidth - 2.6), Math.min(halfWidth - 2.6, v));
    for (let s = 34; s < length - 24; s += gap) {
      const swing = Math.sin(s * 0.011) * (halfWidth - 5);
      for (let k = 0; k < perGroup; k++) {
        const cs = s + k * 5.5;
        const smp = sampleAt(cs);
        const lat = clampLat(swing + Math.sin(cs * 0.06) * 2.2);
        const mesh = new THREE.Mesh(coinGeo, coinMat);
        mesh.position.set(smp.x + smp.rx * lat, 1.2, smp.z + smp.rz * lat);
        group.add(mesh);
        pickups.push({ s: cs, lateral: lat, mesh, taken: false, phase: Math.random() * 6.28 });
      }
    }
  }

  // ---------- engeller ----------
  const hazards = [];
  {
    const coneGeo = new THREE.ConeGeometry(0.52, 1.3, 10);
    const barrelGeo = new THREE.CylinderGeometry(0.56, 0.56, 1.35, 12);
    const coneMat = new THREE.MeshLambertMaterial({ color: 0xff7a2f });
    const barrelMat = new THREE.MeshLambertMaterial({ color: 0xe0353f });
    const coneT = [];
    const barrelT = [];
    for (let s = 110; s < length - 60; s += 108) {
      const side = Math.random() > 0.5 ? 1 : -1;
      const lat = side * (halfWidth - 2.4 - Math.random() * 1.8);
      const smp = sampleAt(s);
      const isCone = Math.random() > 0.45;
      const t = {
        x: smp.x + smp.rx * lat,
        z: smp.z + smp.rz * lat,
        rot: Math.random() * 6.28,
        sx: 1,
        sy: 1,
        sz: 1,
        y: isCone ? 0.65 : 0.68,
      };
      (isCone ? coneT : barrelT).push(t);
      hazards.push({ s, lateral: lat });
    }
    instanced(group, coneGeo, coneMat, coneT);
    instanced(group, barrelGeo, barrelMat, barrelT);
  }

  const mapPoints = [];
  for (let i = 0; i < N; i += 6) mapPoints.push({ x: pts[i].x, z: pts[i].z });

  return {
    group,
    length,
    halfWidth,
    ds,
    sampleAt,
    ramps,
    mapPoints,
    pickups,
    hazards,
    startPoint: sampleAt(0),
  };
}

export { loop };