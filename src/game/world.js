import * as THREE from "three";

const ROAD_W = 26;
const SPAN = 460;
const dummy = new THREE.Object3D();

function roadTexture(theme) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = theme.road;
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 2, 2);
  }

  ctx.fillStyle = "rgba(255,255,255,0.7)";
  for (let i = 1; i < 5; i++) {
    const x = (256 / 5) * i - 1.5;
    for (let y = 0; y < 512; y += 96) ctx.fillRect(x, y, 3, 50);
  }
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillRect(4, 0, 4, 512);
  ctx.fillRect(248, 0, 4, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 24);
  tex.anisotropy = 4;
  return tex;
}

function billboardTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 512, 256);
  g.addColorStop(0, "#0e1117");
  g.addColorStop(1, "#1d222c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = "#f2c25c";
  ctx.lineWidth = 9;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.fillStyle = "#f2c25c";
  ctx.font = "bold 112px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("APEX", 256, 104);
  ctx.fillStyle = "#dfe3ea";
  ctx.font = "600 30px sans-serif";
  ctx.fillText("MET PRODUCTION", 256, 196);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function skyDome(theme) {
  const geo = new THREE.SphereGeometry(620, 20, 14);
  const pos = geo.attributes.position;
  const top = new THREE.Color(theme.skyTop || theme.sky);
  const bottom = new THREE.Color(theme.sky);
  const colors = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, pos.getY(i) / 620 * 1.5 + 0.35));
    c.copy(bottom).lerp(top, t);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = -260;
  return { mesh, mat, geo };
}

function buildingMaps() {
  const size = { w: 128, h: 256 };
  const cols = 6;
  const rows = 16;

  const base = document.createElement("canvas");
  base.width = size.w;
  base.height = size.h;
  const bctx = base.getContext("2d");
  bctx.fillStyle = "#f2f2f2";
  bctx.fillRect(0, 0, size.w, size.h);

  const glow = document.createElement("canvas");
  glow.width = size.w;
  glow.height = size.h;
  const gctx = glow.getContext("2d");
  gctx.fillStyle = "#000000";
  gctx.fillRect(0, 0, size.w, size.h);

  const cw = size.w / cols;
  const ch = size.h / rows;
  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      const lit = Math.random();
      const px = x * cw + cw * 0.16;
      const py = y * ch + ch * 0.2;
      const pw = cw * 0.68;
      const ph = ch * 0.52;
      bctx.fillStyle = lit > 0.62 ? "rgba(250,240,215,0.95)" : `rgba(26,32,44,${0.45 + Math.random() * 0.35})`;
      bctx.fillRect(px, py, pw, ph);
      if (lit > 0.72) {
        gctx.fillStyle = lit > 0.9 ? "#ffe6a8" : "#f0c98a";
        gctx.fillRect(px, py, pw, ph);
      }
    }
  }

  const map = new THREE.CanvasTexture(base);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissive = new THREE.CanvasTexture(glow);
  emissive.colorSpace = THREE.SRGBColorSpace;
  return { map, emissive };
}

export function createWorld({ scene, theme }) {
  const group = new THREE.Group();
  scene.add(group);
  const disposables = [];

  scene.background = new THREE.Color(theme.sky);
  scene.fog = new THREE.Fog(new THREE.Color(theme.fog), 80, 430);

  const sky = skyDome(theme);
  group.add(sky.mesh);
  disposables.push(sky.mat, sky.geo);

  // --- zemin ---
  const groundMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(theme.ground), roughness: 1, metalness: 0 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1400), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.06, -520);
  group.add(ground);
  disposables.push(groundMat, ground.geometry);

  // --- nehir ---
  if (theme.river) {
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x2c6a8a, roughness: 0.12, metalness: 0.85 });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(52, 1100), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(-72, -0.3, -460);
    group.add(water);
    disposables.push(waterMat, water.geometry);
  }

  // --- yol ---
  const tex = roadTexture(theme);
  const roadMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.42 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, 980), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -450);
  group.add(road);
  disposables.push(roadMat, road.geometry, tex);

  // --- bariyerler ---
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.55, metalness: 0.7 });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xf2c25c,
    emissive: 0xf2c25c,
    emissiveIntensity: theme.night ? 0.9 : 0.25,
    roughness: 0.4,
    metalness: 0.6,
  });
  [-1, 1].forEach((side) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.85, 980), barrierMat);
    b.position.set(side * (ROAD_W / 2 + 0.35), 0.42, -450);
    group.add(b);
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 980), railMat);
    r.position.set(side * (ROAD_W / 2 + 0.35), 0.9, -450);
    group.add(r);
  });
  disposables.push(barrierMat, railMat);

  // --- binalar ---
  const BCOUNT = 64;
  const bGeo = new THREE.BoxGeometry(1, 1, 1);
  const maps = buildingMaps();
  const bMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: maps.map,
    emissiveMap: maps.emissive,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: theme.night ? 1.5 : 0.18,
    roughness: 0.78,
    metalness: 0.12,
  });
  const buildings = new THREE.InstancedMesh(bGeo, bMat, BCOUNT);
  buildings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // örnekler her karede taşındığı için kapsayıcı küre güncel değil: kamera dönünce
  // tüm binalar görüş dışı sanılıp kayboluyordu
  buildings.frustumCulled = false;
  group.add(buildings);
  disposables.push(bGeo, bMat, maps.map, maps.emissive);

  // --- çatı detayları ---
  const rooftopGeo = new THREE.BoxGeometry(1, 1, 1);
  const rooftopMat = new THREE.MeshStandardMaterial({ color: 0x9aa2ad, roughness: 0.78, metalness: 0.28 });
  const rooftops = new THREE.InstancedMesh(rooftopGeo, rooftopMat, BCOUNT);
  rooftops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rooftops.frustumCulled = false;
  group.add(rooftops);
  disposables.push(rooftopGeo, rooftopMat);

  const bState = [];
  for (let i = 0; i < BCOUNT; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const st = {
      x: side * (20 + Math.random() * 78),
      z: -Math.random() * SPAN,
      w: 6 + Math.random() * 12,
      d: 6 + Math.random() * 12,
      h: 9 + Math.random() * 46,
    };
    bState.push(st);
    buildings.setColorAt(i, new THREE.Color(theme.buildings[i % theme.buildings.length]));
  }
  buildings.instanceColor.needsUpdate = true;

  // --- ağaçlar ---
  const TCOUNT = 78;
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.32, 1, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 1 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, TCOUNT);
  const leafGeo = new THREE.IcosahedronGeometry(1, 0);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6b3a, roughness: 0.9, flatShading: true });
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, TCOUNT);
  trunks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  trunks.frustumCulled = false;
  leaves.frustumCulled = false;
  group.add(trunks, leaves);
  disposables.push(trunkGeo, trunkMat, leafGeo, leafMat);

  const tState = [];
  for (let i = 0; i < TCOUNT; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    tState.push({
      x: side * (15.5 + Math.random() * 62),
      z: -Math.random() * SPAN,
      s: 1.4 + Math.random() * 1.6,
    });
    leaves.setColorAt(i, new THREE.Color().setHSL(0.28 + Math.random() * 0.06, 0.4, 0.22 + Math.random() * 0.14));
  }
  leaves.instanceColor.needsUpdate = true;

  // --- sokak lambaları ---
  const LCOUNT = 26;
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.14, 7, 6);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.6, metalness: 0.8 });
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, LCOUNT);
  const headGeo = new THREE.SphereGeometry(0.28, 8, 6);
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c0,
    emissive: 0xffe6a8,
    emissiveIntensity: theme.night ? 2.6 : 0.7,
    roughness: 0.4,
  });
  const heads = new THREE.InstancedMesh(headGeo, headMat, LCOUNT);
  poles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  poles.frustumCulled = false;
  heads.frustumCulled = false;
  group.add(poles, heads);
  disposables.push(poleGeo, poleMat, headGeo, headMat);

  const lState = [];
  for (let i = 0; i < LCOUNT; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    lState.push({ x: side * (ROAD_W / 2 + 2.2), z: -Math.random() * SPAN });
  }

  // --- yayalar ---
  const PCOUNT = 10;
  const peds = [];
  const pedColors = [0x1f2937, 0x7f1d1d, 0x1e3a5f, 0x3f3f46, 0x4a2c2a, 0x2d3a2f];
  for (let i = 0; i < PCOUNT; i++) {
    const g = new THREE.Group();
    const bodyMat2 = new THREE.MeshStandardMaterial({
      color: pedColors[i % pedColors.length],
      roughness: 0.85,
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.55, 4, 8), bodyMat2);
    body.position.y = 1.0;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xd9b08c, roughness: 0.9 }),
    );
    head.position.y = 1.52;
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.9 });
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.6, 0.13), legMat);
    legL.position.set(0, 0.42, 0.12);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.6, 0.13), legMat);
    legR.position.set(0, 0.42, -0.12);
    g.add(body, head, legL, legR);
    g.position.set((i % 2 === 0 ? -1 : 1) * (14.4 + Math.random() * 2), 0, -Math.random() * SPAN);
    group.add(g);
    peds.push({ group: g, legL, legR, z: g.position.z, phase: Math.random() * 6.28, speed: 0.7 + Math.random() * 0.6 });
    disposables.push(bodyMat2, body.geometry, head.geometry, legMat, legL.geometry);
  }

  // --- uzak silüet ---
  const farMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(theme.fog), roughness: 1 });
  for (let i = 0; i < 14; i++) {
    const h = 30 + Math.random() * 70;
    const m = new THREE.Mesh(new THREE.BoxGeometry(20 + Math.random() * 26, h, 20), farMat);
    m.position.set((Math.random() - 0.5) * 520, h / 2 - 4, -700 - Math.random() * 160);
    group.add(m);
  }
  disposables.push(farMat);

  // --- üst geçitler ---
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x4b5058, roughness: 0.85, metalness: 0.25 });
  const bridgeLightMat = new THREE.MeshStandardMaterial({
    color: 0xffe6a8,
    emissive: 0xffe6a8,
    emissiveIntensity: theme.night ? 2.2 : 1.1,
    roughness: 0.4,
  });
  const bridges = [];
  for (let i = 0; i < 2; i++) {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 30, 1.2, 7.5), bridgeMat);
    deck.position.y = 8.4;
    g.add(deck);
    [-1, 1].forEach((side) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 30, 0.16, 0.2), bridgeLightMat);
      rail.position.set(0, 9.1, side * 3.5);
      g.add(rail);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 8.4, 2.4), bridgeMat);
      pillar.position.set(side * (ROAD_W / 2 + 5), 4.2, 0);
      g.add(pillar);
    });
    g.position.z = -160 - i * 240;
    group.add(g);
    bridges.push({ group: g, z: g.position.z });
  }
  disposables.push(bridgeMat, bridgeLightMat);

  // --- reklam panoları ---
  const boardTex = billboardTexture();
  const boardMat = new THREE.MeshStandardMaterial({
    map: boardTex,
    emissive: 0xffffff,
    emissiveMap: boardTex,
    emissiveIntensity: theme.night ? 1.5 : 0.55,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const boardPostMat = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.6, metalness: 0.8 });
  const boards = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), boardMat);
    panel.position.y = 8.5;
    g.add(panel);
    [-1, 1].forEach((side) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 6, 8), boardPostMat);
      post.position.set(side * 4.4, 3, -0.3);
      g.add(post);
    });
    const side = i % 2 === 0 ? -1 : 1;
    g.position.set(side * (ROAD_W / 2 + 9), 0, -90 - i * 150);
    g.rotation.y = side > 0 ? -Math.PI / 2 + 0.35 : Math.PI / 2 - 0.35;
    group.add(g);
    boards.push({ group: g, z: g.position.z });
  }
  disposables.push(boardTex, boardMat, boardPostMat);

  let time = 0;

  return {
    update(dt, speed) {
      time += dt;
      tex.offset.y -= (speed * dt) / 40;

      // binalar
      for (let i = 0; i < BCOUNT; i++) {
        const st = bState[i];
        st.z += speed * dt;
        if (st.z > 70) {
          st.z -= SPAN;
          st.x = (st.x < 0 ? -1 : 1) * (20 + Math.random() * 78);
          st.h = 9 + Math.random() * 46;
          st.w = 6 + Math.random() * 12;
        }
        dummy.position.set(st.x, st.h / 2 - 0.1, st.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(st.w, st.h, st.d);
        dummy.updateMatrix();
        buildings.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x + st.w * 0.16, st.h + 0.7, st.z + st.d * 0.1);
        dummy.scale.set(st.w * 0.26, 1.6, st.d * 0.26);
        dummy.updateMatrix();
        rooftops.setMatrixAt(i, dummy.matrix);
      }
      buildings.instanceMatrix.needsUpdate = true;
      rooftops.instanceMatrix.needsUpdate = true;

      // ağaçlar
      for (let i = 0; i < TCOUNT; i++) {
        const st = tState[i];
        st.z += speed * dt;
        if (st.z > 60) {
          st.z -= SPAN;
          st.x = (st.x < 0 ? -1 : 1) * (15.5 + Math.random() * 62);
        }
        dummy.position.set(st.x, st.s * 1.5, st.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, st.s * 2.2, 1);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x, st.s * 3.4, st.z);
        dummy.scale.set(st.s * 1.5, st.s * 1.7, st.s * 1.5);
        dummy.updateMatrix();
        leaves.setMatrixAt(i, dummy.matrix);
      }
      trunks.instanceMatrix.needsUpdate = true;
      leaves.instanceMatrix.needsUpdate = true;

      // lambalar
      for (let i = 0; i < LCOUNT; i++) {
        const st = lState[i];
        st.z += speed * dt;
        if (st.z > 60) st.z -= SPAN;
        dummy.position.set(st.x, 3.5, st.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poles.setMatrixAt(i, dummy.matrix);
        dummy.position.set(st.x, 7.05, st.z);
        dummy.updateMatrix();
        heads.setMatrixAt(i, dummy.matrix);
      }
      poles.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;

      // yayalar
      for (const p of peds) {
        p.z += speed * dt;
        if (p.z > 55) {
          p.z -= SPAN;
          p.group.position.x = (p.group.position.x < 0 ? -1 : 1) * (14.4 + Math.random() * 2);
        }
        p.group.position.z = p.z;
        const walk = Math.sin(time * 6 * p.speed + p.phase);
        p.legL.rotation.x = walk * 0.55;
        p.legR.rotation.x = -walk * 0.55;
        p.group.position.y = Math.abs(Math.sin(time * 6 * p.speed + p.phase)) * 0.04;
      }

      // üst geçitler
      for (const b of bridges) {
        b.z += speed * dt;
        if (b.z > 120) b.z -= SPAN * 1.7;
        b.group.position.z = b.z;
      }

      // reklam panoları
      for (const b of boards) {
        b.z += speed * dt;
        if (b.z > 90) b.z -= SPAN * 1.3;
        b.group.position.z = b.z;
      }
    },
    dispose() {
      scene.remove(group);
      disposables.forEach((d) => d.dispose && d.dispose());
      group.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
      });
    },
  };
}