import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const SHOWCASE = [
  { id: "sedan-sports", url: "/models/cars/sedan-sports.glb", x: -3.15 },
  { id: "race", url: "/models/cars/race.glb", x: 0 },
  { id: "race-future", url: "/models/cars/race-future.glb", x: 3.15 },
];

export default function MenuCarShowcase() {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let disposed = false;
    let frame = 0;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 3.9, 13.2);
    camera.lookAt(0, 0.58, 0);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.setAttribute("aria-label", "GT, Formula ve hiper otomobil 3D galerisi");
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xdce9ff, 0x151923, 2.15));
    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    key.position.set(-4, 7, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xe52b38, 2.7);
    rim.position.set(5, 3.5, -5);
    scene.add(rim);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 9),
      new THREE.MeshStandardMaterial({ color: 0x111720, metalness: 0.52, roughness: 0.42 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.04;
    scene.add(floor);

    const stage = new THREE.Group();
    scene.add(stage);
    for (const x of [-3.15, 0, 3.15]) {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.28, 1.34, 0.055, 48),
        new THREE.MeshStandardMaterial({ color: 0x202a36, metalness: 0.72, roughness: 0.34 })
      );
      pad.position.set(x, 0.015, 0);
      stage.add(pad);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.012, 8, 64),
        new THREE.MeshBasicMaterial({ color: 0xb92a38, transparent: true, opacity: 0.8 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, 0.055, 0);
      stage.add(ring);
    }

    const cars = new THREE.Group();
    scene.add(cars);
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    Promise.all(SHOWCASE.map(async (item) => {
      const gltf = await loader.loadAsync(item.url);
      if (disposed) return;
      const model = gltf.scene;
      model.traverse((object) => {
        if (!object.isMesh) return;
        object.castShadow = false;
        object.receiveShadow = false;
        if (Array.isArray(object.material)) object.material.forEach((material) => {
          if (material) material.envMapIntensity = Math.min(material.envMapIntensity ?? 0.8, 1.1);
        });
        else if (object.material) object.material.envMapIntensity = Math.min(object.material.envMapIntensity ?? 0.8, 1.1);
      });
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const scale = 2.65 / Math.max(size.x, size.z, 0.001);
      model.scale.setScalar(scale);
      model.position.set(
        item.x - center.x * scale,
        -bounds.min.y * scale,
        -center.z * scale
      );
      model.rotation.y = item.id === "race" ? -0.12 : 0.08;
      cars.add(model);
    })).catch((error) => {
      if (!disposed) console.warn("[APEX] Menü araç galerisi yüklenemedi:", error?.message || error);
    });

    const resize = () => {
      if (disposed) return;
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const render = (time) => {
      if (disposed) return;
      cars.rotation.y = Math.sin(time * 0.00022) * 0.045;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        const materials = object.material
          ? (Array.isArray(object.material) ? object.material : [object.material])
          : [];
        materials.forEach((material) => material?.dispose?.());
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="relative h-48 overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-[#18202b]/80 to-[#070a10]/90 sm:h-56">
      <div ref={hostRef} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#070a10] to-transparent" />
      <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex items-end justify-between">
        <div><p className="text-[8px] font-bold uppercase tracking-[.2em] text-red-300">Live 3D collection</p><p className="font-display text-sm font-black uppercase tracking-wide text-white">GT · Formula · Hyper</p></div>
        <span className="text-[8px] font-semibold uppercase tracking-[.18em] text-white/45">APEX garage</span>
      </div>
    </div>
  );
}
