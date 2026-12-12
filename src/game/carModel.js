import * as THREE from "three";

// Metalik boya için ince pul (flake) normal haritası.
function flakeNormal() {
  if (typeof document === "undefined") return null;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const n = Math.random() * 34;
    img.data[i * 4] = 128 + n;
    img.data[i * 4 + 1] = 128 - n * 0.5;
    img.data[i * 4 + 2] = 255;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Lastik diş deseni (yükseklik haritası).
function treadBump() {
  if (typeof document === "undefined") return null;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#1c1c1c";
  for (let y = 0; y < size; y += 8) ctx.fillRect(0, y, size, 3);
  ctx.fillStyle = "#c8c8c8";
  for (let x = 0; x < size; x += 10) ctx.fillRect(x, 0, 2, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Kapı numarası için yuvarlak yarış dekalı.
function numberDecal(text) {
  if (typeof document === "undefined") return null;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = "#efe7d6";
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#d3ab5e";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "#17181a";
  ctx.font = "700 62px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, size / 2, size / 2 + 4);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Her araç tipi için yan profil (x: uzunluk ekseni, y: yükseklik).
const SHAPES = {
  sedan: {
    width: 1.86,
    outline: [
      [-2.24, 0.3],
      [-2.3, 0.74],
      [-2.08, 0.98],
      [-1.3, 1.04],
      [-0.72, 1.4],
      [0.05, 1.42],
      [0.68, 1.05],
      [1.62, 0.96],
      [2.16, 0.84],
      [2.26, 0.52],
      [2.08, 0.28],
    ],
    glass: [
      [-1.22, 1.06],
      [-0.7, 1.37],
      [0.02, 1.39],
      [0.6, 1.07],
    ],
    wheel: { front: 1.42, rear: -1.42, x: 0.86, r: 0.35 },
  },
  hatch: {
    width: 1.78,
    outline: [
      [-1.94, 0.3],
      [-2.0, 0.76],
      [-1.86, 1.06],
      [-1.62, 1.44],
      [-0.5, 1.5],
      [0.3, 1.44],
      [0.86, 1.06],
      [1.6, 0.94],
      [1.96, 0.8],
      [2.0, 0.5],
      [1.82, 0.28],
    ],
    glass: [
      [-1.56, 1.08],
      [-1.4, 1.42],
      [-0.5, 1.47],
      [0.24, 1.4],
      [0.78, 1.08],
    ],
    wheel: { front: 1.28, rear: -1.28, x: 0.82, r: 0.33 },
  },
  muscle: {
    width: 1.96,
    outline: [
      [-2.36, 0.3],
      [-2.42, 0.8],
      [-2.2, 1.02],
      [-1.4, 1.06],
      [-0.82, 1.38],
      [0.1, 1.4],
      [0.82, 1.02],
      [1.9, 0.94],
      [2.34, 0.82],
      [2.42, 0.5],
      [2.2, 0.26],
    ],
    glass: [
      [-1.32, 1.08],
      [-0.8, 1.35],
      [0.06, 1.37],
      [0.74, 1.04],
    ],
    wheel: { front: 1.5, rear: -1.5, x: 0.9, r: 0.37 },
  },
  gt: {
    width: 1.94,
    outline: [
      [-2.42, 0.3],
      [-2.48, 0.7],
      [-2.26, 0.92],
      [-1.5, 0.96],
      [-0.9, 1.28],
      [0.1, 1.3],
      [0.86, 0.94],
      [1.96, 0.86],
      [2.42, 0.72],
      [2.48, 0.46],
      [2.26, 0.24],
    ],
    glass: [
      [-1.42, 0.98],
      [-0.86, 1.25],
      [0.06, 1.27],
      [0.78, 0.96],
    ],
    wheel: { front: 1.52, rear: -1.52, x: 0.88, r: 0.35 },
  },
  classic: {
    width: 1.84,
    outline: [
      [-2.3, 0.34],
      [-2.36, 0.86],
      [-2.14, 1.06],
      [-1.44, 1.1],
      [-1.0, 1.44],
      [0.06, 1.46],
      [0.72, 1.08],
      [1.7, 1.0],
      [2.2, 0.9],
      [2.3, 0.56],
      [2.06, 0.3],
    ],
    glass: [
      [-1.36, 1.12],
      [-0.98, 1.41],
      [0.02, 1.43],
      [0.64, 1.1],
    ],
    wheel: { front: 1.44, rear: -1.44, x: 0.84, r: 0.36 },
  },
  hyper: {
    width: 2.0,
    outline: [
      [-2.2, 0.24],
      [-2.3, 0.6],
      [-2.1, 0.82],
      [-1.4, 0.88],
      [-0.78, 1.14],
      [0.1, 1.16],
      [0.8, 0.84],
      [1.9, 0.76],
      [2.3, 0.62],
      [2.34, 0.36],
      [2.1, 0.2],
    ],
    glass: [
      [-1.32, 0.9],
      [-0.74, 1.11],
      [0.06, 1.13],
      [0.72, 0.86],
    ],
    wheel: { front: 1.44, rear: -1.44, x: 0.92, r: 0.36 },
  },
};

function profileGeometry(outline, width) {
  const shape = new THREE.Shape();
  shape.moveTo(outline[0][0], outline[0][1]);
  shape.lineTo(outline[1][0], outline[1][1]);
  const top = outline
    .slice(2, outline.length - 1)
    .map((p) => new THREE.Vector2(p[0], p[1]));
  shape.splineThru(top);
  const last = outline[outline.length - 1];
  shape.lineTo(last[0], last[1]);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelSize: 0.055,
    bevelThickness: 0.055,
    bevelSegments: 2,
    curveSegments: 10,
    steps: 1,
  });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function contactShadow() {
  if (typeof document === "undefined") return null;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(0,0,0,0.55)");
  grad.addColorStop(0.6, "rgba(0,0,0,0.22)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCar({ type = "sedan", paint = "#1fd3b5", metal = true, detail = "high" }) {
  const spec = SHAPES[type] || SHAPES.sedan;
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(paint),
    metalness: metal ? 0.55 : 0.3,
    roughness: metal ? 0.32 : 0.66,
    clearcoat: metal ? 1 : 0.12,
    clearcoatRoughness: metal ? 0.04 : 0.42,
    envMapIntensity: 1.2,
  });
  const flake = flakeNormal();
  if (flake) {
    flake.repeat.set(12, 12);
    paintMat.normalMap = flake;
    paintMat.normalScale = new THREE.Vector2(metal ? 0.16 : 0.06, metal ? 0.16 : 0.06);
  }

  const body = new THREE.Mesh(profileGeometry(spec.outline, spec.width), paintMat);
  body.castShadow = true;
  body.receiveShadow = true;
  bodyGroup.add(body);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#20262e",
    metalness: 0.1,
    roughness: 0.06,
    transparent: true,
    opacity: 0.62,
    envMapIntensity: 1.5,
  });
  const glassGeo = profileGeometry(spec.glass, spec.width + 0.03);
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glassGroupAdd(bodyGroup, glass);

  const trimMat = new THREE.MeshStandardMaterial({ color: "#14161a", roughness: 0.45, metalness: 0.5 });

  // Farlar
  const headMat = new THREE.MeshStandardMaterial({
    color: "#f4f7ff",
    emissive: new THREE.Color("#dbe8ff"),
    emissiveIntensity: 2.2,
    roughness: 0.25,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: "#3a0a0a",
    emissive: new THREE.Color("#ff2d1f"),
    emissiveIntensity: 0.65,
    roughness: 0.35,
  });

  const lightGeo = new THREE.BoxGeometry(0.46, 0.16, 0.1);
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: "#0b1016",
    roughness: 0.07,
    metalness: 0.25,
    clearcoat: 1,
    transparent: true,
    opacity: 0.85,
  });
  for (const sx of [-1, 1]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.07), trimMat);
    housing.position.set(sx * spec.width * 0.3, 0.7, 2.16);
    bodyGroup.add(housing);

    const hl = new THREE.Mesh(lightGeo, headMat);
    hl.position.set(sx * spec.width * 0.3, 0.7, 2.14);
    bodyGroup.add(hl);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.04), lensMat);
    lens.position.set(sx * spec.width * 0.3, 0.7, 2.2);
    bodyGroup.add(lens);

    const tailHousing = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.06), trimMat);
    tailHousing.position.set(sx * spec.width * 0.3, 0.78, -2.18);
    bodyGroup.add(tailHousing);

    const tl = new THREE.Mesh(lightGeo, brakeMat);
    tl.position.set(sx * spec.width * 0.3, 0.78, -2.2);
    bodyGroup.add(tl);
  }
  if (type === "gt" || type === "hyper" || type === "muscle") {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.5, 0.06, 0.04), brakeMat);
    bar.position.set(0, 0.78, -2.21);
    bodyGroup.add(bar);
  }

  // Izgara + difüzör
  const grille = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.62, 0.16, 0.08), trimMat);
  grille.position.set(0, 0.52, 2.2);
  bodyGroup.add(grille);

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.7, 0.1, 0.2), trimMat);
  diffuser.position.set(0, 0.34, -2.24);
  bodyGroup.add(diffuser);

  // Egzoz
  const exhaustGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.16, 8);
  const exhausts = [];
  for (const sx of [-0.34, 0.34]) {
    const ex = new THREE.Mesh(exhaustGeo, trimMat);
    ex.rotation.x = Math.PI / 2;
    ex.position.set(sx, 0.34, -2.3);
    bodyGroup.add(ex);
    exhausts.push(ex);
  }

  if (detail !== "low") {
    // Aynalar: kol + gövde rengi kapak + cam
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.05), trimMat);
      arm.position.set(sx * (spec.width / 2 + 0.03), 1.0, 0.62);
      bodyGroup.add(arm);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.1), paintMat);
      mirror.position.set(sx * (spec.width / 2 + 0.09), 1.02, 0.58);
      bodyGroup.add(mirror);
      const mirrorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.07), glassMat);
      mirrorGlass.position.set(sx * (spec.width / 2 + 0.16), 1.02, 0.56);
      bodyGroup.add(mirrorGlass);
    }

    // Kapı kolları, marşpiyeller ve kapı dikişleri
    const handleGeo = new THREE.BoxGeometry(0.04, 0.05, 0.2);
    for (const sx of [-1, 1]) {
      for (const zz of [-0.45, 0.6]) {
        const handle = new THREE.Mesh(handleGeo, trimMat);
        handle.position.set(sx * (spec.width / 2 + 0.015), 0.84, zz);
        bodyGroup.add(handle);
      }
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 2.7), trimMat);
      skirt.position.set(sx * (spec.width / 2 + 0.005), 0.34, -0.1);
      bodyGroup.add(skirt);
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.5, 0.02), trimMat);
      seam.position.set(sx * (spec.width / 2 + 0.01), 0.8, 0.05);
      bodyGroup.add(seam);
    }

    // Plakalar
    const plateMat = new THREE.MeshStandardMaterial({ color: "#e6eaf0", roughness: 0.55, metalness: 0.08 });
    const plateGeo = new THREE.BoxGeometry(0.42, 0.11, 0.03);
    const frontPlate = new THREE.Mesh(plateGeo, plateMat);
    frontPlate.position.set(0, 0.46, 2.24);
    bodyGroup.add(frontPlate);
    const rearPlate = new THREE.Mesh(plateGeo, plateMat);
    rearPlate.position.set(0, 0.54, -2.3);
    bodyGroup.add(rearPlate);

    // Kaput havalandırmaları (spor tipler)
    if (type === "muscle" || type === "gt" || type === "hyper") {
      for (const sx of [-0.22, 0.22]) {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.3), trimMat);
        vent.position.set(sx, 1.02, 1.5);
        bodyGroup.add(vent);
      }
    }
    // Spoiler (spor tipler)
    if (type === "hyper" || type === "muscle" || type === "gt") {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.82, 0.06, 0.3), trimMat);
      wing.position.set(0, type === "hyper" ? 0.98 : 1.08, -2.02);
      bodyGroup.add(wing);
      for (const sx of [-0.6, 0.6]) {
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.1), trimMat);
        stand.position.set(sx, type === "hyper" ? 0.88 : 0.98, -2.02);
        bodyGroup.add(stand);
      }
    }
  }

  // Tekerlekler
  const w = spec.wheel;
  const tireMat = new THREE.MeshStandardMaterial({ color: "#151517", roughness: 0.94 });
  const tread = treadBump();
  if (tread) {
    tread.repeat.set(1, 2);
    tireMat.bumpMap = tread;
    tireMat.bumpScale = 0.5;
  }
  const caliperMat = new THREE.MeshStandardMaterial({ color: "#c8321f", metalness: 0.6, roughness: 0.34 });
  const caliperGeo = new THREE.BoxGeometry(0.1, 0.18, 0.11);
  const rimMat = new THREE.MeshStandardMaterial({
    color: "#b9bfc6",
    metalness: 1,
    roughness: 0.25,
  });
  const discMat = new THREE.MeshStandardMaterial({
    color: "#4b5158",
    metalness: 0.9,
    roughness: 0.45,
    emissive: new THREE.Color("#ff3d1f"),
    emissiveIntensity: 0,
  });
  const seg = detail === "low" ? 12 : 20;

  const tireGeo = new THREE.CylinderGeometry(w.r, w.r, 0.27, seg, 1);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(w.r * 0.62, w.r * 0.62, 0.29, seg, 1);
  rimGeo.rotateZ(Math.PI / 2);
  const discGeo = new THREE.CylinderGeometry(w.r * 0.5, w.r * 0.5, 0.3, seg, 1);
  discGeo.rotateZ(Math.PI / 2);

  const wheels = [];
  const frontPivots = [];
  const layout = [
    { key: "fl", x: -w.x, z: w.front, front: true },
    { key: "fr", x: w.x, z: w.front, front: true },
    { key: "rl", x: -w.x, z: w.rear, front: false },
    { key: "rr", x: w.x, z: w.rear, front: false },
  ];

  for (const item of layout) {
    const pivot = new THREE.Group();
    pivot.position.set(item.x, w.r, item.z);
    const spin = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    spin.add(tire);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    spin.add(rim);
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.x = item.x > 0 ? -0.03 : 0.03;
    spin.add(disc);
    const caliper = new THREE.Mesh(caliperGeo, caliperMat);
    caliper.position.set(item.x > 0 ? 0.02 : -0.02, w.r * 0.44, 0);
    spin.add(caliper);
    if (detail !== "low") {
      const spokeGeo = new THREE.BoxGeometry(0.05, w.r * 1.05, 0.08);
      for (let k = 0; k < 5; k++) {
        const spoke = new THREE.Mesh(spokeGeo, rimMat);
        spoke.rotation.x = (k / 5) * Math.PI * 2;
        spoke.position.x = item.x > 0 ? 0.07 : -0.07;
        spin.add(spoke);
      }
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12), rimMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = item.x > 0 ? 0.1 : -0.1;
      spin.add(cap);
    }
    pivot.add(spin);
    group.add(pivot);
    wheels.push(spin);
    if (item.front) frontPivots.push(pivot);
  }

  // --- Kokpit, sürücü ve yarış detayları (yüksek detay) ---------------------
  let steering = null;
  const flames = [];
  if (detail !== "low") {
    const seatMat = new THREE.MeshStandardMaterial({ color: "#1b1c1f", roughness: 0.88 });
    const beltMat = new THREE.MeshStandardMaterial({ color: "#b8332a", roughness: 0.7 });
    const skinMat = new THREE.MeshStandardMaterial({ color: "#2a2622", roughness: 0.85 });

    for (const sx of [-0.34, 0.34]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.5), seatMat);
      base.position.set(sx, 0.76, -0.1);
      bodyGroup.add(base);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.12), seatMat);
      back.position.set(sx, 0.98, -0.4);
      back.rotation.x = -0.18;
      bodyGroup.add(back);
      const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.14), seatMat);
      bolster.position.set(sx + (sx > 0 ? 0.2 : -0.2), 0.98, -0.38);
      bodyGroup.add(bolster);
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.02), beltMat);
      belt.position.set(sx, 0.98, -0.33);
      belt.rotation.x = -0.18;
      bodyGroup.add(belt);
    }

    // Sürücü: gövde + kask
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.24, 4, 8), skinMat);
    torso.position.set(-0.34, 0.98, -0.26);
    torso.rotation.x = -0.12;
    bodyGroup.add(torso);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), paintMat);
    helmet.position.set(-0.34, 1.2, -0.28);
    bodyGroup.add(helmet);
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 10, 0, Math.PI), glassMat);
    visor.position.copy(helmet.position);
    visor.rotation.y = -Math.PI / 2;
    bodyGroup.add(visor);

    // Direksiyon (simit + kolon)
    steering = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.026, 8, 18), trimMat);
    steering.position.set(-0.34, 0.97, 0.32);
    steering.rotation.x = -1.05;
    bodyGroup.add(steering);
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 6), trimMat);
    column.position.set(-0.34, 0.93, 0.42);
    column.rotation.x = Math.PI / 2 - 0.25;
    bodyGroup.add(column);

    // Gösterge paneli ve orta konsol
    const dash = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.8, 0.16, 0.26), trimMat);
    dash.position.set(0, 0.9, 0.62);
    bodyGroup.add(dash);
    const cluster = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.09),
      new THREE.MeshStandardMaterial({
        color: "#0d1116",
        emissive: new THREE.Color("#d3ab5e"),
        emissiveIntensity: 0.85,
        roughness: 0.4,
      })
    );
    cluster.position.set(-0.34, 0.92, 0.5);
    cluster.rotation.x = -1.05;
    bodyGroup.add(cluster);

    // Yarış tipi araçlarda roll cage
    if (type === "hyper" || type === "gt" || type === "muscle") {
      const cageMat = new THREE.MeshStandardMaterial({ color: "#c9c4b6", roughness: 0.4, metalness: 0.7 });
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.024, 6, 12, Math.PI), cageMat);
      hoop.position.set(0, 0.86, -0.42);
      hoop.rotation.y = Math.PI / 2;
      bodyGroup.add(hoop);
      for (const sx of [-1, 1]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 1.1), cageMat);
        bar.position.set(sx * 0.34, 1.12, 0.02);
        bar.rotation.x = 0.06;
        bodyGroup.add(bar);
      }
    }

    // Kapı numarası (yuvarlak zemin + numara)
    const numberTex = numberDecal("01");
    if (numberTex) {
      const decalMat = new THREE.MeshStandardMaterial({
        map: numberTex,
        transparent: true,
        roughness: 0.5,
      });
      for (const sx of [-1, 1]) {
        const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), decalMat);
        decal.position.set(sx * (spec.width / 2 + 0.012), 0.82, -0.12);
        decal.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        bodyGroup.add(decal);
      }
    }

    // Egzoz alevleri (nitro) — motor çalışırken gizli
    const flameMat = new THREE.MeshBasicMaterial({
      color: "#ffb347",
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const ex of exhausts) {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.5, 8), flameMat);
      flame.position.copy(ex.position);
      flame.position.z -= 0.3;
      flame.rotation.x = -Math.PI / 2;
      flame.visible = false;
      bodyGroup.add(flame);
      flames.push(flame);
    }
  }

  const shadowTex = contactShadow();
  let shadow = null;
  if (shadowTex) {
    shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.width + 1.5, 5.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.9,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    group.add(shadow);
  }

  group.userData = {
    bodyGroup,
    wheels,
    frontPivots,
    brakeMat,
    paintMat,
    glassMat,
    shadow,
    radius: w.r,
    steering,
    discMat,
    flames,
    headMat,
  };

  return group;
}

function glassGroupAdd(parent, mesh) {
  mesh.castShadow = false;
  mesh.renderOrder = 1;
  parent.add(mesh);
}

export function setCarPaint(group, hex, metal) {
  const mat = group?.userData?.paintMat;
  if (!mat) return;
  mat.color.set(hex);
  mat.metalness = metal ? 0.55 : 0.3;
  mat.roughness = metal ? 0.32 : 0.66;
  mat.clearcoat = metal ? 1 : 0.12;
  mat.clearcoatRoughness = metal ? 0.04 : 0.42;
  mat.needsUpdate = true;
}

export function disposeObject(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    const material = obj.material;
    if (!material) return;
    const list = Array.isArray(material) ? material : [material];
    for (const mat of list) {
      for (const value of Object.values(mat)) {
        if (value && value.isTexture) value.dispose();
      }
      mat.dispose();
    }
  });
}