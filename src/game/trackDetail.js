import * as THREE from "three";

// Pist detay katmanı: kerb blokları, lastik duvarları, sponsor panoları,
// start takı, tribün, aydınlatma kuleleri, görevli kulübeleri, fren tabelaları,
// apeks konileri, lastik izleri, kemerler ve tema eklentileri.
// Tümü Kenney (CC0) modelleriyle birlikte çalışacak şekilde düzenlenmiştir.

const COL = {
  cream: "#efe7d6",
  gold: "#d3ab5e",
  charcoal: "#17181a",
  steel: "#8e959c",
  red: "#b8332a",
  tyre: "#121214",
  cone: "#d4622a",
};

function clamp(v, a, b) {
  return Math.min(b, Math.max(a, v));
}

function canvasTexture(w, h, draw) {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function boardTexture(title, sub) {
  return canvasTexture(512, 176, (ctx, w, h) => {
    ctx.fillStyle = COL.charcoal;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = COL.gold;
    ctx.lineWidth = 9;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.fillStyle = COL.cream;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 76px Inter, system-ui, sans-serif";
    ctx.fillText(title, w / 2, sub ? h * 0.42 : h / 2);
    if (sub) {
      ctx.fillStyle = COL.gold;
      ctx.font = "500 30px Inter, system-ui, sans-serif";
      ctx.fillText(sub, w / 2, h * 0.75);
    }
  });
}

function numberTexture(text) {
  return canvasTexture(192, 192, (ctx, w, h) => {
    ctx.fillStyle = COL.cream;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = COL.charcoal;
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = COL.charcoal;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 92px Inter, system-ui, sans-serif";
    ctx.fillText(text, w / 2, h / 2);
  });
}

function crowdTexture() {
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = "#14161a";
    ctx.fillRect(0, 0, w, h);
    const palette = ["#d3ab5e", "#efe7d6", "#8e959c", "#b8332a", "#5b6270", "#c8bda6"];
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.fillStyle = palette[Math.floor(Math.random() * palette.length)];
      ctx.globalAlpha = 0.55 + Math.random() * 0.45;
      ctx.beginPath();
      ctx.arc(x, y, 1.4 + Math.random() * 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

function skidTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(10,10,10,0.75)");
    g.addColorStop(0.6, "rgba(10,10,10,0.32)");
    g.addColorStop(1, "rgba(10,10,10,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function placeAt(obj, sample, offset, y = 0) {
  obj.position.copy(sample.pos).addScaledVector(sample.right, offset);
  obj.position.y = y;
  obj.rotation.y = Math.atan2(sample.tangent.x, sample.tangent.z);
  return obj;
}

function findCorners(samples, k = 9) {
  const n = samples.length;
  const corners = [];
  let open = null;
  for (let i = 0; i < n; i++) {
    const a = samples[i];
    const b = samples[(i + k) % n];
    const turn = Math.acos(clamp(a.tangent.dot(b.tangent), -1, 1));
    if (turn > 0.09) {
      if (!open) open = { start: i, apex: i, strength: turn };
      else if (turn > open.strength) {
        open.strength = turn;
        open.apex = i;
      }
    } else if (open) {
      open.end = i;
      if (open.end - open.start > 4) corners.push(open);
      open = null;
    }
  }
  for (const c of corners) {
    const a = samples[c.start];
    const b = samples[c.end % n];
    const cross = a.tangent.x * b.tangent.z - a.tangent.z * b.tangent.x;
    c.side = cross > 0 ? -1 : 1;
    c.sharp = clamp(c.strength / 0.5, 0.2, 1);
  }
  return corners;
}

// --- Kerb blokları ----------------------------------------------------------

function buildKerbs(group, samples, halfWidth, corners, quality) {
  const red = [];
  const cream = [];
  for (const corner of corners) {
    for (let i = corner.start - 5; i < corner.end + 3; i++) {
      const s = samples[(i + samples.length) % samples.length];
      const block = { s, offset: halfWidth - 0.95 };
      if (i % 2 === 0) red.push(block);
      else cream.push(block);
    }
  }
  const geo = new THREE.BoxGeometry(1.0, 0.11, 1.5);
  const make = (list, color) => {
    if (!list.length) return;
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.05 });
    const mesh = new THREE.InstancedMesh(geo, mat, list.length * 2);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (const item of list) {
      for (const side of [-1, 1]) {
        placeAt(dummy, item.s, item.offset * side, 0.055);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        idx += 1;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  if (quality >= 0.5) {
    make(red, COL.red);
    make(cream, COL.cream);
  }
}

// --- Lastik duvarları -------------------------------------------------------

function buildTyreWalls(group, samples, halfWidth, corners, quality) {
  const spots = [];
  for (const corner of corners) {
    const span = Math.round(8 + corner.sharp * 14);
    for (let i = corner.end - 4; i < corner.end + span; i += 2) {
      spots.push({ s: samples[(i + samples.length) % samples.length], side: corner.side });
    }
  }
  if (!spots.length) return;
  const perStack = quality >= 0.8 ? 3 : 2;
  const geo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10);
  const mat = new THREE.MeshStandardMaterial({ color: COL.tyre, roughness: 0.95 });
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length * perStack);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (const spot of spots) {
    for (let k = 0; k < perStack; k++) {
      placeAt(dummy, spot.s, (halfWidth + 2.7) * spot.side, 0.16 + k * 0.31);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
      idx += 1;
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  group.add(mesh);

  // Lastik duvarının üstündeki kırmızı-beyaz şerit
  const stripeMat = new THREE.MeshStandardMaterial({ color: COL.cream, roughness: 0.7 });
  const stripe = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.1, 0.12, 0.16),
    stripeMat,
    spots.length
  );
  spots.forEach((spot, i) => {
    placeAt(dummy, spot.s, (halfWidth + 2.7) * spot.side, perStack * 0.31 + 0.1);
    dummy.updateMatrix();
    stripe.setMatrixAt(i, dummy.matrix);
  });
  stripe.instanceMatrix.needsUpdate = true;
  group.add(stripe);
}

// --- Sponsor panoları -------------------------------------------------------

const BOARD_TEXTS = [
  ["ANADOLU", "KUPASI 2026"],
  ["MET", "PRODUCTION"],
  ["TURBO", "PERFORMANS"],
  ["SERAMİK", "FREN SİSTEMLERİ"],
  ["LASTİK", "YARIŞ BİLEŞİĞİ"],
  ["NITRO", "YAKIT"],
];

function buildBoards(group, samples, halfWidth, rng, quality) {
  const textures = BOARD_TEXTS.map(([a, b]) => boardTexture(a, b));
  const mats = textures
    .filter(Boolean)
    .map(
      (map) =>
        new THREE.MeshStandardMaterial({
          map,
          roughness: 0.65,
          metalness: 0.1,
          side: THREE.DoubleSide,
        })
    );
  if (!mats.length) return;

  const postMat = new THREE.MeshStandardMaterial({ color: COL.steel, roughness: 0.5, metalness: 0.6 });
  const step = quality >= 0.8 ? 46 : 74;
  let side = 1;
  let t = 0;
  for (let i = 20; i < samples.length; i += step) {
    const s = samples[i];
    const holder = new THREE.Group();
    holder.position.copy(s.pos).addScaledVector(s.right, (halfWidth + 4.2) * side);
    holder.position.y = 0;
    const normal = s.right.clone().multiplyScalar(-side);
    holder.rotation.y = Math.atan2(normal.x, normal.z);

    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.6), mats[t % mats.length]);
    board.position.y = 1.85;
    board.castShadow = true;
    holder.add(board);

    for (const px of [-1.7, 1.7]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.9, 0.12), postMat);
      post.position.set(px, 0.95, -0.06);
      holder.add(post);
    }
    const foot = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.14, 0.5), postMat);
    foot.position.set(0, 0.07, -0.1);
    holder.add(foot);

    group.add(holder);
    side *= -1;
    t += 1;
    if (rng() > 0.82) side *= -1;
  }
}

// --- Start takı, pit duvarı ve garajlar ------------------------------------

function buildStartComplex(group, samples, halfWidth) {
  const s = samples[0];
  const steel = new THREE.MeshStandardMaterial({ color: COL.charcoal, roughness: 0.45, metalness: 0.65 });
  const accent = new THREE.MeshStandardMaterial({ color: COL.gold, roughness: 0.35, metalness: 0.8 });

  const gantry = new THREE.Group();
  const span = (halfWidth + 1.3) * 2;
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.6, 0.45), steel);
    pillar.position.set(side * (halfWidth + 1.3), 3.3, 0);
    pillar.castShadow = true;
    gantry.add(pillar);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.9), accent);
    base.position.set(side * (halfWidth + 1.3), 0.12, 0);
    gantry.add(base);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(span + 0.9, 0.55, 0.8), steel);
  beam.position.y = 6.6;
  beam.castShadow = true;
  gantry.add(beam);

  const banner = boardTexture("APEX ANADOLU", "START / FİNİŞ");
  if (banner) {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.5),
      new THREE.MeshStandardMaterial({ map: banner, roughness: 0.6, side: THREE.DoubleSide })
    );
    panel.position.set(0, 5.55, 0.05);
    gantry.add(panel);
  }

  // Beş kırmızı start lambası
  const lampMat = new THREE.MeshStandardMaterial({
    color: "#3a0c0a",
    emissive: new THREE.Color("#ff2d1f"),
    emissiveIntensity: 1.4,
    roughness: 0.4,
  });
  for (let i = 0; i < 5; i++) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.22), steel);
    pod.position.set((i - 2) * 1.1, 6.55, 0.42);
    gantry.add(pod);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), lampMat);
    lamp.position.set((i - 2) * 1.1, 6.55, 0.58);
    gantry.add(lamp);
  }

  placeAt(gantry, s, 0, 0);
  group.add(gantry);

  // Pit duvarı + garaj blokları (start düzlüğünün iç tarafı)
  const wallMat = new THREE.MeshStandardMaterial({ color: "#c9c4b6", roughness: 0.85 });
  const doorMat = new THREE.MeshStandardMaterial({ color: "#2a2d31", roughness: 0.55, metalness: 0.4 });
  const roofMat = new THREE.MeshStandardMaterial({ color: "#3a3d41", roughness: 0.7, metalness: 0.3 });

  const pit = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const block = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(7.5, 4.2, 5.5), wallMat);
    body.position.y = 2.1;
    body.castShadow = true;
    body.receiveShadow = true;
    block.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.35, 6.2), roofMat);
    roof.position.y = 4.35;
    block.add(roof);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.1), doorMat);
    door.position.set(0, 1.6, 2.78);
    block.add(door);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.22, 0.08), accent);
    stripe.position.set(0, 3.85, 2.8);
    block.add(stripe);
    block.position.z = k * 6.6;
    pit.add(block);
  }
  const pitSample = samples[24] || samples[0];
  pit.position.copy(pitSample.pos).addScaledVector(pitSample.right, -(halfWidth + 12));
  pit.position.y = 0;
  const pitNormal = pitSample.right.clone();
  pit.rotation.y = Math.atan2(pitNormal.x, pitNormal.z);
  group.add(pit);

  const pitWall = new THREE.Group();
  for (let i = 4; i < 34; i += 3) {
    const seg = samples[i % samples.length];
    const piece = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.05, 0.35), wallMat);
    placeAt(piece, seg, -(halfWidth + 2.6), 0.52);
    pitWall.add(piece);
  }
  group.add(pitWall);
}

// --- Tribün ----------------------------------------------------------------

function buildGrandstand(group, samples, halfWidth) {
  const s = samples[16] || samples[0];
  const crowd = crowdTexture();
  const concrete = new THREE.MeshStandardMaterial({ color: "#b9b4a7", roughness: 0.9 });
  const seatMat = crowd
    ? new THREE.MeshStandardMaterial({ map: crowd, roughness: 0.95 })
    : new THREE.MeshStandardMaterial({ color: "#5a5f66", roughness: 0.95 });
  const roofMat = new THREE.MeshStandardMaterial({ color: COL.charcoal, roughness: 0.6, metalness: 0.4 });

  const stand = new THREE.Group();
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.75 + r * 0.62, 26), concrete);
    step.position.set(r * 1.9, (0.75 + r * 0.62) / 2, 0);
    step.castShadow = true;
    step.receiveShadow = true;
    stand.add(step);

    if (crowd) {
      const people = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 25.6), seatMat);
      people.rotation.x = -Math.PI / 2;
      people.position.set(r * 1.9, 0.76 + r * 0.62, 0);
      stand.add(people);
    }
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.3, 27), roofMat);
  roof.position.set(4.4, 6.2, 0);
  roof.castShadow = true;
  stand.add(roof);

  const poleMat = new THREE.MeshStandardMaterial({ color: COL.steel, roughness: 0.45, metalness: 0.7 });
  for (const z of [-12, 0, 12]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 6.2, 8), poleMat);
    pole.position.set(9.2, 3.1, z);
    stand.add(pole);
  }

  const banner = boardTexture("ANADOLU", "TRIBÜN");
  if (banner) {
    const front = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 1.3),
      new THREE.MeshStandardMaterial({ map: banner, roughness: 0.7, side: THREE.DoubleSide })
    );
    front.position.set(-1.0, 1.15, 0);
    front.rotation.y = -Math.PI / 2;
    stand.add(front);
  }

  stand.position.copy(s.pos).addScaledVector(s.right, halfWidth + 11);
  stand.position.y = 0;
  const normal = s.right.clone().multiplyScalar(-1);
  stand.rotation.y = Math.atan2(normal.x, normal.z);
  group.add(stand);
}

// --- Aydınlatma kuleleri ----------------------------------------------------

function buildFloodlights(group, samples, halfWidth, quality) {
  const step = quality >= 0.8 ? 96 : 150;
  const poleMat = new THREE.MeshStandardMaterial({ color: "#4c5157", roughness: 0.55, metalness: 0.6 });
  const headMat = new THREE.MeshStandardMaterial({ color: "#2a2d31", roughness: 0.6, metalness: 0.5 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: "#fff6e2",
    emissive: new THREE.Color("#ffe9bd"),
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });
  let side = 1;
  for (let i = 40; i < samples.length; i += step) {
    const s = samples[i];
    const tower = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 14, 8), poleMat);
    pole.position.y = 7;
    pole.castShadow = true;
    tower.add(pole);

    const head = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 0.5), headMat);
    head.position.y = 14.1;
    tower.add(head);

    for (let k = 0; k < 3; k++) {
      const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.5), lampMat);
      lamp.position.set((k - 1) * 0.8, 14.1, -0.27);
      lamp.rotation.y = Math.PI;
      tower.add(lamp);
    }

    tower.position.copy(s.pos).addScaledVector(s.right, (halfWidth + 7.5) * side);
    tower.position.y = 0;
    tower.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);
    group.add(tower);
    side *= -1;
  }
}

// --- Görevli kulübeleri -----------------------------------------------------

function buildMarshalPosts(group, samples, halfWidth, quality) {
  const step = quality >= 0.8 ? 120 : 190;
  const hutMat = new THREE.MeshStandardMaterial({ color: "#d9d2c1", roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: COL.gold, roughness: 0.55, metalness: 0.25 });
  const flagMat = new THREE.MeshStandardMaterial({
    color: COL.cream,
    roughness: 0.8,
    side: THREE.DoubleSide,
  });
  let side = -1;
  for (let i = 70; i < samples.length; i += step) {
    const s = samples[i];
    const post = new THREE.Group();
    const hut = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.1, 1.7), hutMat);
    hut.position.y = 1.05;
    hut.castShadow = true;
    post.add(hut);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 2.1), roofMat);
    roof.position.y = 2.2;
    post.add(roof);
    const window = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.7),
      new THREE.MeshStandardMaterial({
        color: "#1d2227",
        roughness: 0.25,
        metalness: 0.6,
        emissive: new THREE.Color("#2b3a44"),
        emissiveIntensity: 0.4,
      })
    );
    window.position.set(0, 1.35, 0.86);
    post.add(window);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 6), hutMat);
    pole.position.set(1.1, 2.2, 0);
    post.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8), flagMat);
    flag.position.set(1.75, 3.9, 0);
    post.add(flag);

    post.position.copy(s.pos).addScaledVector(s.right, (halfWidth + 6) * side);
    post.position.y = 0;
    post.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);
    group.add(post);
    side *= -1;
  }
}

// --- Fren tabelaları --------------------------------------------------------

function buildBrakeMarkers(group, samples, halfWidth, corners) {
  const textures = [numberTexture("150"), numberTexture("100"), numberTexture("50")];
  const mats = textures
    .filter(Boolean)
    .map((map) => new THREE.MeshStandardMaterial({ map, roughness: 0.7, side: THREE.DoubleSide }));
  if (!mats.length) return;
  const postMat = new THREE.MeshStandardMaterial({ color: COL.steel, roughness: 0.5, metalness: 0.5 });

  for (const corner of corners) {
    [26, 16, 8].forEach((back, index) => {
      const s = samples[(corner.start - back + samples.length) % samples.length];
      const holder = new THREE.Group();
      holder.position.copy(s.pos).addScaledVector(s.right, (halfWidth + 2.4) * corner.side);
      const normal = s.right.clone().multiplyScalar(-corner.side);
      holder.rotation.y = Math.atan2(normal.x, normal.z);
      const board = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), mats[index]);
      board.position.y = 1.35;
      holder.add(board);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.08), postMat);
      post.position.y = 0.7;
      holder.add(post);
      group.add(holder);
    });
  }
}

// --- Apeks konileri ---------------------------------------------------------

function buildApexCones(group, samples, halfWidth, corners) {
  const geo = new THREE.ConeGeometry(0.17, 0.55, 8);
  const mat = new THREE.MeshStandardMaterial({ color: COL.cone, roughness: 0.7 });
  const bandMat = new THREE.MeshStandardMaterial({ color: COL.cream, roughness: 0.7 });
  for (const corner of corners) {
    for (let k = -2; k <= 2; k++) {
      const s = samples[(corner.apex + k * 3 + samples.length) % samples.length];
      const cone = new THREE.Mesh(geo, mat);
      placeAt(cone, s, (halfWidth - 1.9) * -corner.side, 0.3);
      cone.castShadow = true;
      group.add(cone);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.09, 8), bandMat);
      band.position.copy(cone.position);
      band.position.y = 0.36;
      group.add(band);
    }
  }
}

// --- Lastik izleri ----------------------------------------------------------

function buildSkidMarks(group, samples, corners) {
  const tex = skidTexture();
  if (!tex) return;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });
  for (const corner of corners) {
    for (let k = 0; k < 3; k++) {
      const s = samples[(corner.apex + (k - 1) * 4 + samples.length) % samples.length];
      const mark = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.4), mat);
      mark.rotation.x = -Math.PI / 2;
      mark.rotation.z = -Math.atan2(s.tangent.x, s.tangent.z);
      mark.position.copy(s.pos);
      mark.position.y = 0.045;
      mark.position.addScaledVector(s.right, -corner.side * 1.2);
      group.add(mark);
    }
  }
}

// --- Kemerler ---------------------------------------------------------------

function buildArches(group, samples, halfWidth) {
  const steel = new THREE.MeshStandardMaterial({ color: COL.charcoal, roughness: 0.5, metalness: 0.6 });
  const banner = boardTexture("ANADOLU KUPASI", "SEZON 2026");
  const panelMat = banner
    ? new THREE.MeshStandardMaterial({ map: banner, roughness: 0.6, side: THREE.DoubleSide })
    : new THREE.MeshStandardMaterial({ color: COL.gold, roughness: 0.6 });

  [0.34, 0.68].forEach((ratio, index) => {
    const s = samples[Math.floor(samples.length * ratio)];
    const arch = new THREE.Group();
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.2, 0.4), steel);
      pillar.position.set(side * (halfWidth + 2.2), 3.6, 0);
      arch.add(pillar);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry((halfWidth + 2.2) * 2, 0.4, 0.5), steel);
    beam.position.y = 7.2;
    arch.add(beam);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.25), panelMat);
    panel.position.set(0, 6.4, 0.05);
    arch.add(panel);
    placeAt(arch, s, 0, 0);
    if (index === 1) arch.rotation.y += Math.PI;
    group.add(arch);
  });
}

// --- Tema eklentileri -------------------------------------------------------

function buildThemeExtras(group, samples, halfWidth, theme, rng) {
  const props = theme?.props;
  if (props === "snow") {
    const mat = new THREE.MeshStandardMaterial({ color: "#eef3f8", roughness: 0.95 });
    const dummy = new THREE.Object3D();
    const count = Math.floor(samples.length / 14);
    const banks = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), mat, count);
    for (let i = 0; i < count; i++) {
      const s = samples[(i * 14) % samples.length];
      const side = i % 2 === 0 ? 1 : -1;
      dummy.position.copy(s.pos).addScaledVector(s.right, (halfWidth + 2.1) * side);
      dummy.position.y = -0.15;
      dummy.scale.set(1.8 + rng() * 1.4, 0.5 + rng() * 0.3, 2.4 + rng() * 1.6);
      dummy.rotation.set(0, rng() * Math.PI, 0);
      dummy.updateMatrix();
      banks.setMatrixAt(i, dummy.matrix);
    }
    banks.instanceMatrix.needsUpdate = true;
    group.add(banks);
  }

  if (theme?.wet) {
    const mat = new THREE.MeshStandardMaterial({
      color: "#0e1418",
      roughness: 0.08,
      metalness: 0.9,
      transparent: true,
      opacity: 0.55,
    });
    for (let i = 0; i < 14; i++) {
      const s = samples[Math.floor(rng() * samples.length)];
      const puddle = new THREE.Mesh(new THREE.CircleGeometry(1.4 + rng() * 2.2, 14), mat);
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.copy(s.pos).addScaledVector(s.right, (rng() - 0.5) * halfWidth * 1.2);
      puddle.position.y = 0.05;
      group.add(puddle);
    }
  }

  if (props === "city") {
    // Sahil hattı için rıhtım kenarı
    const mat = new THREE.MeshStandardMaterial({ color: "#6b6f74", roughness: 0.9 });
    for (let i = 0; i < samples.length; i += 90) {
      const s = samples[i];
      const block = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 14), mat);
      placeAt(block, s, -(halfWidth + 5.4), 0.3);
      group.add(block);
    }
  }
}

// --- Giriş ------------------------------------------------------------------

export function addTrackDetail(group, opts) {
  const { samples, halfWidth, theme, rng = Math.random, quality = 1 } = opts;
  if (!samples?.length) return null;

  const detail = new THREE.Group();
  detail.name = "track-detail";
  group.add(detail);

  const corners = findCorners(samples);

  buildKerbs(detail, samples, halfWidth, corners, quality);
  buildTyreWalls(detail, samples, halfWidth, corners, quality);
  buildBoards(detail, samples, halfWidth, rng, quality);
  buildStartComplex(detail, samples, halfWidth);
  buildGrandstand(detail, samples, halfWidth);
  buildFloodlights(detail, samples, halfWidth, quality);
  buildMarshalPosts(detail, samples, halfWidth, quality);
  buildBrakeMarkers(detail, samples, halfWidth, corners);
  buildApexCones(detail, samples, halfWidth, corners);
  buildSkidMarks(detail, samples, corners);
  buildArches(detail, samples, halfWidth);
  buildThemeExtras(detail, samples, halfWidth, theme, rng);

  return detail;
}