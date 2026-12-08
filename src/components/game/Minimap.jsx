import { useEffect, useRef } from "react";

export default function Minimap({ engineRef, size = 96 }) {
  const canvasRef = useRef(null);
  const boundsRef = useRef(null);

  useEffect(() => {
    let raf;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      const eng = engineRef.current;
      if (!canvas || !eng) return;
      const data = eng.getMinimapData?.();
      if (!data) return;

      if (!boundsRef.current || boundsRef.current.n !== data.path.length) {
        let minX = Infinity;
        let maxX = -Infinity;
        let minZ = Infinity;
        let maxZ = -Infinity;
        data.path.forEach((p) => {
          minX = Math.min(minX, p.x);
          maxX = Math.max(maxX, p.x);
          minZ = Math.min(minZ, p.z);
          maxZ = Math.max(maxZ, p.z);
        });
        boundsRef.current = { minX, maxX, minZ, maxZ, n: data.path.length };
      }

      const b = boundsRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const px = size * dpr;
      if (canvas.width !== px) {
        canvas.width = px;
        canvas.height = px;
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const pad = 10;
      const w = b.maxX - b.minX || 1;
      const h = b.maxZ - b.minZ || 1;
      const scale = Math.min((size - pad * 2) / w, (size - pad * 2) / h);
      const ox = (size - w * scale) / 2 - b.minX * scale;
      const oy = (size - h * scale) / 2 - b.minZ * scale;
      const tx = (x) => x * scale + ox;
      const ty = (z) => z * scale + oy;

      ctx.beginPath();
      data.path.forEach((p, i) => {
        const X = tx(p.x);
        const Y = ty(p.z);
        if (i === 0) ctx.moveTo(X, Y);
        else ctx.lineTo(X, Y);
      });
      ctx.closePath();
      ctx.strokeStyle = "rgba(255,255,255,0.32)";
      ctx.lineWidth = 2.4;
      ctx.lineJoin = "round";
      ctx.stroke();

      data.cars.forEach((c) => {
        const X = tx(c.x);
        const Y = ty(c.z);
        ctx.beginPath();
        ctx.arc(X, Y, c.isPlayer ? 3.6 : 2.4, 0, Math.PI * 2);
        ctx.fillStyle = c.isPlayer ? "#f5b93f" : "rgba(45,225,194,0.85)";
        ctx.fill();
        if (c.isPlayer) {
          ctx.beginPath();
          ctx.arc(X, Y, 6, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(245,185,63,0.45)";
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      });
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [engineRef, size]);

  return (
    <div className="glass rounded-xl p-1.5">
      <canvas ref={canvasRef} style={{ width: size, height: size }} className="block" />
    </div>
  );
}