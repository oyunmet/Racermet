import * as THREE from 'three';
import { TRACK } from '../config';
import { trackCurve } from './spline';
import type { TrackSample } from './roadSurface';

const RADIUS = TRACK.WIDTH / 2;
const ROAD_Y = 0.05;
const CENTER_LINE_Y = 0.065;
const CENTER_LINE_WIDTH = 0.15;

export function createCenterLineGeometry(samples: TrackSample[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const halfWidth = CENTER_LINE_WIDTH / 2;

  for (let start = 0; start < samples.length - 1; start += 8) {
    const end = Math.min(start + 4, samples.length - 1);
    for (let index = start; index < end; index++) {
      const current = samples[index];
      const next = samples[index + 1];
      const vertices = [
        current.position.clone().addScaledVector(current.lateral, halfWidth),
        current.position.clone().addScaledVector(current.lateral, -halfWidth),
        next.position.clone().addScaledVector(next.lateral, halfWidth),
        next.position.clone().addScaledVector(next.lateral, -halfWidth),
      ];
      const base = positions.length / 3;
      vertices.forEach((vertex) => {
        vertex.y = CENTER_LINE_Y;
        positions.push(vertex.x, vertex.y, vertex.z);
        normals.push(0, 1, 0);
      });
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

export function createStartLine(samples: TrackSample[]): THREE.Group {
  const group = new THREE.Group();
  const start = samples[0].position;
  const tangent = samples[1].position.clone().sub(start).normalize();
  const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
  const rotation = Math.atan2(tangent.x, tangent.z);
  const tileCount = 12;
  const geometry = new THREE.BoxGeometry(TRACK.WIDTH / tileCount, 0.025, 0.55);
  const materials = [
    new THREE.MeshStandardMaterial({ color: 0xf4f3ed, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: 0.9 }),
  ];
  for (let index = 0; index < tileCount; index++) {
    const tile = new THREE.Mesh(geometry, materials[index % 2]);
    const offset = (index + 0.5) * (TRACK.WIDTH / tileCount) - RADIUS;
    tile.position.copy(start).addScaledVector(lateral, offset);
    tile.position.y = ROAD_Y + 0.025;
    tile.rotation.y = rotation;
    group.add(tile);
  }
  return group;
}

export function createBarrierMesh(samples: TrackSample[], direction: 1 | -1): THREE.InstancedMesh {
  const step = 2;
  const count = Math.floor((samples.length - 1) / step);
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(TRACK.BARRIER_THICKNESS, TRACK.BARRIER_HEIGHT, 1),
    new THREE.MeshStandardMaterial({ roughness: 0.7 }),
    count
  );
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const color = new THREE.Color();

  for (let index = 0; index < count; index++) {
    const a = samples[index * step];
    const b = samples[Math.min(index * step + step, samples.length - 1)];
    const middle = a.position.clone().add(b.position).multiplyScalar(0.5);
    const tangent = b.position.clone().sub(a.position).setY(0).normalize();
    const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    position.copy(middle).addScaledVector(lateral, direction * (RADIUS + TRACK.BARRIER_OFFSET + TRACK.BARRIER_THICKNESS / 2));
    position.y = ROAD_Y + TRACK.BARRIER_HEIGHT / 2;
    quaternion.setFromAxisAngle(up, Math.atan2(tangent.x, tangent.z));
    scale.set(1, 1, b.position.distanceTo(a.position) + 0.15);
    matrix.compose(position, quaternion, scale);
    mesh.setMatrixAt(index, matrix);
    color.set(index % 2 === 0 ? 0xd92323 : 0xf5f5f5);
    mesh.setColorAt(index, color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

export function createLampGroup(): THREE.Group {
  const group = new THREE.Group();
  const totalLength = trackCurve.getLength();
  const poleGeometry = new THREE.CylinderGeometry(0.07, 0.09, 6, 8);
  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.6 });
  const headGeometry = new THREE.SphereGeometry(0.28, 12, 8);
  const headMaterial = new THREE.MeshStandardMaterial({ color: 0xfff6c9, emissive: 0xffee88, emissiveIntensity: 1.2 });
  let index = 0;

  for (let distance = TRACK.LAMP_INTERVAL / 2; distance < totalLength; distance += TRACK.LAMP_INTERVAL) {
    const t = distance / totalLength;
    const position = trackCurve.getPointAt(t);
    const tangent = trackCurve.getTangentAt(t).setY(0).normalize();
    const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    const base = position.addScaledVector(lateral, (index % 2 === 0 ? 1 : -1) * (RADIUS + TRACK.LAMP_OFFSET));
    const pole = new THREE.Mesh(poleGeometry, poleMaterial);
    pole.position.set(base.x, 3, base.z);
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.set(base.x, 6.1, base.z);
    group.add(pole, head);
    index++;
  }
  return group;
}