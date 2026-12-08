export default function TrackShape({ points, stroke = "#f5b93f", className = "", width = 3 }) {
  const xs = points.map((p) => p[0]);
  const zs = points.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  const w = maxX - minX || 1;
  const h = maxZ - minZ || 1;
  const s = 100 / Math.max(w, h);
  const ox = 10 + (100 - w * s) / 2;
  const oy = 10 + (100 - h * s) / 2;
  const d =
    points
      .map(([x, z], i) => `${i === 0 ? "M" : "L"} ${((x - minX) * s + ox).toFixed(1)} ${((z - minZ) * s + oy).toFixed(1)}`)
      .join(" ") + " Z";

  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <path d={d} fill="none" stroke={stroke} strokeOpacity="0.18" strokeWidth={width + 5} strokeLinejoin="round" />
      <path d={d} fill="none" stroke={stroke} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}