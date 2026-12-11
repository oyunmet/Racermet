import * as THREE from "three";

// --- paylaşılan malzemeler (tek sefer oluşturulur) ---
const tireMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.95, metalness: 0.05 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0xc3c8d0, roughness: 0.28, metalness: 1 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.55, metalness: 0.7 });
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x0a1420,
  roughness: 0.06,
  metalness: 0.4,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
  transparent: true,
  opacity: 0.78,
});
const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d6, emissiveIntensity: 2.6, roughness: 0.2 });
const tailMat = new THREE.MeshStandardMaterial({ color: 0x2a0006, emissive: 0xff2233, emissiveIntensity: 2.2, roughness: 0.3 });
const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd7dbe0, roughness: 0.15, metalness: 1 });
const discMat = new THREE.MeshStandardMaterial({ color: 0x8d939c, roughness: 0.42, metalness: 1 });
const caliperMat = new THREE.MeshStandardMaterial({ color: 0xb4342c, roughness: 0.45, metalness: 0.5 });
const plateMat = new THREE.MeshStandardMaterial({ color: 0xe9ecf2, emissive: 0x22262e, roughness: 0.5 });

const SHAPES = {
  hatch: { L: 4.2, W: 1.88, H: 1.44, wheelR: 0.34, front: 1.32, rear: -1.34, track: 0.84, wing: false },
  coupe: { L: 4.66, W: 1.94, H: 1.3, wheelR: 0.35, front: 1.44, rear: -1.44, track: 0.88, wing: true },
  sedan: { L: 4.92, W: 1.96, H: 1.5, wheelR: 0.36, front: 1.54, rear: -1.5, track: 0.88, wing: false },
  suv: { L: 4.86, W: 2.0, H: 1.74, wheelR: 0.42, front: 1.5, rear: -1.48, track: 0.92, wing: false },
  hyper: { L: 4.72, W: 2.02, H: 1.16, wheelR: 0.36, front: 1.5, rear: -1.46, track: 0.94, wing: true },
};

function hullGeometry(s) {
  const { L, W, H } = s;
  const belt = H * 0.62;
  const shape = new THREE.Shape();
  shape.moveTo(-L * 0.46, 0.13);
  shape.lineTo(-L * 0.5, 0.22);
  shape.lineTo(-L * 0.5, belt * 0.8);
  shape.splineThru([
    new THREE.Vector2(-L * 0.44, belt),
    new THREE.Vector2(-L * 0.22, belt * 1.03),
    new THREE.Vector2(L * 0.08, belt * 1.01),
    new THREE.Vector2(L * 0.34, belt * 0.9),
    new THREE.Vector2(L * 0.46, belt * 0.72),
    new THREE.Vector2(L * 0.5, belt * 0.46),
  ]);
  shape.lineTo(L * 0.5, 0.22);
  shape.lineTo(L * 0.46, 0.13);
  shape.lineTo(L * 0.3, 0.07);
  shape.lineTo(-L * 0.3, 0.07);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: W * 0.9,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.09,
    bevelSegments: 3,
    curveSegments: 16,
    steps: 1,
  });
  geo.translate(0, 0, -W * 0.45);
  return geo;
}

function cabinGeometry(s) {
  const { L, W, H } = s;
  const belt = H * 0.6;
  const shape = new THREE.Shape();
  shape.moveTo(-L * 0.3, belt);
  shape.splineThru([
    new THREE.Vector2(-L * 0.16, H * 0.94),
    new THREE.Vector2(0, H),
    new THREE.Vector2(L * 0.1, H * 0.96),
    new THREE.Vector2(L * 0.26, belt),
  ]);
  shape.lineTo(-L * 0.3, belt);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: W * 0.76,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.translate(0, 0, -W * 0.38);
  return geo;
}

function buildWheel(radius, width, simple) {
  const container = new THREE.Group();
  const spin = new THREE.Group();
  container.add(spin);

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), tireMat);
  tire.rotation.x = Math.PI / 2;
  spin.add(tire);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.66, radius * 0.66, width * 1.02, 20), rimMat);
  rim.rotation.x = Math.PI / 2;
  spin.add(rim);

  if (!simple) {
    for (let i = 0; i < 10; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.0, radius * 0.075, width * 0.18), rimMat);
      spoke.rotation.z = (i / 10) * Math.PI * 2;
      spin.add(spoke);
    }
    // jant dudak (krom çember)
    const lip = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.655, radius * 0.042, 8, 26), rimMat);
    lip.position.z = width * 0.5;
    spin.add(lip);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, width * 0.16, 18), discMat);
    disc.rotation.x = Math.PI / 2;
    spin.add(disc);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.17, radius * 0.17, width * 1.08, 12), darkMat);
    cap.rotation.x = Math.PI / 2;
    spin.add(cap);
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.3, radius * 0.5, width * 0.26), caliperMat);
    caliper.position.set(0, radius * 0.34, 0);
    container.add(caliper);
  }

  return { container, spin };
}

export function buildCar(spec, opts = {}) {
  const simple = !!opts.simple;
  const s = SHAPES[spec.body] || SHAPES.coupe;
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.color || "#1b1d22"),
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.4,
  });

  const hull = new THREE.Mesh(hullGeometry(s), bodyMat);
  hull.position.y = 0.11;
  group.add(hull);

  const cabin = new THREE.Mesh(cabinGeometry(s), glassMat);
  cabin.position.y = 0.11;
  group.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(s.L * 0.34, 0.07, s.W * 0.7), bodyMat);
  roof.position.set(-s.L * 0.03, s.H + 0.09, 0);
  group.add(roof);

  // ön ızgara + splitter
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.14, s.H * 0.22, s.W * 0.54), darkMat);
  grille.position.set(s.L * 0.52, s.H * 0.36, 0);
  group.add(grille);

  // ızgara krom çıtaları
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.032, s.W * 0.5), chromeMat);
    slat.position.set(s.L * 0.6, s.H * 0.36 + (i - 1) * 0.085, 0);
    group.add(slat);
  }

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, s.W * 0.92), darkMat);
  splitter.position.set(s.L * 0.47, 0.13, 0);
  group.add(splitter);

  // farlar
  const headGeo = new THREE.BoxGeometry(0.18, 0.16, s.W * 0.26);
  [-1, 1].forEach((side) => {
    const hl = new THREE.Mesh(headGeo, headMat);
    hl.position.set(s.L * 0.52, s.H * 0.52, side * s.W * 0.28);
    group.add(hl);
  });

  // arka stop kümeleri + ince bağlantı bandı
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, s.W * 0.52), tailMat);
  tailBar.position.set(-s.L * 0.525, s.H * 0.56, 0);
  group.add(tailBar);
  [-1, 1].forEach((side) => {
    const cluster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, s.W * 0.3), tailMat);
    cluster.position.set(-s.L * 0.53, s.H * 0.56, side * s.W * 0.3);
    group.add(cluster);
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.21, s.W * 0.34), chromeMat);
    bezel.position.set(-s.L * 0.57, s.H * 0.56, side * s.W * 0.3);
    group.add(bezel);
  });

  if (!simple) {
    // aynalar
    [-1, 1].forEach((side) => {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.24), bodyMat);
      mirror.position.set(s.L * 0.12, s.H * 0.72, side * s.W * 0.54);
      group.add(mirror);
      const mGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.2), glassMat);
      mGlass.position.set(s.L * 0.12 - 0.08, s.H * 0.72, side * s.W * 0.54);
      group.add(mGlass);
    });

    // A / B / C direkleri (cam bölmeleri)
    [[s.L * 0.19, 0.3], [-s.L * 0.04, 0.34], [-s.L * 0.26, 0.29]].forEach(([px, hh]) => {
      [-1, 1].forEach((side) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, s.H * hh, 0.07), bodyMat);
        pillar.position.set(px, s.H * 0.78, side * s.W * 0.375);
        group.add(pillar);
      });
    });

    // sis farı, kapı çizgisi, plaka, anten
    [-1, 1].forEach((side) => {
      const fog = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, s.W * 0.13), headMat);
      fog.position.set(s.L * 0.51, 0.34, side * s.W * 0.32);
      group.add(fog);

      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.02, s.H * 0.28, s.W * 0.04), darkMat);
      seam.position.set(-s.L * 0.06, s.H * 0.34, side * s.W * 0.49);
      group.add(seam);
    });

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.44), plateMat);
    plate.position.set(-s.L * 0.53, 0.44, 0);
    group.add(plate);

    const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.42), plateMat);
    frontPlate.position.set(s.L * 0.525, 0.3, 0);
    group.add(frontPlate);

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.05), darkMat);
    fin.position.set(-s.L * 0.2, s.H + 0.13, 0);
    group.add(fin);

    // marşpiyel
    [-1, 1].forEach((side) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(s.L * 0.5, 0.09, 0.1), darkMat);
      skirt.position.set(0, 0.16, side * s.W * 0.47);
      group.add(skirt);
    });

    // egzoz
    [-1, 1].forEach((side) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 10), chromeMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(-s.L * 0.5, 0.24, side * s.W * 0.2);
      group.add(pipe);
    });

    // difüzör
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, s.W * 0.86), darkMat);
    diffuser.position.set(-s.L * 0.48, 0.16, 0);
    group.add(diffuser);

    // kapı kolları + krom bel çizgisi
    [-1, 1].forEach((side) => {
      [s.L * 0.02, -s.L * 0.17].forEach((hx) => {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.045, s.W * 0.05), chromeMat);
        handle.position.set(hx, s.H * 0.6, side * s.W * 0.49);
        group.add(handle);
      });
      const trim = new THREE.Mesh(new THREE.BoxGeometry(s.L * 0.52, 0.022, s.W * 0.04), chromeMat);
      trim.position.set(-s.L * 0.02, s.H * 0.648, side * s.W * 0.49);
      group.add(trim);
    });

    // ön tampon havalandırmaları
    [-1, 1].forEach((side) => {
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.1, s.H * 0.11, s.W * 0.16), darkMat);
      intake.position.set(s.L * 0.515, 0.3, side * s.W * 0.36);
      group.add(intake);
    });

    // geri vites lambası
    const reverse = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, s.W * 0.12), plateMat);
    reverse.position.set(-s.L * 0.525, s.H * 0.42, 0);
    group.add(reverse);

    // yan vurgu çizgisi
    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.accent || "#f2c25c"),
      emissive: new THREE.Color(spec.accent || "#f2c25c"),
      emissiveIntensity: 0.35,
      roughness: 0.4,
      metalness: 0.6,
    });
    [-1, 1].forEach((side) => {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(s.L * 0.62, 0.03, s.W * 0.04), accentMat);
      stripe.position.set(0, s.H * 0.46, side * s.W * 0.49);
      group.add(stripe);
    });

    // kanat
    if (s.wing) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, s.W * 0.86), darkMat);
      wing.position.set(-s.L * 0.44, s.H * 0.78, 0);
      group.add(wing);
      [-1, 1].forEach((side) => {
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.2, 0.07), darkMat);
        stand.position.set(-s.L * 0.44, s.H * 0.68, side * s.W * 0.3);
        group.add(stand);

        // kaput havalandırması
        const vent = new THREE.Mesh(new THREE.BoxGeometry(s.L * 0.14, 0.02, s.W * 0.15), darkMat);
        vent.position.set(s.L * 0.3, s.H * 0.57, side * s.W * 0.19);
        group.add(vent);
      });
    }
  }

  // tekerlekler
  const wheels = [];
  const positions = [
    [s.front, s.track, "front"],
    [s.front, -s.track, "front"],
    [s.rear, s.track, "rear"],
    [s.rear, -s.track, "rear"],
  ];
  positions.forEach(([x, z, kind]) => {
    const w = buildWheel(s.wheelR, 0.26, simple);
    w.container.position.set(x, s.wheelR, z);
    w.kind = kind;
    group.add(w.container);
    wheels.push(w);
  });

  // çamurluk kemerleri (gövde yüzeyinde koyu kemer)
  const archMat = new THREE.MeshStandardMaterial({
    color: 0x0c0d10,
    roughness: 0.9,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const archGeo = new THREE.RingGeometry(s.wheelR * 1.02, s.wheelR * 1.34, 20, 1, 0, Math.PI);
  positions.forEach(([x, z]) => {
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.position.set(x, s.wheelR, z > 0 ? s.W * 0.492 : -s.W * 0.492);
    if (z < 0) arch.rotation.y = Math.PI;
    group.add(arch);
  });

  // nitro alevleri
  const flames = new THREE.Group();
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x7fd4ff,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  [-1, 1].forEach((side) => {
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 8), flameMat);
    outer.rotation.z = Math.PI / 2;
    outer.position.set(-s.L * 0.5 - 0.42, 0.24, side * s.W * 0.2);
    flames.add(outer);
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 6), coreMat);
    core.rotation.z = Math.PI / 2;
    core.position.set(-s.L * 0.5 - 0.26, 0.24, side * s.W * 0.2);
    flames.add(core);
  });
  flames.visible = false;
  group.add(flames);

  // sahte gölge
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(s.L * 1.15, s.W * 1.35),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // uzunluk ekseni x -> dünya -z yönüne çevir
  group.rotation.y = Math.PI / 2;

  return {
    group,
    wheels,
    bodyMat,
    flames,
    shadow,
    setSteer(angle) {
      wheels.forEach((w) => {
        if (w.kind === "front") w.container.rotation.y = angle;
      });
    },
    spinWheels(delta) {
      wheels.forEach((w) => {
        w.spin.rotation.z -= delta;
      });
    },
    setColor(hex) {
      bodyMat.color.set(hex);
    },
    dispose() {
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
      bodyMat.dispose();
      archMat.dispose();
    },
  };
}

export function makeEnvTexture() {
  const size = 128;
  const faces = [];
  for (let i = 0; i < 6; i++) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    if (i === 2) {
      const g = ctx.createLinearGradient(0, 0, 0, size);
      g.addColorStop(0, "#f2f7ff");
      g.addColorStop(1, "#a9c1dc");
      ctx.fillStyle = g;
    } else if (i === 3) {
      ctx.fillStyle = "#0d0f13";
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, size);
      g.addColorStop(0, "#cfe0f2");
      g.addColorStop(0.48, "#93a7bc");
      g.addColorStop(0.53, "#39404a");
      g.addColorStop(1, "#12151a");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      const sun = ctx.createRadialGradient(size * 0.72, size * 0.22, 2, size * 0.72, size * 0.22, size * 0.34);
      sun.addColorStop(0, "rgba(255,250,235,1)");
      sun.addColorStop(1, "rgba(255,250,235,0)");
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, size, size);
      faces.push(c);
      continue;
    }
    ctx.fillRect(0, 0, size, size);
    faces.push(c);
  }
  const tex = new THREE.CubeTexture(faces);
  tex.needsUpdate = true;
  return tex;
}