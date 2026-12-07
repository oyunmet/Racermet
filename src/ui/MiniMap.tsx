import { useMemo } from 'react';
import { TRACK } from '../config';
import { trackCurve } from '../track/spline';

const POINTS = Array.from({ length: 81 }, (_, index) => trackCurve.getPointAt(index / 80));
const bounds = POINTS.reduce((result, point) => ({
  minX: Math.min(result.minX, point.x),
  maxX: Math.max(result.maxX, point.x),
  minZ: Math.min(result.minZ, point.z),
  maxZ: Math.max(result.maxZ, point.z),
}), { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });
const pad = 12;
const mapPoint = (x: number, z: number) => ({
  x: pad + ((x - bounds.minX) / (bounds.maxX - bounds.minX)) * (100 - pad * 2),
  y: pad + ((z - bounds.minZ) / (bounds.maxZ - bounds.minZ)) * (100 - pad * 2),
});
const route = POINTS.map((point, index) => `${index ? 'L' : 'M'} ${mapPoint(point.x, point.z).x.toFixed(2)} ${mapPoint(point.x, point.z).y.toFixed(2)}`).join(' ');

export function MiniMap({ progress }: { progress: number }) {
  const marker = useMemo(() => {
    const point = trackCurve.getPointAt(((progress % 1) + 1) % 1);
    return mapPoint(point.x, point.z);
  }, [progress]);

  return <div className="race-minimap" aria-label="Pist haritası">
    <span>MET CIRCUIT / {TRACK.CHECKPOINT_COUNT} CP</span>
    <svg viewBox="0 0 100 100" role="img" aria-label="Oyuncu pist konumu">
      <path d={route} fill="none" stroke="rgba(237,241,234,.18)" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d={route} fill="none" stroke="#d7ddd4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={marker.x} cy={marker.y} r="4" fill="#ff6940" stroke="#fff" strokeWidth="1.5" />
    </svg>
  </div>;
}