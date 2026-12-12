import * as THREE from "three";
import {
  BUILDING_MODELS,
  CHARACTER_MODEL,
  PROP_MODELS,
  TREE_MODELS,
  loadGltf,
} from "./assets/modelLoader";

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

// Padok bölgesi: takım çadırları, kamyonlar, motosiklet, seyirci ve orman
// şeritleri. Modeller Kenney "Racing Kit" / "City Kit" (CC0).
export async function scatterPaddock(group, samples, halfWidth, rng) {
  const [tents, trucks, character, smallTrees, forest] = await Promise.all([
    loadGltf(PROP_MODELS.tents),
    Promise.all(PROP_MODELS.trucks.map(loadGltf)),
    loadGltf(CHARACTER_MODEL),
    loadGltf(PROP_MODELS.trees),
    loadGltf(PROP_MODELS.forest),
  ]);
  const truckModels = trucks.filter(Boolean);
  const count = samples.length;

  // Takım çadırları — start düzlüğünün iki yanında
  if (tents) {
    [5, 11, 17].forEach((index, i) => {
      const s = samples[index % count];
      const side = i % 2 === 0 ? 1 : -1;
      const holder = new THREE.Group();
      holder.position.copy(s.pos).addScaledVector(s.right, (halfWidth + 17 + rng() * 4) * side);
      holder.position.y = 0;
      holder.rotation.y = rng() * Math.PI * 2;
      holder.add(instanceOf(tents, 2.1 + rng() * 0.5));
      group.add(holder);
    });
  }

  // Takım kamyonları — padok sırası
  if (truckModels.length) {
    for (let i = 0; i < 4; i++) {
      const s = samples[(26 + i * 5) % count];
      const holder = new THREE.Group();
      holder.position.copy(s.pos).addScaledVector(s.right, -(halfWidth + 22 + rng() * 3));
      holder.position.y = 0;
      const toRoad = s.right.clone();
      holder.rotation.y = Math.atan2(toRoad.x, toRoad.z) + (rng() - 0.5) * 0.12;
      holder.add(instanceOf(truckModels[i % truckModels.length], 1.5));
      group.add(holder);
    }
  }

  // Seyirci figürleri — tribün önünde kümeler
  if (character) {
    for (let i = 0; i < 18; i++) {
      const s = samples[(14 + Math.floor(rng() * 10)) % count];
      const holder = new THREE.Group();
      holder.position
        .copy(s.pos)
        .addScaledVector(s.right, halfWidth + 7.5 + rng() * 4)
        .addScaledVector(s.tangent, (rng() - 0.5) * 12);
      holder.position.y = 0;
      holder.rotation.y = rng() * Math.PI * 2;
      holder.add(instanceOf(character, 0.85 + rng() * 0.2));
      group.add(holder);
    }
  }

  // Yol kenarı ağaç şeridi
  if (smallTrees) {
    let side = 1;
    for (let i = 30; i < count; i += 42) {
      const s = samples[i];
      const holder = new THREE.Group();
      holder.position.copy(s.pos).addScaledVector(s.right, (halfWidth + 6 + rng() * 4) * side);
      holder.position.y = 0;
      holder.rotation.y = rng() * Math.PI * 2;
      holder.add(instanceOf(smallTrees, 1.4 + rng() * 0.8));
      group.add(holder);
      side *= -1;
    }
  }

  // Orman kümeleri — uzak çevre dokusu
  if (forest) {
    for (let i = 0; i < 5; i++) {
      const s = samples[Math.floor(rng() * count)];
      const side = rng() > 0.5 ? 1 : -1;
      const holder = new THREE.Group();
      holder.position.copy(s.pos).addScaledVector(s.right, (halfWidth + 26 + rng() * 18) * side);
      holder.position.y = 0;
      holder.rotation.y = rng() * Math.PI * 2;
      holder.add(instanceOf(forest, 1.6 + rng() * 0.7));
      group.add(holder);
    }
  }
}