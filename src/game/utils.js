import * as THREE from "three";

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function angleDiff(a, b) {
  return wrapAngle(b - a);
}

export function seededRandom(seed = 1) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function canvas2d(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d") };
}

function finish(c, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function asphaltTexture() {
  const { c, ctx } = canvas2d(512, 512);
  const rand = seededRandom(7);
  ctx.fillStyle = "#202429";
  ctx.fillRect(0, 0, 512, 512);

  // İnce agrega: asfaltın düz plastik yüzey gibi görünmesini engeller.
  for (let i = 0; i < 26000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const g = 28 + Math.floor(rand() * 38);
    const a = 0.12 + rand() * 0.28;
    ctx.fillStyle = `rgba(${g},${g + 2},${g + 4},${a})`;
    ctx.fillRect(x, y, rand() > 0.92 ? 2 : 1, rand() > 0.92 ? 2 : 1);
  }

  // Yol boyunca uzanan hafif lastik izleri ve fren aşınmaları.
  for (let i = 0; i < 22; i++) {
    const x = 70 + rand() * 372;
    const width = 2 + rand() * 7;
    ctx.strokeStyle = `rgba(8,10,13,${0.035 + rand() * 0.07})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + rand() * 10 - 5, 150, x + rand() * 12 - 6, 350, x + rand() * 8 - 4, 512);
    ctx.stroke();
  }

  // Eski asfalt yama izleri: düşük kontrastlı, tekrarda belli olmayan yüzey kırıkları.
  for (let i = 0; i < 7; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 28 + rand() * 82;
    const h = 18 + rand() * 58;
    ctx.fillStyle = `rgba(12,15,19,${0.07 + rand() * 0.05})`;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "rgba(115,120,126,0.07)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  // Parlak çizgiler yerine mat, ince mineral agrega dokusu.
  for (let i = 0; i < 220; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle = `rgba(125,132,140,${0.025 + rand() * 0.025})`;
    ctx.fillRect(x, y, 1, 1);
  }
  return finish(c, { repeatX: 1, repeatY: 1 });
}

export function grassTexture() {
  const { c, ctx } = canvas2d(512, 512);
  const rand = seededRandom(31);
  ctx.fillStyle = "#536b43";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const green = 62 + Math.floor(rand() * 48);
    ctx.fillStyle = `rgba(${35 + Math.floor(rand() * 18)},${green},${28 + Math.floor(rand() * 15)},${0.12 + rand() * 0.22})`;
    ctx.fillRect(x, y, 1 + rand() * 2, 1 + rand() * 2);
  }
  return finish(c, { repeatX: 24, repeatY: 24 });
}

export function concreteTexture() {
  const { c, ctx } = canvas2d(256, 256);
  const rand = seededRandom(19);
  ctx.fillStyle = "#777b80";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const v = 92 + Math.floor(rand() * 68);
    const a = 0.08 + rand() * 0.16;
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 4},${a})`;
    const size = rand() > 0.96 ? 2 : 1;
    ctx.fillRect(rand() * 256, rand() * 256, size, size);
  }
  for (let i = 0; i < 18; i++) {
    ctx.strokeStyle = "rgba(35,39,43,0.08)";
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    const x = rand() * 256;
    ctx.moveTo(x, 0);
    ctx.lineTo(x + rand() * 8 - 4, 256);
    ctx.stroke();
  }
  return finish(c, { repeatX: 1, repeatY: 1 });
}
export function kerbTexture() {
  const { c, ctx } = canvas2d(16, 64);
  ctx.fillStyle = "#d8cdb4";
  ctx.fillRect(0, 0, 16, 64);
  ctx.fillStyle = "#c8102e";
  ctx.fillRect(0, 0, 16, 32);
  return finish(c, { repeatX: 1, repeatY: 1 });
}

export function dashTexture() {
  const { c, ctx } = canvas2d(16, 128);
  ctx.clearRect(0, 0, 16, 128);
  ctx.fillStyle = "rgba(238,242,248,0.92)";
  ctx.fillRect(4, 0, 8, 74);
  return finish(c, { repeatX: 1, repeatY: 1 });
}

export function checkerTexture(cols = 12, rows = 3) {
  const { c, ctx } = canvas2d(256, 64);
  const cw = 256 / cols;
  const ch = 64 / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#f2f4f8" : "#14161a";
      ctx.fillRect(x * cw, y * ch, cw, ch);
    }
  }
  return finish(c);
}

export function windowTexture(seed = 1, tint = 0) {
  const { c, ctx } = canvas2d(128, 256);
  ctx.fillStyle = "#0a0d14";
  ctx.fillRect(0, 0, 128, 256);
  const rand = seededRandom(seed);
  const cols = 6;
  const rows = 16;
  const cw = 128 / cols;
  const ch = 256 / rows;
  const palette = [
    "rgba(255,214,150,",
    "rgba(255,236,196,",
    "rgba(170,208,255,",
    "rgba(255,180,120,",
  ];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const lit = rand() > 0.42;
      if (!lit) {
        ctx.fillStyle = "rgba(24,32,44,1)";
      } else {
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)] + (0.45 + rand() * 0.55) + ")";
      }
      ctx.fillRect(x * cw + cw * 0.18, y * ch + ch * 0.22, cw * 0.64, ch * 0.5);
    }
  }
  if (tint) {
    ctx.fillStyle = `rgba(255,170,90,${tint})`;
    ctx.globalCompositeOperation = "overlay";
    ctx.fillRect(0, 0, 128, 256);
  }
  return finish(c);
}

export function glowTexture() {
  const { c, ctx } = canvas2d(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,240,210,0.55)");
  g.addColorStop(1, "rgba(255,220,170,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finish(c, { srgb: true });
}

export function smokeTexture() {
  const { c, ctx } = canvas2d(128, 128);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(255,255,255,0.85)");
  g.addColorStop(0.45, "rgba(230,232,236,0.32)");
  g.addColorStop(1, "rgba(220,224,230,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finish(c);
}

export function bannerTexture(text = "APEX ANADOLU") {
  const { c, ctx } = canvas2d(1024, 160);
  ctx.fillStyle = "#0b0e14";
  ctx.fillRect(0, 0, 1024, 160);
  ctx.fillStyle = "#c8102e";
  ctx.fillRect(0, 0, 1024, 12);
  ctx.fillRect(0, 148, 1024, 12);
  ctx.fillStyle = "#f4f6fa";
  ctx.font = "800 74px 'Barlow Condensed', Arial Narrow, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.letterSpacing = "8px";
  ctx.fillText(text, 512, 84);
  return finish(c);
}

export function disposeObject(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose?.();
    const mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
    for (const mat of mats) {
      for (const key of Object.keys(mat)) {
        const value = mat[key];
        if (value && value.isTexture) value.dispose?.();
      }
      mat.dispose?.();
    }
  });
}

export function formatLap(seconds) {
  if (!isFinite(seconds)) return "--:--.--";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const cs = Math.floor((seconds % 1) * 100);
  return `${m}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}