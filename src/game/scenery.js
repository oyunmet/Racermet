import * as THREE from "three";
import {
  BUILDING_MODELS,
  CAR_MODELS,
  CHARACTER_MODEL,
  PROP_MODELS,
  TREE_MODELS,
  loadGltf,
} from "./assets/modelLoader";

// Yol kenarı yaşam katmanı: köy evleri, ağaç kümeleri, tezahürat yapan seyirciler,
// park hâlindeki araçlar ve dalgalanan bayraklar. Modeller Kenney (CC0).

const MAX_HOUSES = 34;
const MAX_TREES = 96;
const MAX_CROWD = 96;
const MAX_PARKED = 14;
const MAX_FLAGS = 8;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Modeli tabanı y=0'da duracak şekilde ortalar ve ölçekli bir taşıyıcıya koyar.
function groundedClone(model, scale, options = {}) {
  const cast = options.cast !== false;
  const receive = options.receive !== false;
  const clone = model.clone(true);
  clone.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = cast;
    obj.receiveShadow = receive;
  });
  const box = new THREE.Box3().setFromObject(clone);
  const center = box.getCenter(new THREE.Vector3());
  clone.position.set(-center.x, -box.min.y, -center.z);

  const holder = new THREE.Group();
  holder.add(clone);
  holder.scale.setScalar(scale);
  return holder;
}

export function createScenery({ scene, samples, halfWidth = 8, quality = {} }) {
  const group = new THREE.Group();
  group.name = "trackside-scenery";
  scene.add(group);

  const animated = [];
  const rng = mulberry32(0x5eed1234);
  const density = Math.max(0.4, Math.min(1.4, Number(quality && quality.props) || 1));
  let disposed = false;

  const sampleAt = (index) => samples[index % samples.length];

  // Kenney modelleri yerel +X yönüne bakar; cepheyi yola çevirir.
  const facingRoad = (s, side) => {
    const dir = s.right.clone().multiplyScalar(-side);
    return Math.atan2(-dir.z, dir.x);
  };

  const place = (obj, s, lateral, along, yaw) => {
    const pos = s.pos.clone().addScaledVector(s.right, lateral).addScaledVector(s.tangent, along);
    obj.position.set(pos.x, 0, pos.z);
    obj.rotation.y = yaw;
    group.add(obj);
    return obj;
  };

  const step = (base) => Math.max(2, Math.round(base / density));

  Promise.all([
    Promise.all(BUILDING_MODELS.map(loadGltf)),
    Promise.all(TREE_MODELS.map(loadGltf)),
    Promise.all(Object.values(CAR_MODELS).map(loadGltf)),
    loadGltf(CHARACTER_MODEL),
    loadGltf(PROP_MODELS.flag),
    loadGltf(PROP_MODELS.trees),
  ])
    .then((loaded) => {
      if (disposed || !samples || samples.length < 8) return;

      const houseSets = loaded[0] || [];
      const treeSets = loaded[1] || [];
      const carSets = loaded[2] || [];
      const character = loaded[3];
      const flag = loaded[4];
      const bush = loaded[5];

      const houses = houseSets.filter(Boolean);
      const trees = treeSets.filter(Boolean).concat(bush ? [bush] : []);
      const cars = carSets.filter(Boolean);
      const total = samples.length;

      // 1) Köy evleri — yola bakan sıralar, aralarında ağaçlar
      let placedHouses = 0;
      let side = 1;
      for (let i = 18; i < total && placedHouses < MAX_HOUSES; i += step(36)) {
        const s = sampleAt(i);
        const rows = 1 + Math.floor(rng() * 3);
        for (let r = 0; r < rows && placedHouses < MAX_HOUSES; r++) {
          if (!houses.length) break;
          const lateral = (halfWidth + 15 + r * 7.5 + rng() * 3.5) * side;
          const house = groundedClone(houses[placedHouses % houses.length], 1 + rng() * 0.45);
          place(house, s, lateral, (rng() - 0.5) * 9, facingRoad(s, side) + (rng() - 0.5) * 0.25);
          placedHouses++;

          if (trees.length && rng() > 0.4) {
            const tree = groundedClone(trees[Math.floor(rng() * trees.length)], 0.9 + rng() * 0.55);
            place(tree, s, lateral + (rng() - 0.5) * 7, (rng() - 0.5) * 12, rng() * Math.PI * 2);
          }
        }
        side *= -1;
      }

      // 2) Ağaç kümeleri — yol kenarı ve arka plan
      let placedTrees = 0;
      for (let i = 6; i < total && placedTrees < MAX_TREES; i += step(15)) {
        const s = sampleAt(i);
        const cluster = 1 + Math.floor(rng() * 3);
        for (let k = 0; k < cluster && placedTrees < MAX_TREES; k++) {
          if (!trees.length) break;
          const dir = rng() > 0.5 ? 1 : -1;
          const lateral = (halfWidth + 5.5 + rng() * 14) * dir;
          const tree = groundedClone(trees[Math.floor(rng() * trees.length)], 0.85 + rng() * 0.75);
          place(tree, s, lateral, (rng() - 0.5) * 8, rng() * Math.PI * 2);
          placedTrees++;
        }
      }

      // 3) Seyirci kalabalığı — bariyer boyunca, tezahürat animasyonlu
      if (character) {
        let placed = 0;
        for (let i = 2; i < total && placed < MAX_CROWD; i += step(8)) {
          const s = sampleAt(i);
          const crowdSide = i % 4 < 2 ? 1 : -1;
          const cluster = 2 + Math.floor(rng() * 3);
          for (let k = 0; k < cluster && placed < MAX_CROWD; k++) {
            const fan = groundedClone(character, 0.82 + rng() * 0.26, { cast: false });
            const lateral = (halfWidth + 3.2 + rng() * 3.4) * crowdSide;
            place(fan, s, lateral, (rng() - 0.5) * 6, facingRoad(s, crowdSide) + (rng() - 0.5) * 0.6);
            animated.push({
              obj: fan,
              yaw: fan.rotation.y,
              phase: rng() * Math.PI * 2,
              rate: 3 + rng() * 3.5,
              kind: "crowd",
            });
            placed++;
          }
        }
      }

      // 4) Park hâlindeki araçlar — padok otoparkı
      if (cars.length) {
        for (let i = 0; i < MAX_PARKED; i++) {
          const s = sampleAt(24 + i * 3);
          const carSide = i % 2 === 0 ? 1 : -1;
          const car = groundedClone(cars[i % cars.length], 1);
          place(car, s, (halfWidth + 19 + (i % 2) * 3.5) * carSide, i * 2.2 - 9, facingRoad(s, carSide));
        }
      }

      // 5) Bayraklar — start düzlüğü
      if (flag) {
        for (let i = 0; i < MAX_FLAGS; i++) {
          const s = sampleAt(3 + i * 4);
          const flagSide = i % 2 === 0 ? -1 : 1;
          const pole = groundedClone(flag, 1.2);
          place(pole, s, (halfWidth + 1.8) * flagSide, 0, facingRoad(s, flagSide));
          animated.push({
            obj: pole,
            yaw: pole.rotation.y,
            phase: rng() * Math.PI * 2,
            rate: 2.2 + rng(),
            kind: "flag",
          });
        }
      }
    })
    .catch(() => {});

  const update = (dt, time) => {
    if (!animated.length) return;
    for (let i = 0; i < animated.length; i++) {
      const item = animated[i];
      const wave = Math.sin(time * item.rate + item.phase);
      if (item.kind === "crowd") {
        item.obj.position.y = Math.abs(wave) * 0.11;
        item.obj.rotation.y = item.yaw + wave * 0.14;
      } else {
        item.obj.rotation.z = wave * 0.12;
      }
    }
  };

  const dispose = () => {
    disposed = true;
    animated.length = 0;
    scene.remove(group);
    group.clear();
  };

  return { group, update, dispose };
}
