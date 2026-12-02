import * as THREE from "three";

export function createPhysicalPaintMaterial(
  source: THREE.MeshStandardMaterial,
): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial();
  THREE.Material.prototype.copy.call(material, source);
  material.color.copy(source.color);
  material.roughness = source.roughness;
  material.metalness = source.metalness;
  material.map = source.map;
  material.lightMap = source.lightMap;
  material.lightMapIntensity = source.lightMapIntensity;
  material.aoMap = source.aoMap;
  material.aoMapIntensity = source.aoMapIntensity;
  material.emissive.copy(source.emissive);
  material.emissiveMap = source.emissiveMap;
  material.emissiveIntensity = source.emissiveIntensity;
  material.bumpMap = source.bumpMap;
  material.bumpScale = source.bumpScale;
  material.normalMap = source.normalMap;
  material.normalMapType = source.normalMapType;
  material.normalScale.copy(source.normalScale);
  material.displacementMap = source.displacementMap;
  material.displacementScale = source.displacementScale;
  material.displacementBias = source.displacementBias;
  material.roughnessMap = source.roughnessMap;
  material.metalnessMap = source.metalnessMap;
  material.alphaMap = source.alphaMap;
  material.envMap = source.envMap;
  material.envMapRotation.copy(source.envMapRotation);
  material.envMapIntensity = source.envMapIntensity;
  material.wireframe = source.wireframe;
  material.wireframeLinewidth = source.wireframeLinewidth;
  material.wireframeLinecap = source.wireframeLinecap;
  material.wireframeLinejoin = source.wireframeLinejoin;
  material.flatShading = source.flatShading;
  material.fog = source.fog;
  return material;
}
