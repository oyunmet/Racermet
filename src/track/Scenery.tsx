import * as THREE from 'three';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SCENERY } from '../config';
import { loadSceneryCatalog } from '../models/catalog';
import type { SceneryCatalog } from '../models/catalog';
import { createSceneryLayout, type SceneryInstance } from './sceneryLayout';

const PALETTES: Record<string, number>[] = [
  { skin: 0xffd9b3, shirt: 0xd92323, pants: 0x2b3a67, default: 0x888888 },
  { skin: 0xc68642, shirt: 0x1f7a4d, pants: 0x222222, default: 0x888888 },
  { skin: 0x8d5524, shirt: 0xe8a020, pants: 0x3b3b3b, default: 0x888888 },
  { skin: 0xffdbac, shirt: 0x3a6ea5, pants: 0x5a5a5a, default: 0x888888 },
];

function colorCharacter(object: THREE.Object3D, palette: Record<string, number>): void {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const material = mesh.material as THREE.MeshStandardMaterial;
    const name = (material.name || '').toLowerCase();
    const match = Object.keys(palette).find((key) => key !== 'default' && name.includes(key));
    const cloned = material.clone();
    cloned.color.set(palette[match ?? 'default']);
    mesh.material = cloned;
  });
}

function makeProceduralBuilding(instance: SceneryInstance): THREE.Group {
  const [width, height, depth] = instance.size ?? [8, 10, 8];
  const group = new THREE.Group();
  const facadeColor = instance.color ?? 0x657077;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color: facadeColor, roughness: 0.82, metalness: 0.08 })
  );
  body.position.y = height / 2;
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.45, 0.45, depth + 0.45),
    new THREE.MeshStandardMaterial({ color: 0x252c30, roughness: 0.75 })
  );
  base.position.y = 0.225;
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.55, 0.35, depth + 0.55),
    new THREE.MeshStandardMaterial({ color: 0x303a3e, roughness: 0.68, metalness: 0.16 })
  );
  roof.position.y = height + 0.175;
  const parapet = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.72, 0.9, depth * 0.72),
    new THREE.MeshStandardMaterial({ color: 0x333d41, roughness: 0.72 })
  );
  parapet.position.y = height + 0.78;
  group.add(body, base, roof, parapet);

  const columns = Math.max(2, Math.floor(width / 2.5));
  const rows = Math.max(2, Math.floor((height - 2) / 3));
  const windowCount = columns * rows * 2;
  const windows = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.05, 1.4, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x25383d, emissive: 0xc36a3a, emissiveIntensity: 0.26, roughness: 0.32, metalness: 0.28 }),
    windowCount
  );
  const dummy = new THREE.Object3D();
  let windowIndex = 0;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = -width / 2 + (column + 0.5) * (width / columns);
      const y = 2 + row * 2.6;
      dummy.position.set(x, y, depth / 2 + 0.06);
      dummy.rotation.y = 0;
      dummy.updateMatrix();
      windows.setMatrixAt(windowIndex++, dummy.matrix);
      dummy.position.z = -depth / 2 - 0.06;
      dummy.rotation.y = Math.PI;
      dummy.updateMatrix();
      windows.setMatrixAt(windowIndex++, dummy.matrix);
    }
  }
  windows.instanceMatrix.needsUpdate = true;
  group.add(windows);

  const storefront = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.68, 0.35, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xf0b65a, emissive: 0xc36a3a, emissiveIntensity: 0.75, roughness: 0.3 })
  );
  storefront.position.set(0, 1.8, depth / 2 + 0.32);
  group.add(storefront);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.9, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x182428, metalness: 0.45, roughness: 0.24 })
  );
  door.position.set(0, 1.05, depth / 2 + 0.08);
  group.add(door);

  group.position.set(...instance.position);
  group.rotation.y = instance.rotationY;
  return group;
}

function createObjects(instances: SceneryInstance[], loaded: Map<string, THREE.Group>, sizes: Map<string, THREE.Vector3>) {
  return instances.flatMap((instance, index): { key: string; object: THREE.Object3D }[] => {
    if (instance.kind === 'building' && !instance.path) {
      return [{ key: `scenery-${index}`, object: makeProceduralBuilding(instance) }];
    }
    if (instance.kind === 'cone' && !instance.path) {
      const mesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.4, 1, 12),
        new THREE.MeshStandardMaterial({ color: 0xff5a1f, roughness: 0.8 })
      );
      mesh.position.set(...instance.position);
      mesh.rotation.y = instance.rotationY;
      mesh.scale.setScalar(instance.scale);
      return [{ key: `scenery-${index}`, object: mesh }];
    }
    const base = instance.path ? loaded.get(instance.path) : undefined;
    if (!base) return [];

    const object = base.clone(true);
    const size = sizes.get(instance.path ?? '') ?? new THREE.Vector3(1, 1, 1);
    const targetHeight = instance.kind === 'character'
      ? SCENERY.CHARACTER_HEIGHT
      : instance.kind === 'building' ? instance.scale : 0;
    const targetSize = instance.kind === 'prop' || instance.kind === 'cone' ? instance.scale : 0;
    const scale = targetHeight > 0
      ? targetHeight / Math.max(size.y, 0.001)
      : targetSize / Math.max(size.x, size.y, size.z, 0.001);
    object.scale.setScalar(scale);
    if (instance.kind === 'character') colorCharacter(object, PALETTES[index % PALETTES.length]);
    object.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(object);
    object.position.set(instance.position[0], instance.position[1] - bounds.min.y, instance.position[2]);
    object.rotation.y = instance.rotationY;
    return [{ key: `scenery-${index}`, object }];
  });
}

export function Scenery() {
  const [catalog, setCatalog] = useState<SceneryCatalog | null>(null);
  const [ready, setReady] = useState(false);
  const loaded = useRef(new Map<string, THREE.Group>());
  const sizes = useRef(new Map<string, THREE.Vector3>());

  useEffect(() => {
    let cancelled = false;
    loadSceneryCatalog().then(async (nextCatalog) => {
      setCatalog(nextCatalog);
      const paths = new Set<string>();
      Object.values(nextCatalog).flat().forEach((model) => paths.add(model.path));
      const loader = new GLTFLoader();
      for (const path of paths) {
        try {
          const gltf = await loader.loadAsync(path);
          if (cancelled) return;
          loaded.current.set(path, gltf.scene);
          sizes.current.set(path, new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3()));
        } catch (error) {
          console.warn(`Çevre modeli yüklenemedi: ${path}`, error);
        }
      }
      if (!cancelled) setReady(true);
    }).catch((error) => {
      console.warn('Çevre kataloğu yüklenemedi:', error);
      if (!cancelled) setReady(true);
    });
    return () => { cancelled = true; };
  }, []);

  const instances = useMemo(() => catalog ? createSceneryLayout(catalog) : [], [catalog]);
  const objects = useMemo<{ key: string; object: THREE.Object3D }[]>(
    () => ready ? createObjects(instances, loaded.current, sizes.current) : [],
    [instances, ready]
  );
  return <>{objects.map(({ key, object }) => <primitive key={key} object={object} />)}</>;
}