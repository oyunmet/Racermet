import { useEffect, useRef } from "react";
import * as THREE from "three";
import { buildCar, makeEnvTexture } from "@/game/carFactory";

export default function CarViewer({ car, className }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    scene.environment = makeEnvTexture();

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(5.2, 2.1, 6.4);
    camera.lookAt(0, 0.85, 0);

    scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x14161b, 1.35));
    const key = new THREE.DirectionalLight(0xfff2d8, 2.2);
    key.position.set(6, 9, 5);
    scene.add(key);
    const rim = new THREE.PointLight(0x7fd4ff, 3.2, 22);
    rim.position.set(-6, 3, -4);
    scene.add(rim);

    const built = buildCar(car);
    built.group.position.y = 0.05;
    scene.add(built.group);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(6, 48),
      new THREE.MeshStandardMaterial({ color: 0x07080b, roughness: 0.55, metalness: 0.25 }),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.01;
    scene.add(disc);

    let raf = 0;
    const clock = new THREE.Clock();
    let angle = 0.6;

    const resize = () => {
      const w = mount.clientWidth || 300;
      const h = mount.clientHeight || 240;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, clock.getDelta());
      angle += dt * 0.35;
      built.group.rotation.y = Math.PI / 2 + Math.sin(angle) * 0.55;
      built.group.position.y = 0.05 + Math.sin(angle * 2) * 0.012;
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      built.dispose();
      disc.geometry.dispose();
      disc.material.dispose();
      scene.environment?.dispose?.();
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) mount.removeChild(renderer.domElement);
    };
  }, [car]);

  return <div ref={mountRef} className={className} />;
}