import * as THREE from "three";

const ROAD_W = 26;
const SPAN = 460;
const dummy = new THREE.Object3D();

const ROOF_COLORS = [0x8f4a38, 0x6d4a3c, 0x9a5a44, 0x565b60, 0x7a4232, 0x4b5a63];

// --- zemin (çim / toprak) ---
function groundTexture(theme) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = theme.ground;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle =
      Math.random() > 0.45
        ? `rgba(255,255,255,${Math.random() * 0.07})`
        : `rgba(0,0,0,${Math.random() * 0.1})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  // çim tutamları
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.strokeStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "0,0,0"},${Math.random() * 0.12})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 3, y - 2 - Math.random() * 3);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(48, 42);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- asfalt ---
function roadTexture(theme) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = theme.road;
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 11000; i++) {
    ctx.fillStyle =
      Math.random() > 0.5 ? `rgba(255,255,255,${Math.random() * 0.05})` : `rgba(0,0,0,${Math.random() * 0.14})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 2, 2);
  }

  // tekerlek izleri
  [52, 96, 160, 204].forEach((x) => {
    const g = ctx.createLinearGradient(x - 13, 0, x + 13, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.5, "rgba(0,0,0,0.17)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 13, 0, 26, 512);
  });

  // şerit çizgileri
  ctx.fillStyle = "rgba(242,242,236,0.72)";
  for (let i = 1; i < 5; i++) {
    const x = (256 / 5) * i - 1.5;
    for (let y = 0; y < 512; y += 96) ctx.fillRect(x, y, 3, 52);
  }
  // kenar şeritleri
  ctx.fillStyle = "rgba(248,248,242,0.88)";
  ctx.fillRect(6, 0, 4, 512);
  ctx.fillRect(246, 0, 4, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 24);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- ev cephesi (kapı, çerçeveli pencereler, kat silmesi) ---
function houseMaps() {
  const W = 256;
  const H = 256;
  const base = document.createElement("canvas");
  base.width = W;
  base.height = H;
  const b = base.getContext("2d");

  b.fillStyle = "#eceef0";
  b.fillRect(0, 0, W, H);
  for (let i = 0; i < 6000; i++) {
    b.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`;
    b.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }
  // kat silmesi
  b.fillStyle = "rgba(255,255,255,0.6)";
  b.fillRect(0, 126, W, 5);
  b.fillStyle = "rgba(0,0,0,0.07)";
  b.fillRect(0, 131, W, 3);

  const glow = document.createElement("canvas");
  glow.width = W;
  glow.height = H;
  const g = glow.getContext("2d");
  g.fillStyle = "#000000";
  g.fillRect(0, 0, W, H);

  const drawWindow = (x, y, w, h, lit) => {
    b.fillStyle = "#f8f9fb";
    b.fillRect(x - 5, y - 5, w + 10, h + 10);
    const glass = b.createLinearGradient(x, y, x + w, y + h);
    glass.addColorStop(0, lit ? "#ffeec4" : "#33455a");
    glass.addColorStop(1, lit ? "#e8c98d" : "#18222e");
    b.fillStyle = glass;
    b.fillRect(x, y, w, h);
    b.fillStyle = "rgba(248,249,251,0.92)";
    b.fillRect(x + w / 2 - 1.5, y, 3, h);
    b.fillRect(x, y + h / 2 - 1.5, w, 3);
    b.fillStyle = "#d5d8dc";
    b.fillRect(x - 7, y + h + 4, w + 14, 5);
    if (lit) {
      g.fillStyle = "#ffe2a6";
      g.fillRect(x, y, w, h);
    }
  };

  // üst kat
  [31, 106, 181].forEach((x) => drawWindow(x, 28, 44, 52, Math.random() > 0.42));
  // zemin kat
  drawWindow(31, 152, 44, 52, Math.random() > 0.5);
  drawWindow(181, 152, 44, 52, Math.random() > 0.5);

  // kapı
  b.fillStyle = "#3a2a1e";
  b.fillRect(103, 156, 50, 98);
  b.fillStyle = "#5b4231";
  b.fillRect(107, 160, 42, 94);
  b.fillStyle = "rgba(255,255,255,0.15)";
  b.fillRect(107, 160, 42, 26);
  b.fillStyle = "#d9b25a";
  b.beginPath();
  b.arc(142, 212, 3.2, 0, Math.PI * 2);
  b.fill();
  b.fillStyle = "#c9ccd0";
  b.fillRect(96, 250, 64, 6);

  const map = new THREE.CanvasTexture(base);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissive = new THREE.CanvasTexture(glow);
  emissive.colorSpace = THREE.SRGBColorSpace;
  return { map, emissive };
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
  const geo = new THREE.SphereGeometry(620, 24, 16);
  const pos = geo.attributes.position;
  const top = new THREE.Color(theme.skyTop || theme.sky);
  const bottom = new THREE.Color(theme.sky);
  const colors = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, (pos.getY(i) / 620) * 1.5 + 0.35));
    c.copy(bottom).lerp(top, t);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = -260;
  return { mesh, mat, geo };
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
  const groundTex = groundTexture(theme);
  const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1, metalness: 0 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1400), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.06, -520);
  group.add(ground);
  disposables.push(groundMat, ground.geometry, groundTex);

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
  const roadMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.44, metalness: 0.38 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, 980), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -450);
  group.add(road);
  disposables.push(roadMat, road.geometry, tex);

  // --- kaldırım + bordür ---
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x8e9297, roughness: 0.95, metalness: 0.05 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.9, metalness: 0.05 });
  [-1, 1].forEach((side) => {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 980), walkMat);
    walk.position.set(side * (ROAD_W / 2 + 2.6), 0.06, -450);
    group.add(walk);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 980), curbMat);
    curb.position.set(side * (ROAD_W / 2 + 0.75), 0.1, -450);
    group.add(curb);
    disposables.push(walk.geometry, curb.geometry);
  });
  disposables.push(walkMat, curbMat);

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

  // --- evler: duvar, çatı, baca, çit ---
  const HCOUNT = 56;
  const maps = houseMaps();
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: maps.map,
    emissiveMap: maps.emissive,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: theme.night ? 1.45 : 0.2,
    roughness: 0.86,
    metalness: 0.06,
  });
  const walls = new THREE.InstancedMesh(boxGeo, wallMat, HCOUNT);
  walls.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  walls.frustumCulled = false;
  group.add(walls);

  const roofGeo = new THREE.ConeGeometry(1, 1, 4, 1);
  roofGeo.rotateY(Math.PI / 4);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.04 });
  const roofs = new THREE.InstancedMesh(roofGeo, roofMat, HCOUNT);
  roofs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  roofs.frustumCulled = false;
  group.add(roofs);

  const chimMat = new THREE.MeshStandardMaterial({ color: 0x8c6b58, roughness: 0.95, metalness: 0.03 });
  const chimneys = new THREE.InstancedMesh(boxGeo, chimMat, HCOUNT);
  chimneys.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  chimneys.frustumCulled = false;
  group.add(chimneys);

  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2f5b34, roughness: 1 });
  const hedges = new THREE.InstancedMesh(boxGeo, hedgeMat, HCOUNT);
  hedges.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  hedges.frustumCulled = false;
  group.add(hedges);

  disposables.push(
    boxGeo, wallMat, maps.map, maps.emissive,
    roofGeo, roofMat, chimMat, hedgeMat,
  );

  const hState = [];
  for (let i = 0; i < HCOUNT; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    hState.push({
      side,
      x: side * (23 + Math.random() * 46),
      z: -Math.random() * SPAN,
      w: 7 + Math.random() * 7,
      d: 7 + Math.random() * 6,
      h: 3.6 + Math.random() * 3.4,
      roofH: 1.6 + Math.random() * 1.4,
    });
    walls.setColorAt(i, new THREE.Color(theme.buildings[i % theme.buildings.length]));
    roofs.setColorAt(i, new THREE.Color(ROOF_COLORS[i % ROOF_COLORS.length]));
  }
  walls.instanceColor.needsUpdate = true;
  roofs.instanceColor.needsUpdate = true;

  // --- ağaçlar ---
  const TCOUNT = 78;
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 1, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 1 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, TCOUNT);

  const leafGeo = new THREE.IcosahedronGeometry(1, 1);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, flatShading: true });
  const leavesLow = new THREE.InstancedMesh(leafGeo, leafMat, TCOUNT);
  const leavesTop = new THREE.InstancedMesh(leafGeo, leafMat, TCOUNT);

  [trunks, leavesLow, leavesTop].forEach((m) => {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    group.add(m);
  });
  disposables.push(trunkGeo, trunkMat, leafGeo, leafMat);

  const tState = [];
  for (let i = 0; i < TCOUNT; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    tState.push({
      x: side * (17.5 + Math.random() * 60),
      z: -Math.random() * SPAN,
      s: 1.3 + Math.random() * 1.5,
    });
    const col = new THREE.Color().setHSL(0.27 + Math.random() * 0.07, 0.42, 0.2 + Math.random() * 0.13);
    leavesLow.setColorAt(i, col);
    leavesTop.setColorAt(i, col.clone().offsetHSL(0, 0, 0.06));
  }
  leavesLow.instanceColor.needsUpdate = true;
  leavesTop.instanceColor.needsUpdate = true;

  // --- sokak lambaları ---
  const LCOUNT = 26;
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.15, 7, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.6, metalness: 0.8 });
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, LCOUNT);

  const armGeo = new THREE.BoxGeometry(1.6, 0.1, 0.1);
  const arms = new THREE.InstancedMesh(armGeo, poleMat, LCOUNT);

  const headGeo = new THREE.BoxGeometry(0.9, 0.14, 0.36);
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d0,
    emissive: 0xffe6a8,
    emissiveIntensity: theme.night ? 2.4 : 0.55,
    roughness: 0.4,
  });
  const heads = new THREE.InstancedMesh(headGeo, headMat, LCOUNT);

  [poles, arms, heads].forEach((m) => {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    group.add(m);
  });
  disposables.push(poleGeo, poleMat, armGeo, headGeo, headMat);

  const lState = [];
  for (let i = 0; i < LCOUNT; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    lState.push({ side, x: side * (ROAD_W / 2 + 3.1), z: -Math.random() * SPAN });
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
    g.position.set((i % 2 === 0 ? -1 : 1) * (15.6 + Math.random() * 1.8), 0, -Math.random() * SPAN);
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

      // evler
      for (let i = 0; i < HCOUNT; i++) {
        const st = hState[i];
        st.z += speed * dt;
        if (st.z > 80) {
          st.z -= SPAN;
          st.x = st.side * (23 + Math.random() * 46);
          st.w = 7 + Math.random() * 7;
          st.d = 7 + Math.random() * 6;
          st.h = 3.6 + Math.random() * 3.4;
          st.roofH = 1.6 + Math.random() * 1.4;
        }

        dummy.rotation.set(0, 0, 0);

        dummy.position.set(st.x, st.h / 2 - 0.12, st.z);
        dummy.scale.set(st.w, st.h, st.d);
        dummy.updateMatrix();
        walls.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x, st.h + st.roofH / 2 - 0.12, st.z);
        dummy.scale.set(st.w * 0.78, st.roofH, st.d * 0.78);
        dummy.updateMatrix();
        roofs.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x + st.w * 0.24, st.h + st.roofH * 0.75, st.z + st.d * 0.2);
        dummy.scale.set(0.55, st.roofH * 1.5, 0.55);
        dummy.updateMatrix();
        chimneys.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x - st.side * (st.w / 2 + 1.1), 0.5, st.z);
        dummy.scale.set(1.5, 1.0, st.d * 0.9);
        dummy.updateMatrix();
        hedges.setMatrixAt(i, dummy.matrix);
      }
      walls.instanceMatrix.needsUpdate = true;
      roofs.instanceMatrix.needsUpdate = true;
      chimneys.instanceMatrix.needsUpdate = true;
      hedges.instanceMatrix.needsUpdate = true;

      // ağaçlar
      for (let i = 0; i < TCOUNT; i++) {
        const st = tState[i];
        st.z += speed * dt;
        if (st.z > 60) {
          st.z -= SPAN;
          st.x = (st.x < 0 ? -1 : 1) * (17.5 + Math.random() * 60);
        }

        dummy.position.set(st.x, st.s * 1.3, st.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, st.s * 2.6, 1);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x, st.s * 3.0, st.z);
        dummy.scale.set(st.s * 1.55, st.s * 1.35, st.s * 1.55);
        dummy.updateMatrix();
        leavesLow.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x, st.s * 4.0, st.z);
        dummy.scale.set(st.s * 1.05, st.s * 0.95, st.s * 1.05);
        dummy.updateMatrix();
        leavesTop.setMatrixAt(i, dummy.matrix);
      }
      trunks.instanceMatrix.needsUpdate = true;
      leavesLow.instanceMatrix.needsUpdate = true;
      leavesTop.instanceMatrix.needsUpdate = true;

      // lambalar
      for (let i = 0; i < LCOUNT; i++) {
        const st = lState[i];
        st.z += speed * dt;
        if (st.z > 60) st.z -= SPAN;
        const dir = -st.side;

        dummy.position.set(st.x, 3.5, st.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poles.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x + dir * 0.8, 6.85, st.z);
        dummy.updateMatrix();
        arms.setMatrixAt(i, dummy.matrix);

        dummy.position.set(st.x + dir * 1.5, 6.76, st.z);
        dummy.updateMatrix();
        heads.setMatrixAt(i, dummy.matrix);
      }
      poles.instanceMatrix.needsUpdate = true;
      arms.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;

      // yayalar
      for (const p of peds) {
        p.z += speed * dt;
        if (p.z > 55) {
          p.z -= SPAN;
          p.group.position.x = (p.group.position.x < 0 ? -1 : 1) * (15.6 + Math.random() * 1.8);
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