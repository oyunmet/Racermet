import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildCar, setCarPaint, disposeObject } from "@/game/carModel";

export default function GaragePreview({ car, paint }) {
  const hostRef = useRef(null);
  const carRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setClearAlpha(0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(5.4, 2.3, 6.2);
    camera.lookAt(0, 0.7, 0);

    const hemi = new THREE.HemisphereLight(0xbfe9e0, 0x0a0d10, 1.1);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    key.position.set(5, 8, 6);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x2fe3c4, 3.2);
    rim.position.set(-6, 3, -6);
    scene.add(rim);

    const warm = new THREE.PointLight(0xffb066, 18, 22);
    warm.position.set(-2, 2.4, 4);
    scene.add(warm);

    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const env = pmrem.fromScene(new RoomEnvironment(), 0.05);
      scene.environment = env.texture;
      scene.environmentIntensity = 0.9;
      pmrem.dispose();
    } catch {
      /* yedek: ortam yok */
    }

    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.35, 0.16, 64),
      new THREE.MeshStandardMaterial({ color: "#15181c", roughness: 0.35, metalness: 0.7 })
    );
    platform.position.y = -0.1;
    scene.add(platform);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.15, 0.02, 8, 96),
      new THREE.MeshStandardMaterial({
        color: "#2fe3c4",
        emissive: new THREE.Color("#2fe3c4"),
        emissiveIntensity: 2,
        roughness: 0.3,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.0;
    scene.add(ring);

    const model = buildCar({ type: car.type, paint: paint.hex, metal: paint.metal, detail: "high" });
    model.position.y = 0.02;
    const pivot = new THREE.Group();
    pivot.add(model);
    scene.add(pivot);
    carRef.current = model;

    let frame = 0;
    let raf = 0;
    const clock = new THREE.Clock();

    const resize = () => {
      const w = host.clientWidth || 480;
      const h = host.clientHeight || 320;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    };
    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      frame += dt;
      pivot.rotation.y += dt * 0.35;
      model.position.y = 0.02 + Math.sin(frame * 1.1) * 0.012;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      disposeObject(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      carRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [car.id, car.type]);

  useEffect(() => {
    if (carRef.current) setCarPaint(carRef.current, paint.hex, paint.metal);
  }, [paint]);

  return <div ref={hostRef} className="h-full w-full" />;
}