import * as THREE from 'three';
import { TRACK } from '../config';

const controlPoints = TRACK.CONTROL_POINTS.map((p) => new THREE.Vector3(p[0], p[1], p[2]));

export const trackCurve = new THREE.CatmullRomCurve3(controlPoints);
trackCurve.curveType = 'catmullrom';
trackCurve.closed = true;

export function getTrackStart() {
  const position = trackCurve.getPoint(0);
  const tangent = trackCurve.getTangent(0).normalize();
  return { position, tangent };
}
