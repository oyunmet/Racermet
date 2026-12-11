import * as THREE from "three";
import { BUILDING_MODELS, TREE_MODELS, loadGltf } from "./assets/modelLoader";

// Modeli kendi merkezine oturtup sıfır yükseklikte duran bir taşıyıcıya koyar.
function instanceOf(model, scale) {
  const clone = model.clone(true);
  clone.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
  });
  const box = new THREE.Box3().setFromObject(clone);
  const center = box.getCenter(new THREE.Vector3());
  clone.position.set(-center.x, -box.min.y, -center.z);
  const holder = new THREE.Group();
  holder.add(clone);
  holder.scale.setScalar(scale);
  return holder;
}

function clearOfTrack(pos, samples, halfWidth) {
  const limit = (halfWidth + 7) ** 2;
  for (let i = 0; i < samples.length; i += 4) {
    const s = samples[i].pos;
    const dx = pos.x - s.x;
    const dz = pos.z - s.z;
    if (dx * dx + dz * dz < limit) return false;
  }
  return true;
}

// Yolun iki yanına Kenney (CC0) ev ve ağaç modellerini yerleştirir.
export async function scatterVillage(group, samples, halfWidth, rng) {
  const [buildingModels, treeModels] = await Promise.all([
    Promise.all(BUILDING_MODELS.map(loadGltf)),
    Promise.all(TREE_MODELS.map(loadGltf)),
  ]);
  const buildings = buildingModels.filter(Boolean);
  const trees = treeModels.filter(Boolean);
  if (!buildings.length && !trees.length) return;

  const count = samples.length;
  let side = 1;
  let index = 0;

  for (let i = 4; i < count && buildings.length; i += 30) {
    const s = samples[i];
    const dist = halfWidth + 13 + rng() * 13;
    const holder = new THREE.Group();
    holder.position.copy(s.pos).addScaledVector(s.right, dist * side);
    holder.position.y = 0;
    if (!clearOfTrack(holder.position, samples, halfWidth)) continue;

    // Cephe yola bakar (Kenney binaları yerel +X yönüne bakar)
    const toRoad = s.right.clone().multiplyScalar(-side);
    holder.rotation.y = Math.atan2(-toRoad.z, toRoad.x) + (rng() - 0.5) * 0.3;
    holder.add(instanceOf(buildings[index % buildings.length], 1.05 + rng() * 0.45));
    group.add(holder);
    index++;
    side *= -1;
  }

  side = 1;
  for (let i = 12; i < count && trees.length; i += 26) {
    const s = samples[i];
    const dist = halfWidth + 4.5 + rng() * 5;
    const pos = s.pos.clone().addScaledVector(s.right, dist * side);
    if (!clearOfTrack(pos, samples, halfWidth)) continue;
    const holder = new THREE.Group();
    holder.position.set(pos.x, 0, pos.z);
    holder.rotation.y = rng() * Math.PI * 2;
    holder.add(instanceOf(trees[index % trees.length], 0.85 + rng() * 0.5));
    group.add(holder);
    side *= -1;
  }
}