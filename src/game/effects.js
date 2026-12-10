import * as THREE from "three";

function makeParticles(scene, { count, color, size, gravity, life, additive }) {
  const positions = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const lives = new Float32Array(count);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setDrawRange(0, count);

  const mat = new THREE.PointsMaterial({
    color,
    size,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  let cursor = 0;
  return {
    burst(x, y, z, amount, spread, power) {
      for (let i = 0; i < amount; i++) {
        const idx = cursor % count;
        cursor++;
        positions[idx * 3] = x;
        positions[idx * 3 + 1] = y;
        positions[idx * 3 + 2] = z;
        vel[idx * 3] = (Math.random() - 0.5) * spread;
        vel[idx * 3 + 1] = Math.random() * spread * 0.8;
        vel[idx * 3 + 2] = (Math.random() - 0.5) * spread * power;
        lives[idx] = life;
      }
      geo.attributes.position.needsUpdate = true;
    },
    update(dt) {
      let dirty = false;
      for (let i = 0; i < count; i++) {
        if (lives[i] <= 0) continue;
        lives[i] -= dt;
        positions[i * 3] += vel[i * 3] * dt;
        positions[i * 3 + 1] += vel[i * 3 + 1] * dt;
        positions[i * 3 + 2] += vel[i * 3 + 2] * dt;
        vel[i * 3 + 1] -= gravity * dt;
        if (lives[i] <= 0) {
          positions[i * 3 + 1] = -999;
        }
        dirty = true;
      }
      if (dirty) geo.attributes.position.needsUpdate = true;
    },
    dispose() {
      scene.remove(points);
      geo.dispose();
      mat.dispose();
    },
  };
}

export function createEffects(scene, camera) {
  const sparks = makeParticles(scene, {
    count: 140,
    color: 0xffc357,
    size: 0.22,
    gravity: 22,
    life: 0.7,
    additive: true,
  });
  const dust = makeParticles(scene, {
    count: 120,
    color: 0xd8d3c8,
    size: 0.42,
    gravity: 6,
    life: 1.1,
    additive: false,
  });

  // hız çizgileri (kamera uzayında)
  const lineCount = 44;
  const lineGeo = new THREE.BufferGeometry();
  const lp = new Float32Array(lineCount * 6);
  const lz = new Float32Array(lineCount);
  for (let i = 0; i < lineCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 3.2 + Math.random() * 5.5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r * 0.6;
    const z = -6 - Math.random() * 40;
    lz[i] = z;
    lp[i * 6] = x;
    lp[i * 6 + 1] = y;
    lp[i * 6 + 2] = z;
    lp[i * 6 + 3] = x;
    lp[i * 6 + 4] = y;
    lp[i * 6 + 5] = z - 3;
  }
  lineGeo.setAttribute("position", new THREE.BufferAttribute(lp, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  lines.frustumCulled = false;
  camera.add(lines);

  return {
    sparks,
    dust,
    updateSpeedLines(dt, intensity) {
      lineMat.opacity = intensity * 0.5;
      if (intensity <= 0.02) return;
      const arr = lineGeo.attributes.position.array;
      const speed = 40 + intensity * 120;
      for (let i = 0; i < lineCount; i++) {
        lz[i] += speed * dt;
        if (lz[i] > -2) lz[i] = -46 - Math.random() * 20;
        const len = 2 + intensity * 6;
        arr[i * 6 + 2] = lz[i];
        arr[i * 6 + 5] = lz[i] - len;
      }
      lineGeo.attributes.position.needsUpdate = true;
    },
    dispose() {
      sparks.dispose();
      dust.dispose();
      camera.remove(lines);
      lineGeo.dispose();
      lineMat.dispose();
    },
  };
}