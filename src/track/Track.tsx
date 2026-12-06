import * as THREE from 'three';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { trackCurve, getNearestT, getCheckpoints } from './spline';
import { TRACK, SCENERY } from '../config';
import { loadSceneryCatalog } from '../models/catalog';
import type { SceneryCatalog, SceneryModel, SceneryCategory } from '../models/catalog';

const WIDTH = TRACK.WIDTH;
const RADIUS = WIDTH / 2;
const ROAD_SAMPLES = 400;
const ROAD_Y = 0.05;
const GROUND_Y = -0.05;
const CURB_Y = 0.08;
const CENTER_LINE_Y = 0.065;
const CENTER_LINE_WIDTH = 0.15;

interface TrackSample {
  position: THREE.Vector3;
  lateral: THREE.Vector3;
}

function getTrackSamples(): TrackSample[] {
  const samples: TrackSample[] = [];

  for (let i = 0; i <= ROAD_SAMPLES; i++) {
    const t = i / ROAD_SAMPLES;
    const position = trackCurve.getPoint(t);
    const tangent = trackCurve.getTangent(t);
    tangent.y = 0;

    if (tangent.lengthSq() < 0.000001) {
      tangent.set(0, 0, 1);
    }

    tangent.normalize();
    const lateral = new THREE.Vector3(
      tangent.z,
      0,
      -tangent.x
    ).normalize();

    samples.push({ position, lateral });
  }

  return samples;
}

function createRoadGeometry(samples: TrackSample[]): THREE.BufferGeometry {
  const positions = new Float32Array(samples.length * 2 * 3);
  const normals = new Float32Array(samples.length * 2 * 3);
  const indices: number[] = [];

  for (let i = 0; i < samples.length; i++) {
    const sample = samples[i];
    const left = sample.position.clone().addScaledVector(sample.lateral, RADIUS);
    const right = sample.position.clone().addScaledVector(sample.lateral, -RADIUS);
    left.y = ROAD_Y;
    right.y = ROAD_Y;

    const offset = i * 6;
    positions[offset] = left.x;
    positions[offset + 1] = left.y;
    positions[offset + 2] = left.z;
    positions[offset + 3] = right.x;
    positions[offset + 4] = right.y;
    positions[offset + 5] = right.z;

    normals[offset + 1] = 1;
    normals[offset + 4] = 1;

    if (i < samples.length - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

function createCurbGeometry(
  samples: TrackSample[],
  direction: 1 | -1
): THREE.BufferGeometry {
  const segmentCount = samples.length - 1;
  const positions = new Float32Array(segmentCount * 4 * 3);
  const normals = new Float32Array(segmentCount * 4 * 3);
  const colors = new Float32Array(segmentCount * 4 * 3);
  const indices: number[] = [];
  const color = new THREE.Color();

  for (let i = 0; i < segmentCount; i++) {
    const current = samples[i];
    const next = samples[i + 1];
    const inner0 = current.position.clone().addScaledVector(
      current.lateral,
      direction * RADIUS
    );
    const outer0 = current.position.clone().addScaledVector(
      current.lateral,
      direction * (RADIUS + TRACK.CURB_WIDTH)
    );
    const inner1 = next.position.clone().addScaledVector(
      next.lateral,
      direction * RADIUS
    );
    const outer1 = next.position.clone().addScaledVector(
      next.lateral,
      direction * (RADIUS + TRACK.CURB_WIDTH)
    );
    const vertices = [inner0, outer0, inner1, outer1];
    const base = i * 4;

    color.set(Math.floor(i / 4) % 2 === 0 ? 0xff0000 : 0xffffff);

    for (let j = 0; j < vertices.length; j++) {
      const vertex = vertices[j];
      vertex.y = CURB_Y;
      const positionOffset = (base + j) * 3;
      positions[positionOffset] = vertex.x;
      positions[positionOffset + 1] = vertex.y;
      positions[positionOffset + 2] = vertex.z;
      normals[positionOffset + 1] = 1;
      colors[positionOffset] = color.r;
      colors[positionOffset + 1] = color.g;
      colors[positionOffset + 2] = color.b;
    }

    if (direction > 0) {
      indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    } else {
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

function createCenterLineGeometry(samples: TrackSample[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const halfWidth = CENTER_LINE_WIDTH / 2;

  for (let start = 0; start < samples.length - 1; start += 8) {
    const end = Math.min(start + 4, samples.length - 1);

    for (let i = start; i < end; i++) {
      const current = samples[i];
      const next = samples[i + 1];
      const left0 = current.position.clone().addScaledVector(current.lateral, halfWidth);
      const right0 = current.position.clone().addScaledVector(current.lateral, -halfWidth);
      const left1 = next.position.clone().addScaledVector(next.lateral, halfWidth);
      const right1 = next.position.clone().addScaledVector(next.lateral, -halfWidth);
      const vertices = [left0, right0, left1, right1];
      const base = positions.length / 3;

      for (const vertex of vertices) {
        vertex.y = CENTER_LINE_Y;
        positions.push(vertex.x, vertex.y, vertex.z);
        normals.push(0, 1, 0);
      }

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

function createSeededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

interface SceneryInstance {
  path: string;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
}

export function Track() {
  const { scene } = useThree();
  const [scenery, setScenery] = useState<SceneryCatalog | null>(null);
  const loaded = useRef<Map<string, THREE.Group>>(new Map());
  const [ready, setReady] = useState(false);
  const [instances, setInstances] = useState<SceneryInstance[]>([]);

  const staticTrack = useMemo(() => {
    const group = new THREE.Group();
    const samples = getTrackSamples();
    const checkpoints = getCheckpoints();

    const groundGeometry = new THREE.PlaneGeometry(1000, 1000);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x1f3b1f });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = GROUND_Y;
    group.add(ground);

    const roadGeometry = createRoadGeometry(samples);
    const roadMaterial = new THREE.MeshStandardMaterial({
      color: '#2b2b2b',
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    group.add(new THREE.Mesh(roadGeometry, roadMaterial));

    const curbMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.8,
      side: THREE.DoubleSide,
    });
    group.add(new THREE.Mesh(createCurbGeometry(samples, 1), curbMaterial));
    group.add(new THREE.Mesh(createCurbGeometry(samples, -1), curbMaterial));

    const centerLineMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.8,
      side: THREE.DoubleSide,
    });
    group.add(new THREE.Mesh(createCenterLineGeometry(samples), centerLineMaterial));

    const checkpointGeometry = new THREE.RingGeometry(1.5, 2, 32);
    const checkpointMaterial = new THREE.MeshStandardMaterial({
      color: 0xffff00,
      emissive: 0xffff00,
      emissiveIntensity: 1,
    });

    for (const checkpoint of checkpoints) {
      const mesh = new THREE.Mesh(checkpointGeometry, checkpointMaterial);
      mesh.position.copy(checkpoint.position);
      mesh.rotation.x = Math.PI / 2;
      group.add(mesh);
    }

    return group;
  }, []);

  useEffect(() => {
    scene.fog = new THREE.FogExp2(0x87ceeb, 0.015);
  }, [scene]);

  useEffect(() => {
    let cancelled = false;
    loadSceneryCatalog().then(async (cat) => {
      if (cancelled) return;
      setScenery(cat);

      const loader = new GLTFLoader();
      const paths = new Set<string>();
      Object.values(cat).flat().forEach((m) => paths.add(m.path));

      for (const path of paths) {
        const gltf = await loader.loadAsync(path);
        loaded.current.set(path, gltf.scene);
      }

      if (cancelled) return;
      setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready || !scenery) return;

    const rand = createSeededRandom(SCENERY.SEED);
    const samples = 96;
    const up = new THREE.Vector3(0, 1, 0);
    const inst: SceneryInstance[] = [];

    const smallCategories: SceneryCategory[] = ['barrier', 'cone', 'pole'];
    const largeCategories: SceneryCategory[] = ['tree', 'building', 'rock'];

    const getRandomModel = (cat: SceneryCategory): SceneryModel | null => {
      const list = scenery[cat];
      if (!list || list.length === 0) return null;
      return list[Math.floor(rand() * list.length)];
    };

    const maxSmall = Math.floor(SCENERY.MAX_OBJECTS * 0.6);
    let smallCount = 0;

    for (let i = 0; i <= samples && smallCount < maxSmall; i += Math.max(1, Math.floor(samples / 12))) {
      const t = i / samples;
      const pos = trackCurve.getPoint(t);
      const tan = trackCurve.getTangent(t).normalize();
      const normal = new THREE.Vector3().crossVectors(tan, up).normalize();

      const sideOffset = RADIUS + TRACK.BARRIER_OFFSET + 0.5;
      const sides = [1, -1];
      for (const side of sides) {
        if (smallCount >= maxSmall) break;
        const model = getRandomModel(smallCategories[smallCount % smallCategories.length]);
        if (!model) continue;
        const p = pos.clone().add(normal.multiplyScalar(sideOffset * side));
        inst.push({
          path: model.path,
          position: [p.x, 0, p.z],
          rotation: [0, rand() * Math.PI * 2, 0],
          scale: 0.8 + rand() * 0.4,
        });
        smallCount++;
      }
    }

    const maxLarge = SCENERY.MAX_OBJECTS - inst.length;
    let largeCount = 0;
    let attempts = 0;
    const maxAttempts = 1000;

    while (largeCount < maxLarge && attempts < maxAttempts) {
      attempts++;
      const x = (rand() - 0.5) * 220;
      const z = (rand() - 0.5) * 220;
      const p = new THREE.Vector3(x, 0, z);
      const t = getNearestT(p);
      const nearest = trackCurve.getPoint(t);
      if (p.distanceTo(nearest) > SCENERY.MIN_DISTANCE_FROM_TRACK) {
        const model = getRandomModel(largeCategories[largeCount % largeCategories.length]);
        if (!model) continue;
        inst.push({
          path: model.path,
          position: [x, 0, z],
          rotation: [0, rand() * Math.PI * 2, 0],
          scale: 1 + rand() * 1.5,
        });
        largeCount++;
      }
    }

    setInstances(inst.slice(0, SCENERY.MAX_OBJECTS));
  }, [ready, scenery]);

  const sceneryObjects = useMemo(() => {
    return instances.flatMap((inst, i) => {
      const base = loaded.current.get(inst.path);
      if (!base) return [];

      const group = new THREE.Group();
      group.position.set(...inst.position);
      group.rotation.set(...inst.rotation);
      group.add(base.clone());

      return [{
        key: `scenery-${i}`,
        object: group,
      }];
    });
  }, [instances]);

  return (
    <>
      <primitive object={staticTrack} />
      {sceneryObjects.map(({ key, object }) => (
        <primitive key={key} object={object} />
      ))}
      <Sky distance={450000} sunPosition={[0, 0.5, 0]} inclination={0} azimuth={0.25} />
    </>
  );
}
