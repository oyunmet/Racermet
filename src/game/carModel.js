import * as THREE from "three";

let shadowTexture = null;
let glowTexture = null;
let rimTexture = null;

function getShadowTexture() {
  if (shadowTexture) return shadowTexture;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(0,0,0,0.7)");
  g.addColorStop(0.55, "rgba(0,0,0,0.3)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  shadowTexture = new THREE.CanvasTexture(c);
  return shadowTexture;
}

function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, "rgba(255,255,255,0.9)");
  g.addColorStop(0.35, "rgba(255,255,255,0.32)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTexture = new THREE.CanvasTexture(c);
  return glowTexture;
}

function getRimTexture() {
  if (rimTexture) return rimTexture;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#0d1014";
  ctx.fillRect(0, 0, 128, 128);
  ctx.translate(64, 64);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i / 5) * Math.PI * 2);
    ctx.fillStyle = "#d3dae6";
    ctx.beginPath();
    ctx.moveTo(-7, -8);
    ctx.lineTo(7, -8);
    ctx.lineTo(4.5, -56);
    ctx.lineTo(-4.5, -56);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fillStyle = "#8b93a3";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#f0b23c";
  ctx.fill();
  rimTexture = new THREE.CanvasTexture(c);
  rimTexture.colorSpace = THREE.SRGBColorSpace;
  return rimTexture;
}

export function createCarModel({ body = "#e8b23a", accent = "#1a1c22", detail = true } = {}) {
  const group = new THREE.Group();
  const shell = new THREE.Group();
  group.add(shell);

  const bodyColor = new THREE.Color(body);
  const accentColor = new THREE.Color(accent === body ? "#101318" : accent);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    metalness: 0.7,
    roughness: 0.22,
    envMapIntensity: 1.3,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x14161c, metalness: 0.5, roughness: 0.58 });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x1b1f27,
    metalness: 0.82,
    roughness: 0.26,
    envMapIntensity: 1.1,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    metalness: 0.85,
    roughness: 0.18,
    envMapIntensity: 1.35,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0a1420,
    metalness: 0.98,
    roughness: 0.04,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 1.8,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe4ebf5, metalness: 1, roughness: 0.14 });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6dc });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2b3d });

  const add = (geo, mat, x, y, z, rot) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    shell.add(m);
    return m;
  };

  /* ---------------- ana gövde ---------------- */
  add(new THREE.BoxGeometry(1.9, 0.42, 4.3), bodyMat, 0, 0.57, 0);
  add(new THREE.BoxGeometry(2.0, 0.18, 3.8), carbonMat, 0, 0.35, 0);
  add(new THREE.BoxGeometry(1.74, 0.24, 1.5), bodyMat, 0, 0.76, 1.32);
  add(new THREE.BoxGeometry(1.56, 0.09, 1.2), bodyMat, 0, 0.91, 1.24);
  add(new THREE.BoxGeometry(1.86, 0.3, 1.3), bodyMat, 0, 0.79, -1.46);
  add(new THREE.BoxGeometry(1.34, 0.1, 0.9), carbonMat, 0, 0.9, 1.85);

  // kabin
  add(new THREE.BoxGeometry(1.42, 0.34, 1.5), bodyMat, 0, 1.05, -0.1);
  add(new THREE.BoxGeometry(1.4, 0.5, 0.62), glassMat, 0, 0.99, 0.72, [-0.42, 0, 0]);
  add(new THREE.BoxGeometry(1.38, 0.42, 0.6), glassMat, 0, 0.99, -0.92, [0.36, 0, 0]);
  add(new THREE.BoxGeometry(1.44, 0.3, 1.1), glassMat, 0, 1.0, -0.12);
  add(new THREE.BoxGeometry(1.3, 0.08, 1.24), bodyMat, 0, 1.24, -0.14);
  add(new THREE.BoxGeometry(0.36, 0.1, 0.44), carbonMat, 0, 1.3, -0.5);

  // yan etekler, kapı çizgileri, hava girişleri
  add(new THREE.BoxGeometry(0.22, 0.34, 2.6), accentMat, 0.94, 0.6, -0.1);
  add(new THREE.BoxGeometry(0.22, 0.34, 2.6), accentMat, -0.94, 0.6, -0.1);
  add(new THREE.BoxGeometry(0.05, 0.3, 1.5), darkMat, 0.955, 0.78, 0.2);
  add(new THREE.BoxGeometry(0.05, 0.3, 1.5), darkMat, -0.955, 0.78, 0.2);
  add(new THREE.BoxGeometry(0.1, 0.16, 0.5), carbonMat, 0.98, 0.72, 0.9);
  add(new THREE.BoxGeometry(0.1, 0.16, 0.5), carbonMat, -0.98, 0.72, 0.9);

  // çamurluklar
  if (detail) {
    [
      [0.94, 1.42],
      [-0.94, 1.42],
      [0.94, -1.42],
      [-0.94, -1.42],
    ].forEach(([x, z]) => add(new THREE.BoxGeometry(0.26, 0.3, 1.1), bodyMat, x, 0.56, z));
  }

  // ön splitter + difüzör
  add(new THREE.BoxGeometry(2.02, 0.09, 0.52), carbonMat, 0, 0.28, 1.98);
  add(new THREE.BoxGeometry(1.9, 0.16, 0.46), carbonMat, 0, 0.31, -2.05);
  [-0.5, 0, 0.5].forEach((x) => add(new THREE.BoxGeometry(0.06, 0.26, 0.46), carbonMat, x, 0.35, -2.1));

  // kaput havalandırmaları + kanatlar
  add(new THREE.BoxGeometry(0.48, 0.05, 0.32), carbonMat, 0.32, 0.94, 1.48);
  add(new THREE.BoxGeometry(0.48, 0.05, 0.32), carbonMat, -0.32, 0.94, 1.48);
  add(new THREE.BoxGeometry(0.24, 0.05, 1.1), accentMat, 0, 0.95, 1.32);

  // aynalar
  add(new THREE.BoxGeometry(0.16, 0.04, 0.05), carbonMat, 0.84, 1.0, 0.62);
  add(new THREE.BoxGeometry(0.16, 0.04, 0.05), carbonMat, -0.84, 1.0, 0.62);
  add(new THREE.BoxGeometry(0.2, 0.09, 0.11), accentMat, 0.94, 1.02, 0.62);
  add(new THREE.BoxGeometry(0.2, 0.09, 0.11), accentMat, -0.94, 1.02, 0.62);

  // farlar
  add(new THREE.BoxGeometry(0.48, 0.11, 0.07), headMat, 0.56, 0.74, 2.1);
  add(new THREE.BoxGeometry(0.48, 0.11, 0.07), headMat, -0.56, 0.74, 2.1);
  add(new THREE.BoxGeometry(0.34, 0.035, 0.07), headMat, 0.56, 0.64, 2.11);
  add(new THREE.BoxGeometry(0.34, 0.035, 0.07), headMat, -0.56, 0.64, 2.11);
  add(new THREE.BoxGeometry(0.78, 0.15, 0.07), darkMat, 0, 0.49, 2.1);

  // arka ışık barı + plaka
  const tailBar = add(new THREE.BoxGeometry(1.56, 0.08, 0.06), tailMat, 0, 0.82, -2.13);
  const tailL = add(new THREE.BoxGeometry(0.28, 0.15, 0.06), tailMat, 0.6, 0.73, -2.13);
  const tailR = add(new THREE.BoxGeometry(0.28, 0.15, 0.06), tailMat, -0.6, 0.73, -2.13);
  if (detail) add(new THREE.BoxGeometry(0.5, 0.14, 0.03), chromeMat, 0, 0.52, -2.16);

  // arka kanat
  add(new THREE.BoxGeometry(0.07, 0.4, 0.11), carbonMat, 0.7, 1.05, -1.84);
  add(new THREE.BoxGeometry(0.07, 0.4, 0.11), carbonMat, -0.7, 1.05, -1.84);
  add(new THREE.BoxGeometry(1.96, 0.06, 0.44), accentMat, 0, 1.26, -1.86);
  add(new THREE.BoxGeometry(0.05, 0.18, 0.48), carbonMat, 0.96, 1.26, -1.86);
  add(new THREE.BoxGeometry(0.05, 0.18, 0.48), carbonMat, -0.96, 1.26, -1.86);

  // egzozlar
  const exGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.2, 10);
  exGeo.rotateX(Math.PI / 2);
  add(exGeo, chromeMat, 0.34, 0.43, -2.18);
  add(exGeo, chromeMat, -0.34, 0.43, -2.18);

  // far parlaması
  [0.56, -0.56].forEach((x) => {
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getGlowTexture(),
        color: 0xfff1c8,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    glow.scale.setScalar(1.5);
    glow.position.set(x, 0.74, 2.14);
    shell.add(glow);
  });

  /* ---------------- tekerlekler ---------------- */
  const wheelR = 0.38;
  const wheelW = 0.36;
  const tyreGeo = new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 20);
  tyreGeo.rotateZ(Math.PI / 2);
  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x0b0c0f, metalness: 0.15, roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({
    map: getRimTexture(),
    metalness: 0.95,
    roughness: 0.28,
    envMapIntensity: 1.4,
  });

  const wheels = [];
  const frontPivots = [];
  const layout = [
    [0.94, 1.4, true],
    [-0.94, 1.4, true],
    [0.94, -1.4, false],
    [-0.94, -1.4, false],
  ];
  layout.forEach(([x, z, front]) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, wheelR, z);
    const tyre = new THREE.Mesh(tyreGeo, [tyreMat, rimMat, rimMat]);
    pivot.add(tyre);
    shell.add(pivot);
    wheels.push(tyre);
    if (front) frontPivots.push(pivot);
  });

  /* ---------------- nitro alevleri ---------------- */
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x7fd6ff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flameGeo = new THREE.ConeGeometry(0.13, 0.95, 8);
  flameGeo.rotateX(-Math.PI / 2);
  const flames = [];
  [0.34, -0.34].forEach((x) => {
    const f = new THREE.Mesh(flameGeo, flameMat);
    f.position.set(x, 0.43, -2.46);
    f.visible = false;
    shell.add(f);
    flames.push(f);
  });

  /* ---------------- alt aydınlatma + gölge ---------------- */
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 5.4),
    new THREE.MeshBasicMaterial({
      map: getGlowTexture(),
      color: accentColor,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.06;
  group.add(glow);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 5.1),
    new THREE.MeshBasicMaterial({
      map: getShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.66,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  return { group, shell, wheels, frontPivots, flames, brakeLights: [tailBar, tailL, tailR] };
}