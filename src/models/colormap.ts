import * as THREE from 'three';

let colormapPromise: Promise<THREE.Texture | null> | null = null;

function loadTexture(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(
      url,
      (texture) => {
        texture.flipY = false;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        texture.needsUpdate = true;
        resolve(texture);
      },
      undefined,
      reject
    );
  });
}

export function loadColormap(): Promise<THREE.Texture | null> {
  if (!colormapPromise) {
    colormapPromise = loadTexture('/textures/colormap.png')
      .catch(() => loadTexture('/models/textures/colormap.png'))
      .catch(() => null);
  }
  return colormapPromise;
}

export function applyColormap(root: THREE.Object3D, map: THREE.Texture | null): void {
  root.traverse((child: THREE.Object3D) => {
    if (!(child as THREE.Mesh).isMesh) return;
    const mesh = child as THREE.Mesh;
    const isArray = Array.isArray(mesh.material);
    const materials = isArray ? (mesh.material as THREE.Material[]) : [mesh.material as THREE.Material];
    const next = materials.map((material) => {
      if (
        (material instanceof THREE.MeshStandardMaterial ||
          material instanceof THREE.MeshPhysicalMaterial) &&
        !material.map
      ) {
        const cloned = material.clone();
        cloned.map = map;
        cloned.color.set(0xffffff);
        cloned.needsUpdate = true;
        return cloned;
      }
      return material;
    });
    mesh.material = isArray ? next : next[0];
  });
}
