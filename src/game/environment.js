import * as THREE from "three";

/**
 * Procedural equirectangular environment used for realistic metal/paint reflections.
 * Returns a PMREM-filtered texture ready for scene.environment.
 */
export function createEnvMap(renderer, opts = {}) {
  const {
    top = "#2f6bb5",
    mid = "#bcdcf5",
    low = "#6d6a60",
    bottom = "#1a1d22",
    sun = null,
    strips = [],
  } = opts;

  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");

  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top);
  g.addColorStop(0.48, mid);
  g.addColorStop(0.52, low);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  if (sun) {
    const rg = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, sun.r);
    rg.addColorStop(0, "rgba(255,255,255,1)");
    rg.addColorStop(0.45, `rgba(${sun.color || "255,246,220"},0.6)`);
    rg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(sun.x - sun.r, sun.y - sun.r, sun.r * 2, sun.r * 2);
  }

  strips.forEach((s) => {
    const sg = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
    sg.addColorStop(0, "rgba(255,255,255,0)");
    sg.addColorStop(0.5, `rgba(255,255,255,${s.alpha || 0.85})`);
    sg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(s.x, s.y, s.w, s.h);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  tex.dispose();
  pmrem.dispose();
  return env;
}