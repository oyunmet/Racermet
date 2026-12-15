import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import AssetManager from "./AssetManager";
import { CARS } from "./config";

export default class GarageViewer {
  constructor(container, paintHex = 0xc8102e, carId = "sedan-sports") {
    this.container = container;
    this.paintHex = paintHex;
    this.modelId = (CARS.find((c) => c.id === carId) || CARS[0]).model;
    this.assets = new AssetManager();
    this.disposed = false;
    this.spin = 0;
    this.dragging = false;
    this.velocity = 0.35;
  }

  async init() {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.touchAction = "pan-y";
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    this.camera.position.set(4.6, 2.3, 6.4);
    this.camera.lookAt(0, 0.85, 0);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.05);
      this.scene.environment = this.envRT.texture;
      pmrem.dispose();
    } catch {
      /* yansıma yok */
    }

    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(5, 8, 6);
    this.scene.add(key);
    const rim = new THREE.PointLight(0xe0a52a, 22, 20);
    rim.position.set(-5, 2.4, -4);
    this.scene.add(rim);
    const fill = new THREE.PointLight(0xfff1d6, 14, 20);
    fill.position.set(5, 2, -5);
    this.scene.add(fill);
    this.scene.add(new THREE.AmbientLight(0xfff4e2, 1.35));

    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.6, 0.26, 64),
      new THREE.MeshStandardMaterial({ color: 0x0d1117, metalness: 0.7, roughness: 0.32 })
    );
    platform.position.y = -0.13;
    this.scene.add(platform);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.35, 0.045, 8, 90),
      new THREE.MeshBasicMaterial({ color: 0xe0a52a })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.02;
    this.scene.add(ring);

    const grid = new THREE.GridHelper(14, 28, 0xc9b78e, 0xe0d4b8);
    grid.position.y = -0.26;
    this.scene.add(grid);

    this.carGroup = new THREE.Group();
    this.scene.add(this.carGroup);
    const model = await this.assets.loadCarModel(this.modelId, this.paintHex);
    if (this.disposed) return;
    this.carModel = model;
    this.carGroup.add(model);

    this.ro = new ResizeObserver(() => this._resize());
    this.ro.observe(this.container);
    this._bindDrag();
    this.clock = new THREE.Clock();
    this._loop();
  }

  _bindDrag() {
    const el = this.renderer.domElement;
    let lastX = 0;
    this._onDown = (event) => {
      this.dragging = true;
      lastX = event.clientX;
    };
    this._onMove = (event) => {
      if (!this.dragging) return;
      const dx = event.clientX - lastX;
      lastX = event.clientX;
      this.velocity = dx * 0.012;
      this.spin += dx * 0.012;
    };
    this._onUp = () => {
      this.dragging = false;
    };
    el.addEventListener("pointerdown", this._onDown);
    window.addEventListener("pointermove", this._onMove);
    window.addEventListener("pointerup", this._onUp);
  }

  _resize() {
    if (!this.renderer || !this.container) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  setPaint(hex) {
    this.paintHex = hex;
    if (!this.carModel) return;
    const root = this.carModel.userData?.inner || this.carModel;
    this.assets.paintCar(root, hex);
  }

  _loop = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this._loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    if (!this.dragging) {
      this.velocity *= 0.96;
      this.spin += dt * (0.18 + this.velocity);
    }
    if (this.carGroup) this.carGroup.rotation.y = this.spin;
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    if (this.renderer) {
      const el = this.renderer.domElement;
      el.removeEventListener("pointerdown", this._onDown);
      window.removeEventListener("pointermove", this._onMove);
      window.removeEventListener("pointerup", this._onUp);
      this.renderer.dispose();
      this.renderer.forceContextLoss?.();
      el.parentNode?.removeChild(el);
    }
    this.envRT?.dispose?.();
    this.scene?.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      const mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
      mats.forEach((m) => m?.dispose?.());
    });
    this.scene = null;
    this.renderer = null;
  }
}