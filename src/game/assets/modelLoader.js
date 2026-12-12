import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

// Kenney "Car Kit" (CC0) — public/models/cars
export const CAR_MODELS = {
  sedan: "/models/cars/sedan.glb",
  hatch: "/models/cars/hatchback-sports.glb",
  muscle: "/models/cars/race.glb",
  gt: "/models/cars/sedan-sports.glb",
  classic: "/models/cars/van.glb",
  hyper: "/models/cars/race-future.glb",
};

// Kenney "City Kit — Suburban" (CC0) — public/models/buildings
export const BUILDING_MODELS = [
  "/models/buildings/building-type-a.glb",
  "/models/buildings/building-type-c.glb",
  "/models/buildings/building-type-e.glb",
  "/models/buildings/building-type-g.glb",
  "/models/buildings/building-type-i.glb",
  "/models/buildings/building-type-k.glb",
  "/models/buildings/building-type-m.glb",
  "/models/buildings/building-type-o.glb",
  "/models/buildings/building-type-q.glb",
];

export const TREE_MODELS = [
  "/models/buildings/tree-large.glb",
  "/models/buildings/tree-small.glb",
];

// Kenney "Racing Kit" ve "City Kit" (CC0) — public/models/racing + city
export const PROP_MODELS = {
  tents: "/models/racing/decoration-tents.glb",
  trackTents: "/models/racing/track-tents.glb",
  forest: "/models/racing/decoration-forest.glb",
  flag: "/models/characters/flag.glb",
  trees: "/models/city/grass-trees.glb",
  treesTall: "/models/city/grass-trees-tall.glb",
  garage: "/models/city/building-garage.glb",
  fountain: "/models/city/pavement-fountain.glb",
  motorcycle: "/models/racing/vehicle-motorcycle.glb",
  trucks: [
    "/models/racing/vehicle-truck-red.glb",
    "/models/racing/vehicle-truck-green.glb",
    "/models/racing/vehicle-truck-purple.glb",
    "/models/racing/vehicle-truck-yellow.glb",
  ],
  houses: [
    "/models/city/building-small-a.glb",
    "/models/city/building-small-b.glb",
    "/models/city/building-small-c.glb",
    "/models/city/building-small-d.glb",
  ],
};

// Kenney "Platformer Kit" (CC0) — seyirci ve sürücü figürleri
export const CHARACTER_MODEL = "/models/characters/character.glb";

const cache = new Map();
let loader = null;

function getLoader() {
  if (loader) return loader;
  const draco = new DRACOLoader();
  draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/");
  loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  loader.setMeshoptDecoder(MeshoptDecoder);
  return loader;
}

export function loadGltf(url) {
  if (cache.has(url)) return cache.get(url);
  const task = getLoader()
    .loadAsync(url)
    .then((gltf) => {
      const scene = gltf.scene || gltf.scenes?.[0];
      if (!scene) return null;
      scene.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (mat && mat.isMeshStandardMaterial) mat.envMapIntensity = 1.1;
        }
      });
      return scene;
    })
    .catch(() => null);
  cache.set(url, task);
  return task;
}

export function loadCarModel(type) {
  const url = CAR_MODELS[type];
  if (!url) return Promise.resolve(null);
  return loadGltf(url);
}

// Kenney araçları +X yönüne bakar; tekerlek düğümlerinden gerçek yönü bulup +Z'ye çevirir.
function alignCarForward(root) {
  root.updateMatrixWorld(true);
  const front = new THREE.Vector3();
  const back = new THREE.Vector3();
  let f = 0;
  let b = 0;
  root.traverse((node) => {
    const name = (node.name || "").toLowerCase();
    if (!name.includes("wheel")) return;
    const pos = node.getWorldPosition(new THREE.Vector3());
    if (name.includes("front")) {
      front.add(pos);
      f++;
    } else if (name.includes("back") || name.includes("rear")) {
      back.add(pos);
      b++;
    }
  });
  if (!f || !b) return;
  const dir = front.divideScalar(f).sub(back.divideScalar(b));
  if (dir.lengthSq() < 1e-4) return;
  root.rotation.y = -Math.atan2(dir.x, dir.z);
  root.updateMatrixWorld(true);
}

// Prosedürel gövdeyi GLB ile değiştirir; tekerlekler ve fizik aynı kalır.
export async function upgradeCarBody(carGroup, type) {
  if (!carGroup || carGroup.userData.glbApplied) return false;
  const model = await loadCarModel(type);
  if (!model || !carGroup.parent) return false;

  const car = model.clone(true);
  alignCarForward(car);

  const box = new THREE.Box3().setFromObject(car);
  const size = box.getSize(new THREE.Vector3());
  const scale = 4.6 / Math.max(size.x, size.z, 0.001);
  car.scale.setScalar(scale);

  const scaled = new THREE.Box3().setFromObject(car);
  const center = scaled.getCenter(new THREE.Vector3());
  car.position.set(-center.x, -scaled.min.y, -center.z);

  const ud = carGroup.userData || {};
  if (ud.bodyGroup) ud.bodyGroup.visible = false;
  for (const child of carGroup.children) {
    if (child === ud.shadow) continue;
    child.visible = false;
  }
  carGroup.add(car);
  carGroup.userData.glbApplied = true;
  return true;
}