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

const canvas = document.createElement('canvas');
canvas.width = 512;
canvas.height = 512;
const ctx = canvas.getContext('2d')!;
ctx.fillStyle = '#1a1a1a';
ctx.fillRect(0, 0, 512, 512);
for (let i = 0; i < 3000; i++) {
  ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
  ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
}
ctx.strokeStyle = '#ffffff';
ctx.lineWidth = 12;
ctx.setLineDash([40, 40]);
ctx.beginPath();
ctx.moveTo(0, 256);
ctx.lineTo(512, 256);
ctx.stroke();
const roadTex = new THREE.CanvasTexture(canvas);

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
    const checkpoints = getCheckpoints();
    const trackSamples = 48;
    const up = new THREE.Vector3(0, 1, 0);

    const groundGeometry = new THREE.PlaneGeometry(1000, 1000);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x1f3b1f });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    const roadGeometry = new THREE.TubeGeometry(
      trackCurve,
      trackSamples * 2,
      RADIUS,
      8,
      false
    );
    const roadMaterial = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.9,
    });
    group.add(new THREE.Mesh(roadGeometry, roadMaterial));

    const curbGeometry = new THREE.BoxGeometry(0.6, 0.1, 2);
    const leftCurbMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });
    const rightCurbMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const barrierGeometry = new THREE.BoxGeometry(0.4, 2, 2);
    const barrierMaterial = new THREE.MeshStandardMaterial({ color: 0x444444 });

    for (let i = 0; i <= trackSamples; i++) {
      const t = i / trackSamples;
      const pos = trackCurve.getPoint(t);
      const tan = trackCurve.getTangent(t).normalize();
      const normal = new THREE.Vector3().crossVectors(tan, up).normalize();

      const cLeft = pos.clone().add(normal.multiplyScalar(RADIUS + 0.3));
      cLeft.y = 0.02;
      const leftCurb = new THREE.Mesh(curbGeometry, leftCurbMaterial);
      leftCurb.position.copy(cLeft);
      group.add(leftCurb);

      const cRight = pos.clone().add(normal.multiplyScalar(-(RADIUS + 0.3)));
      cRight.y = 0.02;
      const rightCurb = new THREE.Mesh(curbGeometry, rightCurbMaterial);
      rightCurb.position.copy(cRight);
      group.add(rightCurb);

      const bLeft = pos.clone().add(normal.multiplyScalar(RADIUS + TRACK.BARRIER_OFFSET));
      bLeft.y = 1;
      const leftBarrier = new THREE.Mesh(barrierGeometry, barrierMaterial);
      leftBarrier.position.copy(bLeft);
      group.add(leftBarrier);

      const bRight = pos.clone().add(normal.multiplyScalar(-(RADIUS + TRACK.BARRIER_OFFSET)));
      bRight.y = 1;
      const rightBarrier = new THREE.Mesh(barrierGeometry, barrierMaterial);
      rightBarrier.position.copy(bRight);
      group.add(rightBarrier);
    }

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
