import { useEffect, useRef } from "react";
import * as THREE from "three";
import { createCarModel } from "@/game/carModel";
import { createEnvMap } from "@/game/environment";

function disposeGroup(group) {
  group.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose?.();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m.dispose?.());
    }
  });
}

export default function CarPreview({ body, accent, className = "" }) {
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(4.6, 2.3, 5.4);
    camera.lookAt(0, 0.65, 0);

    const env = createEnvMap(renderer, {
      top: "#0a1220",
      mid: "#3d5c80",
      low: "#0d1219",
      bottom: "#05080d",
      strips: [
        { x: 52, y: 26, w: 130, h: 86, alpha: 0.95 },
        { x: 330, y: 18, w: 110, h: 70, alpha: 0.7 },
      ],
    });
    scene.environment = env;
    scene.environmentIntensity = 0.85;

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(5, 9, 7);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x5fd0ff, 1.6);
    rim.position.set(-6, 3.5, -5);
    scene.add(rim);
    const warm = new THREE.PointLight(0xf5b93f, 18, 20);
    warm.position.set(2, 1.2, -4);
    scene.add(warm);

    const pivot = new THREE.Group();
    scene.add(pivot);

    const resize = () => {
      const w = canvas.clientWidth || 320;
      const h = canvas.clientHeight || 240;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let raf;
    const clock = new THREE.Clock();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const t = clock.getElapsedTime();
      pivot.rotation.y = Math.sin(t * 0.35) * 0.6 + 0.5;
      pivot.position.y = Math.sin(t * 1.2) * 0.04;
      renderer.render(scene, camera);
    };
    loop();

    ctxRef.current = { scene, pivot };

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      ctxRef.current = null;
      disposeGroup(scene);
      env.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    while (ctx.pivot.children.length) {
      const child = ctx.pivot.children[0];
      ctx.pivot.remove(child);
      disposeGroup(child);
    }
    const model = createCarModel({ body, accent });
    model.group.position.y = 0;
    ctx.pivot.add(model.group);
  }, [body, accent]);

  return <canvas ref={canvasRef} className={className} />;
}