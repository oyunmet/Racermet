import * as THREE from 'three';
import { SCENERY, TRACK } from '../config';
import { getNearestT, trackCurve } from './spline';
import type { SceneryCatalog } from '../models/catalog';

export interface SceneryInstance {
  kind: 'cone' | 'prop' | 'character' | 'building';
  path?: string;
  position: [number, number, number];
  rotationY: number;
  scale: number;
  color?: number;
  size?: [number, number, number];
}

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function offsetFromTrack(position: THREE.Vector3, lateral: THREE.Vector3, side: number, gap: number): THREE.Vector3 {
  const point = position.clone().addScaledVector(lateral, side * (TRACK.WIDTH / 2 + gap));
  for (let attempt = 0; attempt < 4; attempt++) {
    const nearest = trackCurve.getPoint(getNearestT(point));
    const radial = point.clone().sub(nearest).setY(0);
    const clearance = radial.length() - TRACK.WIDTH / 2;
    if (clearance >= gap) return point;
    if (radial.lengthSq() < 0.0001) radial.copy(lateral).multiplyScalar(side);
    point.addScaledVector(radial.normalize(), gap - clearance + 0.05);
  }
  return point;
}

export function createSceneryLayout(scenery: SceneryCatalog): SceneryInstance[] {
  const random = seededRandom(SCENERY.SEED);
  const instances: SceneryInstance[] = [];
  const props = (scenery.props ?? []).filter((model) => !/cone|debris/i.test(model.id));
  const characters = scenery.characters ?? [];
  const cones = scenery.cone ?? [];
  const buildings = [...(scenery.buildings ?? []), ...(scenery.building ?? [])];
  const pick = <T,>(items: T[]): T | null => items.length ? items[Math.floor(random() * items.length)] : null;

  for (let group = 0; group < SCENERY.CONE_GROUPS; group++) {
    const side = group % 2 === 0 ? 1 : -1;
    const gap = SCENERY.ROAD_EDGE_MIN_GAP + random() * (SCENERY.ROAD_EDGE_MAX_GAP - SCENERY.ROAD_EDGE_MIN_GAP);
    const count = 3 + Math.floor(random() * 3);

    for (let index = 0; index < count; index++) {
      const t = (group / SCENERY.CONE_GROUPS + index * 0.004) % 1;
      const position = trackCurve.getPoint(t);
      const tangent = trackCurve.getTangent(t).setY(0).normalize();
      const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
      const model = pick(cones);
      const point = offsetFromTrack(position, lateral, side, gap);
      instances.push({
        kind: 'cone',
        path: model?.path,
        position: [point.x, 0, point.z],
        rotationY: random() * Math.PI * 2,
        scale: SCENERY.MIN_PROP_SIZE + random() * (SCENERY.MAX_PROP_SIZE - SCENERY.MIN_PROP_SIZE),
      });
    }
  }

  let attempts = 0;
  while (instances.length < SCENERY.MAX_OBJECTS && attempts < SCENERY.MAX_OBJECTS * 80) {
    attempts++;
    const x = (random() - 0.5) * 260;
    const z = (random() - 0.5) * 260;
    const point = new THREE.Vector3(x, 0, z);
    const nearest = trackCurve.getPoint(getNearestT(point));
    if (point.distanceTo(nearest) < SCENERY.MIN_DISTANCE_FROM_TRACK) continue;

    const rotationY = random() * Math.PI * 2;
    if (random() < 0.4 && props.length) {
      const model = pick(props);
      if (!model) continue;
      instances.push({ kind: 'prop', path: model.path, position: [x, 0, z], rotationY, scale: 1 + random() * 3 });
    } else if (random() < 0.7 && characters.length) {
      const model = pick(characters);
      if (!model) continue;
      instances.push({ kind: 'character', path: model.path, position: [x, 0, z], rotationY, scale: 1 });
    } else if (buildings.length) {
      const model = pick(buildings);
      if (!model) continue;
      instances.push({ kind: 'building', path: model.path, position: [x, 0, z], rotationY, scale: 8 + random() * 12 });
    } else {
      const height = 8 + random() * 12;
      const color = new THREE.Color().setHSL(random(), 0.35, 0.45).getHex();
      instances.push({
        kind: 'building',
        position: [x, 0, z],
        rotationY,
        scale: 1,
        color,
        size: [6 + random() * 8, height, 6 + random() * 8],
      });
    }
  }
  return instances;
}