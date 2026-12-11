import * as THREE from "three";

const SKY_VERT = `
  varying vec3 vWorld;
  void main() {
    vWorld = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = `
  varying vec3 vWorld;
  uniform vec3 topColor;
  uniform vec3 horizonColor;
  uniform vec3 sunColor;
  uniform vec3 sunDir;
  uniform float haze;
  void main() {
    vec3 dir = normalize(vWorld);
    vec3 col = mix(horizonColor, topColor, smoothstep(-0.08, 0.62, dir.y));
    float sd = max(dot(dir, sunDir), 0.0);
    col += sunColor * pow(sd, 1400.0) * 2.4;
    col += sunColor * pow(sd, 14.0) * 0.22 * haze;
    float band = sin(dir.y * 26.0 + dir.x * 3.0) * 0.5 + 0.5;
    col += vec3(0.018) * band * smoothstep(0.02, 0.5, dir.y);
    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Tema renklerinden prosedürel HDRI + gökyüzü kubbesi + ışıklar üretir.
 * Harici doku dosyası gerektirmez.
 */
export function buildEnvironment({ renderer, theme, quality }) {
  const sunColor = new THREE.Color(theme.sun);
  const sunDir = new THREE.Vector3(0.46, 0.74, 0.3).normalize();

  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(theme.skyTop) },
      horizonColor: { value: new THREE.Color(theme.skyHorizon) },
      sunColor: { value: sunColor.clone() },
      sunDir: { value: sunDir.clone() },
      haze: { value: theme.props === "snow" ? 1.7 : 1 },
    },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), skyMat);

  // Yansıma haritası: gökyüzü + zemin + güneş diski
  let envRT = null;
  try {
    const envScene = new THREE.Scene();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), skyMat.clone());
    envScene.add(dome);

    const ground = new THREE.Mesh(
      new THREE.SphereGeometry(58, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.ground), side: THREE.BackSide })
    );
    envScene.add(ground);

    const disc = new THREE.Mesh(
      new THREE.SphereGeometry(7, 12, 8),
      new THREE.MeshBasicMaterial({ color: sunColor.clone().multiplyScalar(5) })
    );
    disc.position.copy(sunDir).multiplyScalar(44);
    envScene.add(disc);

    const pmrem = new THREE.PMREMGenerator(renderer);
    envRT = pmrem.fromScene(envScene, 0.03);
    pmrem.dispose();

    envScene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  } catch {
    envRT = null;
  }

  const hemi = new THREE.HemisphereLight(
    new THREE.Color(theme.skyHorizon),
    new THREE.Color(theme.ground),
    0.85
  );

  const sun = new THREE.DirectionalLight(sunColor.clone(), 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(quality.shadowSize, quality.shadowSize);
  sun.shadow.camera.left = -42;
  sun.shadow.camera.right = 42;
  sun.shadow.camera.top = 42;
  sun.shadow.camera.bottom = -42;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 240;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = quality.shadowRadius;

  return {
    sky,
    hemi,
    sun,
    sunDir,
    envRT,
    dispose() {
      sky.geometry.dispose();
      skyMat.dispose();
      if (envRT) envRT.dispose();
    },
  };
}