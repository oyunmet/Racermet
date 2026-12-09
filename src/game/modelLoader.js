import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { DRACO_DECODER } from "./assetManifest.js";
let loader = null;
const cache = new Map();
function getLoader() {
 if (loader) return loader;
 const draco = new DRACOLoader();
 draco.setDecoderPath(DRACO_DECODER);
 loader = new GLTFLoader();
 loader.setDRACOLoader(draco);
 return loader;
}
// GLB yükle (önbellekli). Hata olursa null döner, oyun çökmez.
export function loadModel(url) {
 if (!url) return Promise.resolve(null);
 if (cache.has(url)) return cache.get(url);
 const p = new Promise((resolve) => {
 getLoader().load(
 url,
 (gltf) => {
 gltf.scene.traverse((o) => {
 if (o.isMesh) {
 o.castShadow = true;
 o.receiveShadow = true;
 if (o.material) o.material.envMapIntensity = 1.0;
 }
 });
 resolve(gltf);
 },
 undefined,
 () => resolve(null)
 );
 });
 cache.set(url, p);
 return p;
}
// Yarış öncesi varlıkları ısıt. Hepsi opsiyonel, hata vermez.
export async function preloadAssets(urls) {
 await Promise.all((urls || []).filter(Boolean).map((u) => loadModel(u)));
}
export function cloneScene(gltf) {
 if (!gltf) return null;
 return gltf.scene.clone(true);
}