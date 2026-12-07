import * as THREE from 'three';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { trackCurve, getNearestT, getCheckpoints } from './spline';
import { TRACK, SCENERY } from '../config';
import { loadSceneryCatalog } from '../models/catalog';
import type { SceneryCatalog, SceneryModel } from '../models/catalog';

const WIDTH = TRACK.WIDTH;
const RADIUS = WIDTH / 2;
const ROAD_SAMPLES = 400;
const ROAD_Y = 0.05;
const GROUND_Y = -0.05;
const CURB_Y = 0.08;
const CENTER_LINE_Y = 0.065;
const CENTER_LINE_WIDTH = 0.15;
const BARRIER_HEIGHT = TRACK.BARRIER_HEIGHT;
const BARRIER_THICKNESS = TRACK.BARRIER_THICKNESS;
const LAMP_INTERVAL = TRACK.LAMP_INTERVAL;
const LAMP_OFFSET = TRACK.LAMP_OFFSET;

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

function createBarrierMesh(samples: TrackSample[], direction: 1 | -1): THREE.InstancedMesh {
  const step = 2;
  const count = Math.floor((samples.length - 1) / step);
  const geometry = new THREE.BoxGeometry(BARRIER_THICKNESS, BARRIER_HEIGHT, 1);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const a = samples[i * step];
    const b = samples[Math.min(i * step + step, samples.length - 1)];
    const mid = a.position.clone().add(b.position).multiplyScalar(0.5);
    const tangent = b.position.clone().sub(a.position);
    tangent.y = 0;
    const segLen = tangent.length();
    if (segLen < 0.000001) tangent.set(0, 0, 1);
    tangent.normalize();
    const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    position
      .copy(mid)
      .addScaledVector(
        lateral,
        direction * (RADIUS + TRACK.BARRIER_OFFSET + BARRIER_THICKNESS / 2)
      );
    position.y = ROAD_Y + BARRIER_HEIGHT / 2;
    quaternion.setFromAxisAngle(up, Math.atan2(tangent.x, tangent.z));
    scale.set(1, 1, segLen + 0.15);
    matrix.compose(position, quaternion, scale);
    mesh.setMatrixAt(i, matrix);
    color.set(i % 2 === 0 ? 0xd92323 : 0xf5f5f5);
    mesh.setColorAt(i, color);
  }

  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

function createLampGroup(): THREE.Group {
  const group = new THREE.Group();
  const totalLength = trackCurve.getLength();
  const poleGeometry = new THREE.CylinderGeometry(0.07, 0.09, 6, 8);
  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.6 });
  const headGeometry = new THREE.SphereGeometry(0.28, 12, 8);
  const headMaterial = new THREE.MeshStandardMaterial({
    color: 0xfff6c9,
    emissive: 0xffee88,
    emissiveIntensity: 1.2,
  });

  let index = 0;
  for (let d = LAMP_INTERVAL / 2; d < totalLength; d += LAMP_INTERVAL) {
    const t = d / totalLength;
    const pos = trackCurve.getPointAt(t);
    const tangent = trackCurve.getTangentAt(t);
    tangent.y = 0;
    if (tangent.lengthSq() < 0.000001) tangent.set(0, 0, 1);
    tangent.normalize();
    const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    const side = index % 2 === 0 ? 1 : -1;
    const base = pos.clone().addScaledVector(lateral, side * (RADIUS + LAMP_OFFSET));

    const pole = new THREE.Mesh(poleGeometry, poleMaterial);
    pole.position.set(base.x, 3, base.z);
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.set(base.x, 6.1, base.z);
    group.add(pole, head);
    index++;
  }

  return group;
}

function createSeededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const CHARACTER_PALETTES: Record<string, number>[] = [
  { skin: 0xffd9b3, shirt: 0xd92323, pants: 0x2b3a67, default: 0x888888 },
  { skin: 0xc68642, shirt: 0x1f7a4d, pants: 0x222222, default: 0x888888 },
  { skin: 0x8d5524, shirt: 0xe8a020, pants: 0x3b3b3b, default: 0x888888 },
  { skin: 0xffdbac, shirt: 0x3a6ea5, pants: 0x5a5a5a, default: 0x888888 },
];

function applyColormap(object: THREE.Object3D, palette: Record<string, number>): void {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const material = mesh.material as THREE.MeshStandardMaterial;
    const name = (material.name || '').toLowerCase();
    let color: number | undefined;
    for (const key of Object.keys(palette)) {
      if (key !== 'default' && name.includes(key)) {
        color = palette[key];
        break;
      }
    }
    if (color === undefined) color = palette.default;
    const cloned = material.clone();
    cloned.color = new THREE.Color(color);
    mesh.material = cloned;
  });
}

interface SceneryInstance {
  kind: 'cone' | 'prop' | 'character' | 'building';
  path?: string;
  position: [number, number, number];
  rotationY: number;
  scale: number;
  color?: number;
  size?: [number, number, number];
}

export function Track() {
  const { scene } = useThree();
  const [scenery, setScenery] = useState<SceneryCatalog | null>(null);
  const loaded = useRef<Map<string, THREE.Group>>(new Map());
  const charHeights = useRef<Map<string, number>>(new Map());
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

    group.add(createBarrierMesh(samples, 1));
    group.add(createBarrierMesh(samples, -1));

    group.add(createLampGroup());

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
      const collect = (list?: SceneryModel[]) => {
        list?.forEach((m) => paths.add(m.path));
      };
      collect(cat.props);
      collect(cat.characters);
      collect(cat.cone);
      collect(cat.buildings);
      collect(cat.building);

      for (const path of paths) {
        const gltf = await loader.loadAsync(path);
        loaded.current.set(path, gltf.scene);
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const size = box.getSize(new THREE.Vector3());
        charHeights.current.set(path, size.y > 0.0001 ? size.y : 1);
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
    const inst: SceneryInstance[] = [];

    const props = (scenery.props ?? []).filter(
      (m) => !/cone|debris/i.test(m.id) && !/cone|debris/i.test(m.label)
    );
    const characters = scenery.characters ?? [];
    const cones = scenery.cone ?? [];
    const buildingModels = [...(scenery.buildings ?? []), ...(scenery.building ?? [])];

    const pick = <T,>(list: T[]): T | null =>
      list.length > 0 ? list[Math.floor(rand() * list.length)] : null;

    for (let g = 0; g < SCENERY.CONE_GROUPS; g++) {
      const t = rand();
      const pos = trackCurve.getPoint(t);
      const tan = trackCurve.getTangent(t);
      tan.y = 0;
      if (tan.lengthSq() < 0.000001) tan.set(0, 0, 1);
      tan.normalize();
      const lateral = new THREE.Vector3(tan.z, 0, -tan.x).normalize();
      const side = rand() > 0.5 ? 1 : -1;
      const baseOffset = RADIUS + TRACK.CURB_WIDTH + 0.8;
      const count = 3 + Math.floor(rand() * 3);

      for (let c = 0; c < count; c++) {
        const model = pick(cones);
        const along = (rand() - 0.5) * 5;
        const off = baseOffset + (rand() - 0.5) * 1.6;
        const p = pos
          .clone()
          .addScaledVector(tan, along)
          .addScaledVector(lateral, side * off);
        inst.push({
          kind: 'cone',
          path: model?.path,
          position: [p.x, 0, p.z],
          rotationY: rand() * Math.PI * 2,
          scale: 0.8 + rand() * 0.4,
        });
      }
    }

    let placed = 0;
    let attempts = 0;
    const maxAttempts = 4000;

    while (placed < SCENERY.MAX_OBJECTS && attempts < maxAttempts) {
      attempts++;
      const x = (rand() - 0.5) * 260;
      const z = (rand() - 0.5) * 260;
      const p = new THREE.Vector3(x, 0, z);
      const t = getNearestT(p);
      const nearest = trackCurve.getPoint(t);
      if (p.distanceTo(nearest) < SCENERY.MIN_DISTANCE_FROM_TRACK) continue;

      const roll = rand();
      if (roll < 0.4 && props.length > 0) {
        const model = pick(props);
        if (!model) continue;
        inst.push({
          kind: 'prop',
          path: model.path,
          position: [x, 0, z],
          rotationY: rand() * Math.PI * 2,
          scale: 0.8 + rand() * 0.8,
        });
      } else if (roll < 0.7 && characters.length > 0) {
        const model = pick(characters);
        if (!model) continue;
        inst.push({
          kind: 'character',
          path: model.path,
          position: [x, 0, z],
          rotationY: rand() * Math.PI * 2,
          scale: 1,
        });
      } else if (buildingModels.length > 0) {
        const model = pick(buildingModels);
        if (!model) continue;
        inst.push({
          kind: 'building',
          path: model.path,
          position: [x, 0, z],
          rotationY: rand() * Math.PI * 2,
          scale: 0.8 + rand() * 0.6,
        });
      } else {
        const w = 6 + rand() * 8;
        const h = 6 + rand() * 8;
        const d = 6 + rand() * 8;
        const color = new THREE.Color().setHSL(rand(), 0.35, 0.45).getHex();
        inst.push({
          kind: 'building',
          position: [x, 0, z],
          rotationY: rand() * Math.PI * 2,
          scale: 1,
          color,
          size: [w, h, d],
        });
      }
      placed++;
    }

    setInstances(inst);
  }, [ready, scenery]);

  const sceneryObjects = useMemo(() => {
    return instances.flatMap((inst, i) => {
      if (inst.kind === 'cone' && !inst.path) {
        const mesh = new THREE.Mesh(
          new THREE.ConeGeometry(0.4, 1, 12),
          new THREE.MeshStandardMaterial({ color: 0xff5a1f, roughness: 0.8 })
        );
        mesh.position.set(...inst.position);
        mesh.rotation.y = inst.rotationY;
        mesh.scale.setScalar(inst.scale);
        return [{ key: `scenery-${i}`, object: mesh }];
      }

      if (inst.kind === 'building' && !inst.path) {
        const [w, h, d] = inst.size ?? [8, 8, 8];
        const group = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshStandardMaterial({ color: inst.color ?? 0x999999, roughness: 0.9 })
        );
        body.position.y = h / 2;
        const roof = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.55, 0.6, d * 0.55),
          new THREE.MeshStandardMaterial({ color: 0x2f2f2f, roughness: 0.9 })
        );
        roof.position.y = h + 0.3;
        group.add(body, roof);
        group.position.set(...inst.position);
        group.rotation.y = inst.rotationY;
        return [{ key: `scenery-${i}`, object: group }];
      }

      const base = inst.path ? loaded.current.get(inst.path) : undefined;
      if (!base) return [];

      const object = base.clone(true);
      if (inst.kind === 'character') {
        const baseHeight = (inst.path && charHeights.current.get(inst.path)) || 1.8;
        object.scale.setScalar((SCENERY.CHARACTER_HEIGHT / baseHeight) * inst.scale);
        applyColormap(object, CHARACTER_PALETTES[i % CHARACTER_PALETTES.length]);
        object.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(object);
        object.position.set(
          inst.position[0],
          inst.position[1] - box.min.y,
          inst.position[2]
        );
      } else {
        object.scale.setScalar(inst.scale);
        object.position.set(...inst.position);
      }
      object.rotation.y = inst.rotationY;

      return [{ key: `scenery-${i}`, object }];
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
