import * as THREE from 'three';
import { TRACK } from '../config';
import { trackCurve } from './spline';

const RADIUS = TRACK.WIDTH / 2;
const ROAD_Y = 0.05;
const CURB_Y = 0.08;

export interface TrackSample {
  position: THREE.Vector3;
  lateral: THREE.Vector3;
}

export function getTrackSamples(count = 400): TrackSample[] {
  return Array.from({ length: count + 1 }, (_, index) => {
    const position = trackCurve.getPoint(index / count);
    const tangent = trackCurve.getTangent(index / count).setY(0).normalize();
    const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    return { position, lateral };
  });
}

export function createRoadGeometry(samples: TrackSample[]): THREE.BufferGeometry {
  const positions = new Float32Array(samples.length * 6);
  const normals = new Float32Array(samples.length * 6);
  const uvs = new Float32Array(samples.length * 4);
  const indices: number[] = [];

  samples.forEach((sample, index) => {
    const left = sample.position.clone().addScaledVector(sample.lateral, RADIUS);
    const right = sample.position.clone().addScaledVector(sample.lateral, -RADIUS);
    left.y = ROAD_Y;
    right.y = ROAD_Y;
    const offset = index * 6;
    positions.set([left.x, left.y, left.z, right.x, right.y, right.z], offset);
    normals[offset + 1] = 1;
    normals[offset + 4] = 1;
    const along = index / (samples.length - 1);
    uvs.set([0, along, 1, along], index * 4);
    if (index < samples.length - 1) {
      const a = index * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

export function createAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Asfalt dokusu için Canvas 2D context açılamadı.');
  context.fillStyle = '#303234';
  context.fillRect(0, 0, 256, 256);

  let seed = 82741;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let index = 0; index < 2800; index++) {
    context.fillStyle = random() > 0.5 ? 'rgba(190,195,192,0.12)' : 'rgba(0,0,0,0.18)';
    const size = 0.5 + random() * 1.8;
    context.fillRect(random() * 256, random() * 256, size, size);
  }
  for (let index = 0; index < 16; index++) {
    const x = random() * 256;
    const y = random() * 256;
    context.strokeStyle = 'rgba(10,12,13,0.52)';
    context.lineWidth = 0.6 + random() * 0.8;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + (random() - 0.5) * 28, y + 8 + random() * 34);
    context.lineTo(x + (random() - 0.5) * 46, y + 28 + random() * 50);
    context.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, trackCurve.getLength() / 12);
  texture.anisotropy = Math.min(16, maxAnisotropy);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createCurbGeometry(samples: TrackSample[], direction: 1 | -1): THREE.BufferGeometry {
  const segmentCount = samples.length - 1;
  const positions = new Float32Array(segmentCount * 12);
  const normals = new Float32Array(segmentCount * 12);
  const colors = new Float32Array(segmentCount * 12);
  const indices: number[] = [];
  const color = new THREE.Color();

  for (let index = 0; index < segmentCount; index++) {
    const current = samples[index];
    const next = samples[index + 1];
    const vertices = [
      current.position.clone().addScaledVector(current.lateral, direction * RADIUS),
      current.position.clone().addScaledVector(current.lateral, direction * (RADIUS + TRACK.CURB_WIDTH)),
      next.position.clone().addScaledVector(next.lateral, direction * RADIUS),
      next.position.clone().addScaledVector(next.lateral, direction * (RADIUS + TRACK.CURB_WIDTH)),
    ];
    const base = index * 4;
    color.set(Math.floor(index / 4) % 2 === 0 ? 0xff0000 : 0xffffff);
    vertices.forEach((vertex, item) => {
      vertex.y = CURB_Y;
      const offset = (base + item) * 3;
      positions.set([vertex.x, vertex.y, vertex.z], offset);
      normals[offset + 1] = 1;
      colors.set([color.r, color.g, color.b], offset);
    });
    if (direction > 0) indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    else indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}