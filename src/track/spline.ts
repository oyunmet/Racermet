import * as THREE from 'three';
import { TRACK } from '../config';

const controlPoints = TRACK.CONTROL_POINTS.map((p) => new THREE.Vector3(p[0], p[1], p[2]));

export const trackCurve = new THREE.CatmullRomCurve3(controlPoints);
trackCurve.curveType = 'catmullrom';
trackCurve.closed = true;
const nearestPointScratch = new THREE.Vector3();

export function getTrackStart() {
  const position = trackCurve.getPoint(0);
  const tangent = trackCurve.getTangent(0).normalize();
  return { position, tangent };
}

export function getNearestT(position: THREE.Vector3, samples = 120): number {
  let bestT = 0;
  let bestDist = Infinity;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = trackCurve.getPoint(t, nearestPointScratch);
    const d = p.distanceTo(position);
    if (d < bestDist) {
      bestDist = d;
      bestT = t;
    }
  }
  return bestT;
}

export function getCheckpoints(count = TRACK.CHECKPOINT_COUNT) {
  const checkpoints = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const pos = trackCurve.getPoint(t);
    const tan = trackCurve.getTangent(t).normalize();
    checkpoints.push({ t, position: pos, tangent: tan });
  }
  return checkpoints;
}
