import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { CAR_MODELS } from "./config";
import { glowTexture } from "./utils";

const SKIP_PAINT = /wheel|tyre|tire|glass|window|lamp|light|chrome|seat|interior|mirror|plate|shadow|brake|disc|badge|grill|screen/i;

export default class AssetManager {
  constructor() {
    this.loader = new GLTFLoader();
    this.loader.setMeshoptDecoder(MeshoptDecoder);
    this.cache = new Map();
    this.disposed = false;
  }

  load(url) {
    if (this.disposed) return Promise.reject(new Error("AssetManager is disposed"));
    if (!this.cache.has(url)) {
      const promise = new Promise((resolve, reject) => {
        this.loader.load(
          url,
          resolve,
          undefined,
          (error) => {
            console.warn(`[APEX] Model yüklenemedi: ${url}`, error?.message || error);
            reject(error);
          }
        );
      });
      this.cache.set(url, promise);
    }
    return this.cache.get(url);
  }

  async loadCarModel(id, paint, { forcePaint = false } = {}) {
    if (this.disposed) throw new Error("AssetManager is disposed");
    const cfg = CAR_MODELS.find((c) => c.id === id) || CAR_MODELS[0];
    try {
      let gltf;
      try {
        gltf = await this.load(cfg.url);
      } catch (primaryError) {
        if (this.disposed) throw primaryError;
        if (!cfg.fallbackUrl) throw primaryError;
        gltf = await this.load(cfg.fallbackUrl);
      }
      // Dispose sırasında tamamlanan ağ isteği, yeni araç kopyası oluşturmamalı.
      if (this.disposed) throw new Error("AssetManager disposed while loading");
      const built = this.prepareCar(gltf.scene, cfg, paint, { forcePaint });
      built.modelId = cfg.id;
      return built;
    } catch (error) {
      if (this.disposed) throw error;
      console.error(`[APEX] ${cfg.id} GLB yüklenemedi; basit yedek araç kullanılıyor. Dosya: ${cfg.url}`, error);
      const fallback = this.createFallbackCar(paint);
      fallback.modelId = "fallback";
      fallback.userData.loadError = String(error?.message || error);
      return fallback;
    }
  }

  prepareCar(scene, cfg, paint, { forcePaint = false } = {}) {
    const root = new THREE.Group();
    const inner = scene.clone(true);
    inner.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = false;
        if (Array.isArray(o.material)) o.material = o.material.map((m) => this.tuneGlbCarMaterial(m, o.name));
        else if (o.material) o.material = this.tuneGlbCarMaterial(o.material, o.name);
      }
    });
    inner.rotation.y = cfg.rotationY ?? 0;
    root.add(inner);
    root.updateMatrixWorld(true);

    let box = new THREE.Box3().setFromObject(root);
    let size = box.getSize(new THREE.Vector3());
    if (size.x > size.z * 1.05) {
      inner.rotation.y += Math.PI / 2;
      root.updateMatrixWorld(true);
      box.setFromObject(root);
      size = box.getSize(new THREE.Vector3());
    }
    const scale = (4.4 / Math.max(size.x, size.z)) * (cfg.scale || 1);
    root.scale.setScalar(scale);
    root.updateMatrixWorld(true);
    box.setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    root.position.set(-center.x, -box.min.y, -center.z);
    root.updateMatrixWorld(true);

    if (!cfg.preserveMaterials || forcePaint) this.paintCar(root, paint);

    const wheels = [];
    const q = new THREE.Quaternion();
    const inv = new THREE.Quaternion();
    const parentInv = new THREE.Quaternion();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const worldPos = new THREE.Vector3();
    const wheelName = /(?:wheel|tyre|tire)(?:[_ .-]|$)/i;
    const wheelNodes = [];
    root.traverse((o) => {
      if (o === root || !wheelName.test(o.name || "")) return;
      // Prefer the named wheel pivot/group; do not rotate every tyre/rim child separately.
      let parent = o.parent;
      while (parent && parent !== root) {
        if (wheelName.test(parent.name || "")) return;
        parent = parent.parent;
      }
      wheelNodes.push(o);
    });
    for (const wheelNode of wheelNodes) {
      let label = "";
      let ancestor = wheelNode;
      while (ancestor && ancestor !== root) {
        label += " " + (ancestor.name || "");
        ancestor = ancestor.parent;
      }
      // Spin is expressed in the wheel pivot's own local coordinates.
      wheelNode.getWorldQuaternion(q);
      inv.copy(q).invert();
      const axle = new THREE.Vector3(1, 0, 0).applyQuaternion(inv).normalize();
      // Steering is premultiplied, so its axis must be expressed in the
      // pivot parent's local coordinates (not world space and not wheel space).
      if (wheelNode.parent) wheelNode.parent.getWorldQuaternion(parentInv).invert();
      else parentInv.identity();
      const steerAxis = worldUp.clone().applyQuaternion(parentInv).normalize();
      wheelNode.getWorldPosition(worldPos);
      const isFront = /front/i.test(label)
        ? true
        : /rear|back/i.test(label) ? false : worldPos.z > 0;
      wheels.push({
        mesh: wheelNode,
        base: wheelNode.quaternion.clone(),
        axle,
        steerAxis,
        side: Math.sign(worldPos.x),
        front: isFront,
      });
    }

    this.addGlbCabinGlazing(root, cfg.id);
    this.addGlbGtBodywork(root, cfg.id);
    this.addGlbModelAccents(root, cfg.id);
    this.addGlbSedanDetails(root, cfg.id);
    this.addGlbVanUtilityDetails(root, cfg.id);
    this.addGlbFutureHypercarDetails(root, cfg.id);
    this.addGlbFormulaRaceDetails(root, cfg.id);
    this.addGlbWheelDetails(root, wheels);

    const group = new THREE.Group();
    group.add(root);
    const lodProxy = this.createCarLodProxy(paint);
    lodProxy.visible = false;
    group.add(lodProxy);
    const lights = this.addCarLights(group, root);
    const aeroDetails = this.addCarAeroDetails(group, root);
    group.userData.aeroDetails = aeroDetails;
    group.userData.lod = { high: root, low: lodProxy, switchDistance: 215 };
    group.userData.wheels = wheels;
    group.userData.lights = lights;
    let triangleCount = 0;
    let meshCount = 0;
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      meshCount += 1;
      const indexCount = o.geometry.index?.count;
      const vertexCount = o.geometry.attributes?.position?.count || 0;
      triangleCount += Math.floor((indexCount || vertexCount) / 3);
    });
    group.userData.stats = { triangleCount, meshCount, wheelCount: wheels.length };
    group.userData.inner = root;
    return group;
  }

  createCarLodProxy(paint = 0xc8102e) {
    // Uzak mesafede GLB yerine az poligonlu siluet kullanılır.
    const proxy = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: paint, roughness: 0.48, metalness: 0.28 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x182532, roughness: 0.34, metalness: 0.12 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.92 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x171d25, roughness: 0.52, metalness: 0.58 });
    const frontLampMat = new THREE.MeshBasicMaterial({ color: 0xffedc2, toneMapped: false });
    const rearLampMat = new THREE.MeshBasicMaterial({ color: 0xf32620, toneMapped: false });
    // Extruded side profiles replace the distant box silhouette with a sloped
    // hood, raised beltline and a proper fastback roof without adding draw calls.
    const bodyProfile = new THREE.Shape();
    bodyProfile.moveTo(-2.08, 0.39);
    bodyProfile.lineTo(-1.78, 0.57);
    bodyProfile.lineTo(-0.98, 0.72);
    bodyProfile.lineTo(1.12, 0.69);
    bodyProfile.lineTo(1.9, 0.5);
    bodyProfile.lineTo(2.08, 0.38);
    bodyProfile.lineTo(1.82, 0.29);
    bodyProfile.lineTo(-1.84, 0.29);
    bodyProfile.closePath();
    const bodyGeometry = new THREE.ExtrudeGeometry(bodyProfile, {
      depth: 1.72, bevelEnabled: true, bevelSegments: 2,
      steps: 1, bevelSize: 0.055, bevelThickness: 0.045,
    });
    bodyGeometry.translate(0, 0, -0.86);
    bodyGeometry.rotateY(Math.PI / 2);
    const body = new THREE.Mesh(bodyGeometry, bodyMat);
    const cabinProfile = new THREE.Shape();
    cabinProfile.moveTo(-1.02, 0.68);
    cabinProfile.lineTo(-0.52, 1.2);
    cabinProfile.lineTo(0.48, 1.2);
    cabinProfile.lineTo(1.14, 0.68);
    cabinProfile.closePath();
    const cabinGeometry = new THREE.ExtrudeGeometry(cabinProfile, {
      depth: 1.36, bevelEnabled: true, bevelSegments: 2,
      steps: 1, bevelSize: 0.035, bevelThickness: 0.03,
    });
    cabinGeometry.translate(0, 0, -0.68);
    cabinGeometry.rotateY(Math.PI / 2);
    const cabin = new THREE.Mesh(cabinGeometry, glassMat);
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 0.18), trimMat);
    frontBumper.position.set(0, 0.38, 2.06);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.13, 0.04), trimMat);
    grille.position.set(0, 0.49, 2.12);
    const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 0.2), trimMat);
    rearDiffuser.position.set(0, 0.35, -2.06);
    const rearWing = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.07, 0.28), trimMat);
    rearWing.position.set(0, 1.12, -1.88);
    proxy.add(body, cabin, frontBumper, grille, rearDiffuser, rearWing);
    for (const x of [-0.62, 0.62]) {
      const headlamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.045), frontLampMat);
      headlamp.position.set(x, 0.72, 2.045);
      proxy.add(headlamp);
      const taillamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.045), rearLampMat);
      taillamp.position.set(x, 0.72, -2.045);
      proxy.add(taillamp);
    }
    const wheelGeometry = new THREE.CylinderGeometry(0.29, 0.29, 0.2, 10);
    wheelGeometry.rotateZ(Math.PI / 2);
    const hubGeometry = new THREE.CylinderGeometry(0.105, 0.105, 0.035, 10);
    hubGeometry.rotateZ(Math.PI / 2);
    const rotorGeometry = new THREE.CylinderGeometry(0.205, 0.205, 0.025, 12);
    rotorGeometry.rotateZ(Math.PI / 2);
    const rotorMat = new THREE.MeshStandardMaterial({
      color: 0x77818a, metalness: 0.88, roughness: 0.48,
    });
    const caliperGeometry = new THREE.BoxGeometry(0.055, 0.14, 0.1);
    const caliperMat = new THREE.MeshStandardMaterial({
      color: 0xb52b25, metalness: 0.35, roughness: 0.52,
    });
    const spokeGeometry = new THREE.BoxGeometry(0.025, 0.255, 0.035);
    const rotors = new THREE.InstancedMesh(rotorGeometry, rotorMat, 8);
    const calipers = new THREE.InstancedMesh(caliperGeometry, caliperMat, 8);
    const spokes = new THREE.InstancedMesh(spokeGeometry, trimMat, 40);
    const dummy = new THREE.Object3D();
    let rotorIndex = 0;
    let spokeIndex = 0;
    let caliperIndex = 0;
    for (const x of [-0.88, 0.88]) {
      for (const z of [-1.35, 1.35]) {
        const wheel = new THREE.Mesh(wheelGeometry, tireMat);
        wheel.position.set(x, 0.32, z);
        proxy.add(wheel);
        for (const side of [-1, 1]) {
          const faceX = x + side * 0.105;
          const hub = new THREE.Mesh(hubGeometry, trimMat);
          hub.position.set(x + side * 0.105, 0.32, z);
          proxy.add(hub);

          dummy.position.set(x + side * 0.075, 0.32, z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          rotors.setMatrixAt(rotorIndex++, dummy.matrix);

          for (let spoke = 0; spoke < 5; spoke++) {
            const angle = (spoke / 5) * Math.PI * 2;
            dummy.position.set(faceX + side * 0.012, 0.32 + Math.cos(angle) * 0.105, z + Math.sin(angle) * 0.105);
            dummy.rotation.set(angle, 0, 0);
            dummy.updateMatrix();
            spokes.setMatrixAt(spokeIndex++, dummy.matrix);
          }

          dummy.position.set(faceX + side * 0.018, 0.37, z + 0.15);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          calipers.setMatrixAt(caliperIndex++, dummy.matrix);
        }
      }
    }
    rotors.instanceMatrix.needsUpdate = true;
    spokes.instanceMatrix.needsUpdate = true;
    calipers.instanceMatrix.needsUpdate = true;
    proxy.add(rotors, spokes, calipers);
    proxy.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    return proxy;
  }
  tuneGlbCarMaterial(source, meshName = "") {
    if (!source) return source;
    let mat = source.clone();
    const label = `${meshName} ${mat.name || ""}`.toLowerCase();
    const isGlass = /glass|window|windshield|windscreen/i.test(label);
    const isRubber = /wheel|tyre|tire|rubber/i.test(label);
    const isMetalTrim = /chrome|rim|alloy|metal|exhaust|grille|grill/i.test(label);
    const isLight = /lamp|light|headlight|taillight|indicator/i.test(label);
    const isBodyPaint = /body|paint|shell|car.?body|chassis.?paint|exterior/i.test(label);

    // GLB gövde boyasını MeshPhysicalMaterial'a yükselt: MeshStandardMaterial
    // clearcoat özelliğini desteklemez; kopyalama PBR haritalarını korur.
    if (isBodyPaint && !mat.isMeshPhysicalMaterial) {
      const physical = new THREE.MeshPhysicalMaterial();
      physical.copy(mat);
      physical.clearcoat = 0.82;
      physical.clearcoatRoughness = 0.2;
      mat = physical;
    }

    // GLB renklerini, UV koordinatlarını ve PBR texture haritalarını koru.
    // Her yüzeye kendi fiziksel malzeme tepkisini uygula.
    if (isRubber) {
      if ("roughness" in mat) mat.roughness = Math.max(mat.roughness ?? 0.8, 0.78);
      if ("metalness" in mat) mat.metalness = Math.min(mat.metalness ?? 0, 0.08);
      if ("envMapIntensity" in mat) mat.envMapIntensity = Math.min(mat.envMapIntensity ?? 0.35, 0.4);
    } else if (isMetalTrim) {
      if ("roughness" in mat) mat.roughness = Math.max(0.24, Math.min(mat.roughness ?? 0.32, 0.42));
      if ("metalness" in mat) mat.metalness = Math.max(0.55, Math.min(mat.metalness ?? 0.7, 0.85));
      if ("envMapIntensity" in mat) mat.envMapIntensity = Math.min(mat.envMapIntensity ?? 0.8, 1.0);
    } else if (isGlass) {
      if ("roughness" in mat) mat.roughness = Math.max(mat.roughness ?? 0.12, 0.12);
      if ("metalness" in mat) mat.metalness = Math.min(mat.metalness ?? 0, 0.12);
      if ("envMapIntensity" in mat) mat.envMapIntensity = Math.min(mat.envMapIntensity ?? 0.8, 0.9);
    } else if (isLight) {
      if ("roughness" in mat) mat.roughness = Math.max(mat.roughness ?? 0.2, 0.2);
      if ("metalness" in mat) mat.metalness = Math.min(mat.metalness ?? 0, 0.15);
    } else {
      // Otomobil verniği: kontrollü metalik taban ve yumuşak clearcoat.
      if ("roughness" in mat) mat.roughness = Math.max(0.29, Math.min(mat.roughness ?? 0.42, 0.46));
      if ("metalness" in mat) mat.metalness = Math.max(0.28, Math.min(mat.metalness ?? 0.42, 0.58));
      if ("clearcoat" in mat) mat.clearcoat = Math.max(mat.clearcoat ?? 0, 0.72);
      if ("clearcoatRoughness" in mat) mat.clearcoatRoughness = Math.max(0.18, Math.min(mat.clearcoatRoughness ?? 0.24, 0.28));
      if ("envMapIntensity" in mat) mat.envMapIntensity = Math.min(mat.envMapIntensity ?? 0.8, 0.9);
    }
    mat.needsUpdate = true;
    return mat;
  }
  paintCar(root, hex) {
    // Önce açıkça gövde/boya olarak etiketlenmiş yüzeyleri seç.
    // Modelde bu adlandırma yoksa yalnızca en büyük uygun yüzeyi boya;
    // cam, lastik, metal trim ve iç mekân materyallerini koru.
    const bodyLabel = /body|paint|shell|car.?body|chassis.?paint|exterior/i;
    const excludedLabel = /wheel|tyre|tire|glass|window|windshield|windscreen|chrome|rim|alloy|metal|exhaust|grill|grille|seat|interior|mirror|plate|shadow|brake|disc|badge|lamp|light|carbon|rubber|plastic|trim/i;
    const explicitTargets = new Set();
    const fallbackTargets = [];
    let biggest = null;
    let biggestVerts = -1;

    root.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const verts = o.geometry.attributes?.position?.count || 0;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((mat) => {
        if (!mat || !mat.color) return;
        const label = `${o.name || ""} ${mat.name || ""}`;
        if (excludedLabel.test(label)) return;
        // Fiziksel cam/kaplama özellikleri, adlandırma eksik olsa da korunur.
        if (mat.transparent || (mat.opacity !== undefined && mat.opacity < 0.98) ||
            (mat.transmission !== undefined && mat.transmission > 0.01)) return;

        const target = { material: mat, verts };
        fallbackTargets.push(target);
        if (bodyLabel.test(label)) explicitTargets.add(mat);
        if (verts > biggestVerts) {
          biggestVerts = verts;
          biggest = mat;
        }
      });
    });

    const chosen = explicitTargets.size
      ? [...explicitTargets]
      : biggest
        ? [biggest]
        : fallbackTargets.length
          ? [fallbackTargets[0].material]
          : [];

    for (const mat of chosen) {
      mat.color.setHex(hex);
      if ("metalness" in mat) mat.metalness = Math.max(mat.metalness ?? 0.35, 0.42);
      if ("roughness" in mat) mat.roughness = Math.min(Math.max(mat.roughness ?? 0.34, 0.24), 0.4);
      if ("envMapIntensity" in mat) mat.envMapIntensity = Math.min(Math.max(mat.envMapIntensity ?? 0.8, 0.8), 1.15);
      if ("clearcoat" in mat) {
        mat.clearcoat = Math.max(mat.clearcoat ?? 0, 0.8);
        mat.clearcoatRoughness = Math.min(mat.clearcoatRoughness ?? 0.2, 0.2);
      }
      mat.needsUpdate = true;
    }
  }

  addGlbFormulaRaceDetails(root, modelId) {
    if (modelId !== "race") return null;
    root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(root);
    const size = bounds.getSize(new THREE.Vector3());
    const width = size.x;
    const length = size.z;
    const front = bounds.max.z;
    const rear = bounds.min.z;
    const bottom = bounds.min.y;
    const top = bounds.max.y;
    const carbon = new THREE.MeshStandardMaterial({
      color: 0x101820, metalness: 0.7, roughness: 0.32,
    });
    const alloy = new THREE.MeshStandardMaterial({
      color: 0x7c8995, metalness: 0.9, roughness: 0.26,
    });
    const accent = new THREE.MeshStandardMaterial({
      color: 0xc51d2b, metalness: 0.42, roughness: 0.3,
    });
    const formula = new THREE.Group();
    formula.name = "apex-formula-open-wheel-aero";

    // Three-element front wing with tall endplates.
    for (let flap = 0; flap < 3; flap++) {
      const element = new THREE.Mesh(
        new THREE.BoxGeometry(width * (0.88 - flap * 0.055), size.y * 0.035, length * 0.045),
        flap === 0 ? accent : carbon
      );
      element.position.set(0, bottom + size.y * (0.14 + flap * 0.045), front + length * (0.018 + flap * 0.028));
      element.rotation.x = -0.035;
      formula.add(element);
    }
    for (const side of [-1, 1]) {
      const endplate = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.025, size.y * 0.22, length * 0.1),
        carbon
      );
      endplate.position.set(side * width * 0.46, bottom + size.y * 0.24, front + length * 0.055);
      formula.add(endplate);
    }

    // Elevated rear wing, twin uprights and endplates.
    const rearWing = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.72, size.y * 0.045, length * 0.075),
      accent
    );
    rearWing.position.set(0, top + size.y * 0.13, rear + length * 0.1);
    formula.add(rearWing);
    for (const side of [-1, 1]) {
      const upright = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.025, size.y * 0.19, length * 0.035),
        alloy
      );
      upright.position.set(side * width * 0.19, top + size.y * 0.045, rear + length * 0.1);
      formula.add(upright);
      const endplate = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.022, size.y * 0.16, length * 0.09),
        carbon
      );
      endplate.position.set(side * width * 0.37, top + size.y * 0.13, rear + length * 0.1);
      formula.add(endplate);
    }

    // Raised cockpit protection hoop, aligned above the centerline.
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(width * 0.105, width * 0.012, 8, 28, Math.PI),
      alloy
    );
    hoop.rotation.z = Math.PI;
    hoop.position.set(0, top + size.y * 0.035, length * 0.02);
    formula.add(hoop);
    const hoopBrace = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.025, size.y * 0.13, length * 0.025),
      alloy
    );
    hoopBrace.position.set(0, top + size.y * 0.005, length * 0.02);
    formula.add(hoopBrace);

    // Exposed double-wishbone suspension links connect the monocoque to each
    // named wheel pivot, giving the open-wheel car a more credible race chassis.
    const suspensionMat = new THREE.MeshStandardMaterial({
      color: 0x9aa5ae, metalness: 0.88, roughness: 0.28,
    });
    const suspensionDark = new THREE.MeshStandardMaterial({
      color: 0x202832, metalness: 0.72, roughness: 0.34,
    });
    const suspensionRadius = Math.max(width * 0.006, 0.009);
    const linkGeometry = new THREE.CylinderGeometry(suspensionRadius * 0.72, suspensionRadius, 1, 8);
    const linkGeometryDark = new THREE.CylinderGeometry(suspensionRadius * 0.9, suspensionRadius * 0.9, 1, 8);
    const linkAxis = new THREE.Vector3(0, 1, 0);
    const linkStart = new THREE.Vector3();
    const linkEnd = new THREE.Vector3();
    const linkDirection = new THREE.Vector3();
    const linkMid = new THREE.Vector3();
    const suspension = new THREE.Group();
    suspension.name = "apex-formula-suspension-links";
    root.traverse((wheelNode) => {
      if (!wheelNode.isObject3D || !/(?:wheel|tyre|tire)/i.test(wheelNode.name || "")) return;
      let parent = wheelNode.parent;
      while (parent && parent !== root) {
        if (/(?:wheel|tyre|tire)/i.test(parent.name || "")) return;
        parent = parent.parent;
      }
      const wheelWorld = wheelNode.getWorldPosition(new THREE.Vector3());
      const wheelLocal = root.worldToLocal(wheelWorld.clone());
      const frontAxle = /front/i.test(wheelNode.name || "");
      const inboardX = wheelLocal.x * 0.48;
      const inboardY = wheelLocal.y + size.y * (frontAxle ? 0.13 : 0.1);
      const inboardZ = wheelLocal.z + (frontAxle ? -length * 0.045 : length * 0.045);
      const anchors = [
        [inboardX, inboardY, inboardZ - length * 0.035],
        [inboardX, inboardY - size.y * 0.12, inboardZ + length * 0.035],
        [inboardX * 0.9, inboardY + size.y * 0.18, inboardZ],
      ];
      for (let arm = 0; arm < anchors.length; arm++) {
        linkStart.set(...anchors[arm]);
        linkEnd.copy(wheelLocal);
        linkEnd.y += arm === 2 ? size.y * 0.12 : -size.y * 0.025;
        linkDirection.subVectors(linkEnd, linkStart);
        const span = linkDirection.length();
        if (span < 0.04) continue;
        linkMid.addVectors(linkStart, linkEnd).multiplyScalar(0.5);
        const rod = new THREE.Mesh(arm === 2 ? linkGeometryDark : linkGeometry, arm === 2 ? suspensionDark : suspensionMat);
        rod.position.copy(linkMid);
        rod.scale.y = span;
        rod.quaternion.setFromUnitVectors(linkAxis, linkDirection.normalize());
        suspension.add(rod);
      }
    });
    suspension.traverse((object) => {
      if (object.isMesh) object.castShadow = true;
    });
    formula.add(suspension);

    // Low central floor strake and subtle sidepod accents.
    const floorStrake = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.16, size.y * 0.045, length * 0.58),
      carbon
    );
    floorStrake.position.set(0, bottom + size.y * 0.055, 0);
    formula.add(floorStrake);
    for (const side of [-1, 1]) {
      const podAccent = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.018, size.y * 0.035, length * 0.24),
        accent
      );
      podAccent.position.set(side * width * 0.32, bottom + size.y * 0.38, -length * 0.035);
      formula.add(podAccent);
    }

    formula.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = false;
    });
    root.add(formula);
    return formula;
  }

  addGlbFutureHypercarDetails(root, modelId) {
    if (modelId !== "race-future") return null;
    root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(root);
    const size = bounds.getSize(new THREE.Vector3());
    const width = size.x;
    const length = size.z;
    const front = bounds.max.z;
    const rear = bounds.min.z;
    const bottom = bounds.min.y;
    const top = bounds.max.y;
    const carbon = new THREE.MeshStandardMaterial({
      color: 0x101820, metalness: 0.76, roughness: 0.3,
    });
    const alloy = new THREE.MeshStandardMaterial({
      color: 0x738b9d, metalness: 0.9, roughness: 0.22,
    });
    const light = new THREE.MeshBasicMaterial({
      color: 0x35d9ff, toneMapped: false,
    });
    const dark = new THREE.MeshStandardMaterial({
      color: 0x080e16, metalness: 0.3, roughness: 0.58,
    });
    const hyper = new THREE.Group();
    hyper.name = "apex-futurist-hypercar-aero";

    // Floating rear wing and twin sculpted supports.
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.76, size.y * 0.045, length * 0.075),
      carbon
    );
    wing.position.set(0, top + size.y * 0.065, rear + length * 0.12);
    wing.rotation.x = -0.055;
    hyper.add(wing);
    for (const side of [-1, 1]) {
      const support = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.035, size.y * 0.16, length * 0.035),
        alloy
      );
      support.position.set(side * width * 0.22, top + size.y * 0.015, rear + length * 0.12);
      hyper.add(support);
    }

    // Full-width rear light signature and deep lower diffuser.
    const rearLight = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.62, size.y * 0.025, length * 0.018),
      light
    );
    rearLight.position.set(0, bottom + size.y * 0.68, rear - length * 0.012);
    hyper.add(rearLight);
    const diffuser = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.7, size.y * 0.075, length * 0.09),
      dark
    );
    diffuser.position.set(0, bottom + size.y * 0.09, rear - length * 0.018);
    hyper.add(diffuser);
    for (let fin = -2; fin <= 2; fin++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.018, size.y * 0.105, length * 0.11),
        alloy
      );
      blade.position.set(fin * width * 0.13, bottom + size.y * 0.12, rear + length * 0.025);
      hyper.add(blade);
    }

    // Narrow side aero blades and illuminated front splitter edge.
    for (const side of [-1, 1]) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.035, size.y * 0.075, length * 0.54),
        carbon
      );
      blade.position.set(side * width * 0.49, bottom + size.y * 0.16, 0);
      hyper.add(blade);
    }
    const splitter = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.82, size.y * 0.035, length * 0.085),
      carbon
    );
    splitter.position.set(0, bottom + size.y * 0.095, front + length * 0.018);
    hyper.add(splitter);
    const frontLight = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.48, size.y * 0.018, length * 0.012),
      light
    );
    frontLight.position.set(0, bottom + size.y * 0.37, front + length * 0.018);
    hyper.add(frontLight);

    // Raised central dorsal spine adds a recognizable electric-hypercar silhouette.
    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.075, size.y * 0.035, length * 0.43),
      alloy
    );
    spine.position.set(0, top + size.y * 0.018, length * 0.015);
    hyper.add(spine);

    hyper.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = false;
    });
    root.add(hyper);
    return hyper;
  }

  addGlbVanUtilityDetails(root, modelId) {
    if (modelId !== "van") return null;
    root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(root);
    const size = bounds.getSize(new THREE.Vector3());
    const width = size.x;
    const length = size.z;
    const rear = bounds.min.z;
    const top = bounds.max.y;
    const bottom = bounds.min.y;
    const metal = new THREE.MeshStandardMaterial({
      color: 0x87939e, metalness: 0.88, roughness: 0.3,
    });
    const black = new THREE.MeshStandardMaterial({
      color: 0x151a20, metalness: 0.28, roughness: 0.68,
    });
    const darkRubber = new THREE.MeshStandardMaterial({
      color: 0x20252b, metalness: 0.12, roughness: 0.86,
    });
    const utility = new THREE.Group();
    utility.name = "apex-van-custom-utility-kit";

    // Two roof rails with three crossbars, scaled to the van's actual roof footprint.
    const railGeo = new THREE.BoxGeometry(width * 0.035, size.y * 0.035, length * 0.58);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, black);
      rail.position.set(side * width * 0.34, top + size.y * 0.018, length * 0.015);
      utility.add(rail);
      for (let foot = -1; foot <= 1; foot++) {
        const mount = new THREE.Mesh(
          new THREE.BoxGeometry(width * 0.045, size.y * 0.045, length * 0.035),
          metal
        );
        mount.position.set(
          side * width * 0.34,
          top + size.y * 0.008,
          foot * length * 0.22
        );
        utility.add(mount);
      }
    }
    for (const zFactor of [-0.23, 0, 0.23]) {
      const crossbar = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.78, size.y * 0.025, length * 0.025),
        metal
      );
      crossbar.position.set(0, top + size.y * 0.045, zFactor * length);
      utility.add(crossbar);
    }

    // Rear access ladder: twin rails and four evenly spaced rungs.
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.025, size.y * 0.48, length * 0.025),
        metal
      );
      rail.position.set(side * width * 0.29, bottom + size.y * 0.49, rear - length * 0.012);
      utility.add(rail);
    }
    for (let rung = 0; rung < 4; rung++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.58, size.y * 0.022, length * 0.025),
        black
      );
      step.position.set(0, bottom + size.y * (0.25 + rung * 0.14), rear - length * 0.022);
      utility.add(step);
    }

    // Protective lower side cladding and a rear loading step.
    for (const side of [-1, 1]) {
      const cladding = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.025, size.y * 0.12, length * 0.46),
        darkRubber
      );
      cladding.position.set(side * width * 0.49, bottom + size.y * 0.19, 0);
      utility.add(cladding);
    }
    const loadingStep = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.72, size.y * 0.055, length * 0.065),
      black
    );
    loadingStep.position.set(0, bottom + size.y * 0.09, rear - length * 0.025);
    utility.add(loadingStep);

    utility.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = false;
    });
    root.add(utility);
    return utility;
  }

  addGlbSedanDetails(root, modelId) {
    if (modelId !== "sedan") return null;
    root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(root);
    const size = bounds.getSize(new THREE.Vector3());
    const width = size.x;
    const length = size.z;
    const front = bounds.max.z;
    const rear = bounds.min.z;
    const midY = bounds.min.y + size.y * 0.36;
    const chrome = new THREE.MeshStandardMaterial({
      color: 0xaab6c2, metalness: 0.92, roughness: 0.2,
    });
    const dark = new THREE.MeshStandardMaterial({
      color: 0x101820, metalness: 0.52, roughness: 0.4,
    });
    const gloss = new THREE.MeshPhysicalMaterial({
      color: 0x151d26, metalness: 0.48, roughness: 0.24, clearcoat: 0.8,
    });
    const trim = new THREE.Group();
    trim.name = "apex-sedan-lx-exterior-trim";

    // Front fascia: a recessed dark grille with four slim metallic horizontal bars.
    const grille = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.34, size.y * 0.105, length * 0.014),
      dark
    );
    grille.position.set(0, midY, front + length * 0.006);
    trim.add(grille);
    for (let i = 0; i < 4; i++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.32, size.y * 0.009, length * 0.008),
        chrome
      );
      bar.position.set(0, midY - size.y * 0.035 + i * size.y * 0.023, front + length * 0.016);
      trim.add(bar);
    }

    // Thin trunk lip and rear bumper accent define the sedan's separate rear profile.
    const trunkLip = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.58, size.y * 0.025, length * 0.035),
      gloss
    );
    trunkLip.position.set(0, bounds.max.y - size.y * 0.19, rear + length * 0.065);
    trunkLip.rotation.x = -0.035;
    trim.add(trunkLip);
    const rearAccent = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.62, size.y * 0.018, length * 0.012),
      chrome
    );
    rearAccent.position.set(0, bounds.min.y + size.y * 0.28, rear - length * 0.008);
    trim.add(rearAccent);

    // Subtle bright beltline strips and flush handles on both sides.
    for (const side of [-1, 1]) {
      const beltline = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.012, size.y * 0.014, length * 0.52),
        chrome
      );
      beltline.position.set(side * width * 0.49, bounds.min.y + size.y * 0.47, 0);
      trim.add(beltline);
      for (const zFactor of [-0.12, 0.18]) {
        const handle = new THREE.Mesh(
          new THREE.BoxGeometry(width * 0.014, size.y * 0.018, length * 0.045),
          chrome
        );
        handle.position.set(side * width * 0.495, bounds.min.y + size.y * 0.52, zFactor * length);
        trim.add(handle);
      }
    }

    trim.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = false;
    });
    root.add(trim);
    return trim;
  }

  addGlbModelAccents(root, modelId) {
    // Model-specific trim is attached to the loaded high-detail GLB, not the LOD proxy.
    if (modelId !== "hatchback-sports") return null;
    root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(root);
    const size = bounds.getSize(new THREE.Vector3());
    const width = size.x;
    const length = size.z;
    const rear = bounds.min.z;
    const top = bounds.max.y;
    const carbon = new THREE.MeshStandardMaterial({
      color: 0x111820, metalness: 0.7, roughness: 0.34,
    });
    const satin = new THREE.MeshStandardMaterial({
      color: 0x46515b, metalness: 0.82, roughness: 0.28,
    });
    const dark = new THREE.MeshStandardMaterial({
      color: 0x090e14, metalness: 0.2, roughness: 0.7,
    });
    const accents = new THREE.Group();
    accents.name = "apex-hatch-sport-model-accents";

    // Compact roof spoiler: blade and two pedestals follow the hatchback's measured width.
    const spoiler = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.68, 0.055, length * 0.075),
      carbon
    );
    spoiler.position.set(0, top - size.y * 0.055, rear + length * 0.095);
    spoiler.rotation.x = -0.07;
    accents.add(spoiler);
    for (const side of [-1, 1]) {
      const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.055, size.y * 0.105, length * 0.035),
        satin
      );
      pedestal.position.set(
        side * width * 0.22,
        top - size.y * 0.105,
        rear + length * 0.105
      );
      accents.add(pedestal);

      // Narrow side sill accent, kept inside the measured body envelope.
      const sill = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.025, size.y * 0.045, length * 0.48),
        carbon
      );
      sill.position.set(
        side * width * 0.465,
        bounds.min.y + size.y * 0.16,
        (bounds.min.z + bounds.max.z) * 0.5
      );
      accents.add(sill);
    }

    // Rear bumper lower valance and four vertical diffuser strakes.
    const valance = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.72, size.y * 0.075, length * 0.055),
      carbon
    );
    valance.position.set(0, bounds.min.y + size.y * 0.13, rear - length * 0.012);
    accents.add(valance);
    for (let i = -1.5; i <= 1.5; i++) {
      const strake = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.012, size.y * 0.095, length * 0.065),
        satin
      );
      strake.position.set(
        i * width * 0.17,
        bounds.min.y + size.y * 0.16,
        rear + length * 0.018
      );
      accents.add(strake);
    }

    // Rear hatch wiper and a slim high-mounted brake-light strip.
    const wiper = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.34, size.y * 0.012, length * 0.012),
      dark
    );
    wiper.position.set(0, top - size.y * 0.19, rear + length * 0.105);
    wiper.rotation.z = -0.035;
    accents.add(wiper);
    const brakeStrip = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.28, size.y * 0.018, length * 0.012),
      new THREE.MeshBasicMaterial({ color: 0xff241c, toneMapped: false })
    );
    brakeStrip.position.set(0, top - size.y * 0.025, rear + length * 0.115);
    accents.add(brakeStrip);

    accents.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = false;
    });
    root.add(accents);
    return accents;
  }

  addGlbGtBodywork(root, modelId) {
    // GT Race Pro için yüksek detaylı, gerçek GLB gövdesine bağlı aero parçaları.
    if (modelId !== "sedan-sports") return null;
    root.updateMatrixWorld(true);
    const worldBounds = new THREE.Box3().setFromObject(root);
    // Geometry is parented to root, so authored positions must use root-local space.
    const localMin = root.worldToLocal(worldBounds.min.clone());
    const localMax = root.worldToLocal(worldBounds.max.clone());
    const bounds = new THREE.Box3(localMin, localMax);
    const size = bounds.getSize(new THREE.Vector3());
    const halfWidth = size.x * 0.5;
    const front = bounds.max.z;
    const rear = bounds.min.z;
    const floor = bounds.min.y;
    const darkCarbon = new THREE.MeshStandardMaterial({
      color: 0x101820, metalness: 0.68, roughness: 0.34,
    });
    const graphite = new THREE.MeshStandardMaterial({
      color: 0x343d47, metalness: 0.82, roughness: 0.3,
    });
    const ventDark = new THREE.MeshStandardMaterial({
      color: 0x080c11, metalness: 0.22, roughness: 0.72,
    });
    const aero = new THREE.Group();
    aero.name = "apex-gt-race-pro-bodywork";

    // Close the open underside of the source shell; without this pan the track
    // remains visible through the large gap between the elevated body and tyres.
    const undertrayShape = new THREE.Shape();
    const trayHalfWidth = Math.min(halfWidth * 0.86, 0.76);
    const trayFront = front - size.z * 0.055;
    const trayRear = rear + size.z * 0.055;
    undertrayShape.moveTo(-trayHalfWidth * 0.82, trayRear);
    undertrayShape.quadraticCurveTo(-trayHalfWidth, trayRear, -trayHalfWidth, trayRear + size.z * 0.12);
    undertrayShape.lineTo(-trayHalfWidth, trayFront - size.z * 0.12);
    undertrayShape.quadraticCurveTo(-trayHalfWidth, trayFront, -trayHalfWidth * 0.78, trayFront);
    undertrayShape.lineTo(trayHalfWidth * 0.78, trayFront);
    undertrayShape.quadraticCurveTo(trayHalfWidth, trayFront, trayHalfWidth, trayFront - size.z * 0.12);
    undertrayShape.lineTo(trayHalfWidth, trayRear + size.z * 0.12);
    undertrayShape.quadraticCurveTo(trayHalfWidth, trayRear, trayHalfWidth * 0.82, trayRear);
    undertrayShape.closePath();
    const undertrayGeometry = new THREE.ExtrudeGeometry(undertrayShape, {
      depth: 0.12, bevelEnabled: true, bevelSegments: 2,
      bevelSize: 0.025, bevelThickness: 0.018, curveSegments: 8,
    });
    undertrayGeometry.translate(0, 0, -0.12);
    undertrayGeometry.rotateX(Math.PI / 2);
    const undertray = new THREE.Mesh(undertrayGeometry, darkCarbon);
    undertray.name = "apex-gt-full-length-carbon-undertray";
    undertray.position.y = floor + 0.285;
    aero.add(undertray);

    // Longitudinal chassis rails and cross-members add real depth to the underside.
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.105, size.z * 0.66),
        graphite
      );
      rail.position.set(side * trayHalfWidth * 0.56, floor + 0.245, (front + rear) * 0.5);
      rail.name = "apex-gt-underbody-longitudinal-rail";
      aero.add(rail);
    }
    for (const zFactor of [-0.24, 0.24]) {
      const crossMember = new THREE.Mesh(
        new THREE.BoxGeometry(trayHalfWidth * 1.72, 0.055, 0.095),
        graphite
      );
      crossMember.position.set(0, floor + 0.225, zFactor * size.z);
      crossMember.name = "apex-gt-underbody-crossmember";
      aero.add(crossMember);
    }

    const splitter = new THREE.Mesh(
      new THREE.BoxGeometry(size.x * 0.88, 0.075, size.z * 0.105),
      darkCarbon
    );
    splitter.position.set(0, floor + 0.11, front + 0.015);
    aero.add(splitter);

    const rearDiffuser = new THREE.Mesh(
      new THREE.BoxGeometry(size.x * 0.72, 0.105, size.z * 0.105),
      darkCarbon
    );
    rearDiffuser.position.set(0, floor + 0.13, rear - 0.012);
    aero.add(rearDiffuser);

    // Diffuser fins run front-to-back and remain within the body width.
    for (let i = -2; i <= 2; i++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, 0.13, size.z * 0.12),
        graphite
      );
      fin.position.set(i * halfWidth * 0.22, floor + 0.17, rear + size.z * 0.035);
      aero.add(fin);
    }

    // Side skirts and front canards are dimensioned from this model's bounds.
    for (const side of [-1, 1]) {
      const skirt = new THREE.Mesh(
        new THREE.BoxGeometry(size.x * 0.055, 0.105, size.z * 0.62),
        darkCarbon
      );
      skirt.position.set(side * halfWidth * 0.88, floor + 0.16, (front + rear) * 0.5);
      aero.add(skirt);

      const canard = new THREE.Mesh(
        new THREE.BoxGeometry(size.x * 0.17, 0.035, size.z * 0.07),
        graphite
      );
      canard.position.set(side * halfWidth * 0.34, floor + 0.22, front + 0.045);
      canard.rotation.y = side * 0.13;
      aero.add(canard);

      // Three recessed-looking hood extraction louvers per side.
      for (let vent = 0; vent < 3; vent++) {
        const louver = new THREE.Mesh(
          new THREE.BoxGeometry(size.x * 0.035, 0.018, size.z * 0.105),
          ventDark
        );
        louver.position.set(
          side * halfWidth * (0.2 + vent * 0.105),
          bounds.max.y * 0.91,
          front - size.z * (0.22 + vent * 0.095)
        );
        aero.add(louver);
      }
    }

    // A raised GT rear wing with two supports, scaled to the real body bounds.
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(size.x * 0.78, 0.065, size.z * 0.085),
      darkCarbon
    );
    wing.position.set(0, bounds.max.y * 0.94, rear + size.z * 0.13);
    wing.rotation.x = -0.045;
    aero.add(wing);
    for (const side of [-1, 1]) {
      const support = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.22, 0.055),
        graphite
      );
      support.position.set(side * halfWidth * 0.27, bounds.max.y * 0.86, rear + size.z * 0.13);
      aero.add(support);
    }

    // Sculpted wheel-arch lips follow the actual GLB wheel pivots instead of
    // using square fender blocks. Rounded tube profiles create a continuous
    // shoulder highlight and visually connect the body to each wheel opening.
    const archMat = new THREE.MeshPhysicalMaterial({
      color: 0x252d36, metalness: 0.72, roughness: 0.28,
      clearcoat: 0.82, clearcoatRoughness: 0.2,
    });
    const shoulderMat = new THREE.MeshStandardMaterial({
      color: 0x9aa6b1, metalness: 0.82, roughness: 0.3,
    });
    const wheelPivots = [];
    root.traverse((object) => {
      if (!object.name || !/(?:wheel|tyre|tire)(?:[_ .-]|$)/i.test(object.name)) return;
      let parent = object.parent;
      while (parent && parent !== root) {
        if (/(?:wheel|tyre|tire)(?:[_ .-]|$)/i.test(parent.name || "")) return;
        parent = parent.parent;
      }
      const center = root.worldToLocal(object.getWorldPosition(new THREE.Vector3()));
      const wheelBounds = new THREE.Box3().setFromObject(object);
      const wheelSize = wheelBounds.getSize(new THREE.Vector3());
      const rootScale = Math.max(Math.abs(root.scale.y), 0.0001);
      const radius = Math.max(0.22, Math.min(0.48, Math.max(wheelSize.y, wheelSize.z) * 0.53 / rootScale));
      wheelPivots.push({ center, radius });
    });
    for (const wheel of wheelPivots) {
      const points = [];
      // Upper half of the wheel opening, from rear shoulder to front shoulder.
      for (let step = 0; step <= 24; step++) {
        const angle = Math.PI * (step / 24);
        points.push(new THREE.Vector3(
          wheel.center.x + Math.sign(wheel.center.x || 1) * 0.045,
          wheel.center.y + Math.sin(angle) * (wheel.radius + 0.055),
          wheel.center.z + Math.cos(angle) * (wheel.radius + 0.055)
        ));
      }
      const archCurve = new THREE.CatmullRomCurve3(points);
      const archLip = new THREE.Mesh(
        new THREE.TubeGeometry(archCurve, 36, Math.max(0.018, size.x * 0.006), 8, false),
        archMat
      );
      archLip.name = "apex-gt-rounded-wheel-arch";
      aero.add(archLip);
    }

    // Longitudinal side character lines and hood creases break the flat,
    // toy-like read of large panels while remaining close to the factory skin.
    for (const side of [-1, 1]) {
      const shoulderCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * halfWidth * 0.91, floor + size.y * 0.48, rear + size.z * 0.2),
        new THREE.Vector3(side * halfWidth * 0.98, floor + size.y * 0.55, rear + size.z * 0.48),
        new THREE.Vector3(side * halfWidth * 0.99, floor + size.y * 0.56, front - size.z * 0.28),
        new THREE.Vector3(side * halfWidth * 0.88, floor + size.y * 0.52, front - size.z * 0.08),
      ]);
      const shoulder = new THREE.Mesh(
        new THREE.TubeGeometry(shoulderCurve, 40, Math.max(0.012, size.x * 0.0025), 6, false),
        shoulderMat
      );
      shoulder.name = "apex-gt-side-shoulder-crease";
      aero.add(shoulder);
    }
    for (const side of [-1, 1]) {
      const hoodCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * halfWidth * 0.1, bounds.max.y * 0.91, front - size.z * 0.36),
        new THREE.Vector3(side * halfWidth * 0.22, bounds.max.y * 0.94, front - size.z * 0.24),
        new THREE.Vector3(side * halfWidth * 0.29, bounds.max.y * 0.92, front - size.z * 0.08),
      ]);
      aero.add(new THREE.Mesh(
        new THREE.TubeGeometry(hoodCurve, 18, Math.max(0.01, size.x * 0.002), 6, false),
        shoulderMat
      ));
    }

    aero.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = false;
    });
    root.add(aero);
    return aero;
  }

  addGlbCabinGlazing(root, modelId) {
    // Kapalı kokpitli GLB modellerine ayrı, fiziksel cam yüzeyi ekle.
    // Formula açık kokpit modelini özellikle dışarıda bırak.
    const closedCockpitModels = ["sedan-sports", "hatchback-sports", "sedan", "van", "race-future"];
    if (!closedCockpitModels.includes(modelId)) return null;

    root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(root);
    const size = bounds.getSize(new THREE.Vector3());
    const width = Math.min(size.x * 0.76, 1.48);
    const topY = Math.min(bounds.max.y * 0.94, 1.22);
    const baseY = Math.max(topY * 0.54, bounds.min.y + 0.48);
    const frontZ = Math.min(size.z * 0.24, 1.02);
    const rearZ = -Math.min(size.z * 0.23, 0.96);
    if (width < 0.65 || topY - baseY < 0.18 || frontZ - rearZ < 0.8) return null;

    const profile = new THREE.Shape();
    profile.moveTo(-frontZ, baseY);
    profile.quadraticCurveTo(-frontZ * 0.82, topY * 0.88, -frontZ * 0.52, topY);
    profile.lineTo(-rearZ * 0.56, topY);
    profile.quadraticCurveTo(-rearZ * 0.84, topY * 0.88, -rearZ, baseY);
    profile.closePath();

    const geometry = new THREE.ExtrudeGeometry(profile, {
      depth: width, bevelEnabled: true, bevelSegments: 2,
      steps: 1, bevelSize: 0.018, bevelThickness: 0.012,
    });
    geometry.translate(0, 0, -width / 2);
    geometry.rotateY(Math.PI / 2);
    // Keep the canopy smoked, but let authored seats and cockpit hardware
    // remain visible through it. The hatchback has no detailed cabin meshes yet,
    // so retain its original opaque treatment until its interior is built.
    const hasDetailedInterior = ["sedan-sports", "sedan", "van", "race-future"].includes(modelId);
    const material = new THREE.MeshPhysicalMaterial({
      color: 0x091522, metalness: 0.42, roughness: 0.2,
      transparent: hasDetailedInterior,
      opacity: hasDetailedInterior ? 0.46 : 1,
      transmission: hasDetailedInterior ? 0.12 : 0,
      thickness: hasDetailedInterior ? 0.08 : 0,
      clearcoat: 1, clearcoatRoughness: 0.1,
      side: THREE.DoubleSide, depthWrite: !hasDetailedInterior,
    });
    const glazing = new THREE.Mesh(geometry, material);
    glazing.name = "apex-glb-cabin-glazing";
    glazing.castShadow = false;
    glazing.receiveShadow = false;
    glazing.renderOrder = 2;
    root.add(glazing);
    return glazing;
  }

  addGlbWheelDetails(root, wheels) {
    // GLB teker pivotlarına çok kollu jant, havalandırmalı disk ve kaliper katmanları ekle.
    if (!Array.isArray(wheels) || wheels.length === 0) return;
    root.updateMatrixWorld(true);
    const unit = 1 / Math.max(Math.abs(root.scale.x), 0.0001);
    const rotorMat = new THREE.MeshStandardMaterial({ color: 0x78838d, metalness: 0.92, roughness: 0.38 });
    const caliperMat = new THREE.MeshStandardMaterial({ color: 0xb52b25, metalness: 0.42, roughness: 0.4 });
    const spokeMat = new THREE.MeshStandardMaterial({ color: 0xaeb8c2, metalness: 0.9, roughness: 0.2 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x202832, metalness: 0.84, roughness: 0.28 });
    const boltMat = new THREE.MeshStandardMaterial({ color: 0xc3cbd2, metalness: 0.94, roughness: 0.2 });
    const ringGeo = new THREE.TorusGeometry(0.178 * unit, 0.012 * unit, 8, 32);
    ringGeo.rotateY(Math.PI / 2);
    const discGeo = new THREE.CylinderGeometry(0.155 * unit, 0.155 * unit, 0.018 * unit, 32);
    discGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.047 * unit, 0.047 * unit, 0.035 * unit, 16);
    hubGeo.rotateZ(Math.PI / 2);
    const spokeGeo = new THREE.BoxGeometry(0.014 * unit, 0.145 * unit, 0.026 * unit);
    const splitSpokeGeo = new THREE.BoxGeometry(0.011 * unit, 0.092 * unit, 0.022 * unit);
    const barrelGeo = new THREE.CylinderGeometry(0.158 * unit, 0.158 * unit, 0.19 * unit, 32, 1, true);
    barrelGeo.rotateZ(Math.PI / 2);
    const lipGeo = new THREE.TorusGeometry(0.158 * unit, 0.009 * unit, 8, 32);
    lipGeo.rotateY(Math.PI / 2);
    const caliperGeo = new THREE.BoxGeometry(0.052 * unit, 0.112 * unit, 0.078 * unit);
    const ventGeo = new THREE.CylinderGeometry(0.006 * unit, 0.006 * unit, 0.021 * unit, 8);
    ventGeo.rotateZ(Math.PI / 2);
    const boltGeo = new THREE.CylinderGeometry(0.008 * unit, 0.008 * unit, 0.012 * unit, 8);
    boltGeo.rotateZ(Math.PI / 2);
    // Shallow rubber tread blocks are instanced separately for each wheel pivot.
    const treadGeo = new THREE.BoxGeometry(0.145 * unit, 0.012 * unit, 0.034 * unit);
    const treadMat = new THREE.MeshStandardMaterial({ color: 0x171a1e, roughness: 0.96, metalness: 0.0 });

    for (const wheel of wheels) {
      const pivot = wheel.mesh;
      if (!pivot || !pivot.isObject3D) continue;
      // Parent hardware to the animated pivot so spokes, discs and calipers
      // rotate with the wheel instead of remaining fixed in the vehicle root.
      const detail = new THREE.Group();
      detail.name = "apex-glb-wheel-hardware";
      detail.position.set(0, 0, 0);
      detail.quaternion.identity();
      pivot.add(detail);

      const treadCount = 48;
      // Read the authored tyre radius from this GLB pivot so tread sits on the
      // actual rubber surface instead of a fixed radius that may be buried.
      const wheelBounds = new THREE.Box3().setFromObject(pivot);
      const wheelSize = wheelBounds.getSize(new THREE.Vector3());
      const treadRadius = Math.max(wheelSize.y, wheelSize.z) /
        (2 * Math.max(Math.abs(root.scale.x), 0.0001)) * 0.92;
      const hasAuthoredHardware =
        !!pivot.getObjectByName("Forged alloy lip") &&
        !!pivot.getObjectByName("Centre lock hub");
      const treadInstances = new THREE.InstancedMesh(treadGeo, treadMat, treadCount);
      treadInstances.name = "apex-tyre-tread";
      treadInstances.castShadow = true;
      treadInstances.receiveShadow = true;
      const treadDummy = new THREE.Object3D();
      for (let i = 0; i < treadCount; i++) {
        const angle = (i / treadCount) * Math.PI * 2;
        treadDummy.position.set(0, Math.cos(angle) * treadRadius, Math.sin(angle) * treadRadius);
        treadDummy.rotation.set(angle, 0, i % 2 ? 0.16 : -0.16);
        treadDummy.scale.set(1, 1, 1);
        treadDummy.updateMatrix();
        treadInstances.setMatrixAt(i, treadDummy.matrix);
      }
      treadInstances.instanceMatrix.needsUpdate = true;
      pivot.add(treadInstances);

      for (const side of [-1, 1]) {
        const face = new THREE.Group();
        face.position.x = side * 0.105 * unit;
        detail.add(face);
        // The new GT GLB already contains its own forged lip, hub and rotor.
        // Keep those authored parts and add only the missing spoke/vent details.
        if (!hasAuthoredHardware) {
          const barrel = new THREE.Mesh(barrelGeo, darkMat);
          barrel.position.x = -side * 0.012 * unit;
          face.add(barrel);
          const lip = new THREE.Mesh(lipGeo, spokeMat);
          lip.position.x = side * 0.025 * unit;
          face.add(lip);
          const disc = new THREE.Mesh(discGeo, rotorMat);
          disc.position.x = -side * 0.018 * unit;
          face.add(disc);
          const ring = new THREE.Mesh(ringGeo, darkMat);
          ring.position.x = side * 0.012 * unit;
          face.add(ring);
          const hub = new THREE.Mesh(hubGeo, spokeMat);
          hub.position.x = side * 0.018 * unit;
          face.add(hub);
        }
        // Ten thin spokes create a denser forged-alloy face.
        for (let i = 0; i < 10; i++) {
          const angle = (i / 10) * Math.PI * 2;
          const spoke = new THREE.Mesh(spokeGeo, spokeMat);
          spoke.position.set(side * 0.02 * unit, Math.cos(angle) * 0.091 * unit, Math.sin(angle) * 0.091 * unit);
          spoke.rotation.x = -angle;
          face.add(spoke);
          // Split each main spoke into a swept pair for a forged Y-spoke profile.
          for (const branch of [-1, 1]) {
            const fork = new THREE.Mesh(splitSpokeGeo, spokeMat);
            const forkAngle = angle + branch * 0.17;
            fork.position.set(
              side * 0.021 * unit,
              Math.cos(forkAngle) * 0.112 * unit,
              Math.sin(forkAngle) * 0.112 * unit
            );
            fork.rotation.x = -forkAngle;
            face.add(fork);
          }
        }
        // Rotor cooling perforations and five visible wheel fasteners.
        for (let i = 0; i < 12; i++) {
          const angle = (i / 12) * Math.PI * 2;
          const vent = new THREE.Mesh(ventGeo, darkMat);
          vent.position.set(-side * 0.018 * unit, Math.cos(angle) * 0.128 * unit, Math.sin(angle) * 0.128 * unit);
          face.add(vent);
        }
        for (let i = 0; i < 5; i++) {
          const angle = (i / 5) * Math.PI * 2;
          const bolt = new THREE.Mesh(boltGeo, boltMat);
          bolt.position.set(side * 0.024 * unit, Math.cos(angle) * 0.061 * unit, Math.sin(angle) * 0.061 * unit);
          face.add(bolt);
        }
        const caliper = new THREE.Mesh(caliperGeo, caliperMat);
        caliper.position.set(-side * 0.025 * unit, 0.105 * unit, 0);
        face.add(caliper);
      }
      detail.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
    }
  }

  addCarAeroDetails(group, referenceRoot = null) {
    // Shared low-poly aero kit adds readable racing-car details to every loaded GLB.
    const carbon = new THREE.MeshStandardMaterial({
      color: 0x111820, metalness: 0.62, roughness: 0.38,
    });
    const darkMetal = new THREE.MeshStandardMaterial({
      color: 0x343d47, metalness: 0.82, roughness: 0.28,
    });
    const details = new THREE.Group();
    details.name = "apex-aero-details";

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.075, 0.34), carbon);
    splitter.position.set(0, 0.22, 2.02);
    details.add(splitter);

    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 0.34), carbon);
    diffuser.position.set(0, 0.2, -2.02);
    details.add(diffuser);
    for (let i = -2; i <= 2; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, 0.32), darkMetal);
      fin.position.set(i * 0.27, 0.24, -2.03);
      details.add(fin);
    }

    for (const side of [-1, 1]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 2.7), carbon);
      skirt.position.set(side * 0.88, 0.25, -0.02);
      details.add(skirt);

      const support = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.34, 6), darkMetal);
      support.position.set(side * 0.62, 0.62, -1.72);
      support.rotation.z = -0.12;
      details.add(support);
    }

    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.075, 0.28), carbon);
    wing.position.set(0, 0.82, -1.82);
    wing.rotation.x = -0.04;
    details.add(wing);

    // Subtle exterior hardware: mirror stalks/pods, flush door handles and twin exhaust tips.
    const mirrorPodGeo = new THREE.BoxGeometry(0.22, 0.105, 0.16);
    const mirrorGlassGeo = new THREE.BoxGeometry(0.012, 0.068, 0.112);
    const mirrorGlassMat = new THREE.MeshStandardMaterial({
      color: 0x8fa6b8, metalness: 0.82, roughness: 0.18,
    });
    const handleGeo = new THREE.BoxGeometry(0.13, 0.035, 0.025);
    const exhaustGeo = new THREE.CylinderGeometry(0.052, 0.058, 0.16, 10);
    exhaustGeo.rotateX(Math.PI / 2);
    const exhaustMat = new THREE.MeshStandardMaterial({
      color: 0x89939d, metalness: 0.9, roughness: 0.24,
    });
    const exhaustInnerGeo = new THREE.CylinderGeometry(0.034, 0.038, 0.012, 10);
    exhaustInnerGeo.rotateX(Math.PI / 2);
    const exhaustInnerMat = new THREE.MeshStandardMaterial({
      color: 0x171b20, metalness: 0.32, roughness: 0.76,
    });
    for (const side of [-1, 1]) {
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.045), darkMetal);
      stalk.position.set(side * 0.91, 0.82, 0.72);
      stalk.rotation.z = side * -0.12;
      details.add(stalk);

      const mirror = new THREE.Mesh(mirrorPodGeo, carbon);
      mirror.position.set(side * 1.0, 0.87, 0.72);
      details.add(mirror);
      const mirrorGlass = new THREE.Mesh(mirrorGlassGeo, mirrorGlassMat);
      mirrorGlass.position.set(side * 1.112, 0.875, 0.72);
      details.add(mirrorGlass);

      const handle = new THREE.Mesh(handleGeo, darkMetal);
      handle.position.set(side * 0.91, 0.62, -0.12);
      details.add(handle);
    }
    for (const x of [-0.42, 0.42]) {
      const exhaust = new THREE.Mesh(exhaustGeo, exhaustMat);
      exhaust.position.set(x, 0.235, -2.12);
      details.add(exhaust);
      const inner = new THREE.Mesh(exhaustInnerGeo, exhaustInnerMat);
      inner.position.set(x, 0.235, -2.205);
      details.add(inner);
    }

    const ventGeo = new THREE.BoxGeometry(0.22, 0.025, 0.48);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const vent = new THREE.Mesh(ventGeo, darkMetal);
        vent.position.set(side * (0.34 + i * 0.09), 0.59, 1.05 - i * 0.08);
        vent.rotation.y = side * 0.12;
        details.add(vent);
      }
    }

    // Fine body shut-lines and functional-looking intake/grille inserts.
    const seamMat = new THREE.MeshStandardMaterial({
      color: 0x202832, metalness: 0.28, roughness: 0.68,
    });
    const grilleSlatGeo = new THREE.BoxGeometry(0.92, 0.018, 0.018);
    for (let i = 0; i < 4; i++) {
      const slat = new THREE.Mesh(grilleSlatGeo, darkMetal);
      slat.position.set(0, 0.43 + i * 0.038, 2.105);
      details.add(slat);
    }
    const intakeGeo = new THREE.BoxGeometry(0.34, 0.16, 0.035);
    for (const side of [-1, 1]) {
      const intake = new THREE.Mesh(intakeGeo, carbon);
      intake.position.set(side * 0.66, 0.36, 2.075);
      details.add(intake);

      const hoodSeam = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.012, 0.82), seamMat
      );
      hoodSeam.position.set(side * 0.48, 0.665, 1.38);
      details.add(hoodSeam);

      const doorSeam = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.22, 0.018), seamMat
      );
      doorSeam.position.set(side * 0.955, 0.51, -0.38);
      details.add(doorSeam);

      const rearVent = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.025, 0.04), darkMetal
      );
      rearVent.position.set(side * 0.48, 0.42, -2.105);
      details.add(rearVent);
    }
    // GLB modellerinin ölçüleri aynı değil. Sabit ölçülü aero parçalarını
    // gerçek model sınırlarına uydur; böylece kanat/etek/aynalarda havada kalma
    // ve gövde dışına taşma riski azalır.
    if (referenceRoot?.isObject3D) {
      referenceRoot.updateWorldMatrix(true, true);
      const bounds = new THREE.Box3().setFromObject(referenceRoot);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      if (Number.isFinite(size.x + size.y + size.z) && size.x > 0 && size.y > 0 && size.z > 0) {
        const fit = (value) => THREE.MathUtils.clamp(value, 0.55, 1.45);
        details.scale.set(
          fit(size.x / 2.2),
          fit(size.y / 1.1),
          fit(size.z / 4.4)
        );
        details.position.set(center.x, bounds.min.y, center.z);
      }
    }
    details.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = false;
      }
    });
    group.add(details);
    return details;
  }

  addCarLights(group, referenceRoot = null) {
    // Işıkları sabit varsayılan ölçü yerine gerçek GLB sınırlarına yerleştir.
    let halfLength = 2.2;
    let lampOffsetX = 0.62;
    let lampY = 0.68;
    let lampScale = 1;
    if (referenceRoot?.isObject3D) {
      referenceRoot.updateWorldMatrix(true, true);
      const bounds = new THREE.Box3().setFromObject(referenceRoot);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      if (size.x > 0 && size.y > 0 && size.z > 0) {
        halfLength = size.z * 0.5;
        lampOffsetX = size.x * 0.28;
        lampY = bounds.min.y + size.y * 0.58;
        lampScale = THREE.MathUtils.clamp(size.x / 2.2, 0.55, 1.35);
        void center;
      }
    }
    const tex = glowTexture();
    const headMat = new THREE.SpriteMaterial({
      map: tex,
      color: 0xfff3d6,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.95,
    });
    const tailMat = new THREE.SpriteMaterial({
      map: tex,
      color: 0xff2a1a,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.75,
    });
    const heads = [];
    const tails = [];
    const headLenses = [];
    const tailLenses = [];
    const headLensMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff4d8,
      emissive: 0xffd88a,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 0.8,
    });
    const tailLensMat = new THREE.MeshPhysicalMaterial({
      color: 0x9d1015,
      emissive: 0xff160c,
      emissiveIntensity: 0.75,
      roughness: 0.24,
      metalness: 0.12,
    });
    const lensGeo = new THREE.BoxGeometry(0.42, 0.16, 0.08);
    const ledGeo = new THREE.BoxGeometry(0.3, 0.022, 0.025);
    const headLedMat = new THREE.MeshBasicMaterial({ color: 0xfff0c5, toneMapped: false });
    const tailLedMat = new THREE.MeshBasicMaterial({ color: 0xff251c, toneMapped: false });
    const headLeds = [];
    const tailLeds = [];
    for (const sign of [-1, 1]) {
      const head = new THREE.Sprite(headMat.clone());
      head.scale.set(1.15 * lampScale, 0.72 * lampScale, 1);
      head.position.set(sign * lampOffsetX, lampY, halfLength * 0.96);
      group.add(head);
      heads.push(head);

      const headLens = new THREE.Mesh(lensGeo, headLensMat.clone());
      headLens.position.set(sign * lampOffsetX, lampY, halfLength * 0.985);
      group.add(headLens);
      headLenses.push(headLens);
      const headLed = new THREE.Mesh(ledGeo, headLedMat);
      headLed.position.set(sign * lampOffsetX, lampY, halfLength * 1.006);
      group.add(headLed);
      headLeds.push(headLed);

      const tail = new THREE.Sprite(tailMat.clone());
      tail.scale.set(0.82 * lampScale, 0.56 * lampScale, 1);
      tail.position.set(sign * lampOffsetX, lampY, -halfLength * 0.96);
      group.add(tail);
      tails.push(tail);

      const tailLens = new THREE.Mesh(lensGeo, tailLensMat.clone());
      tailLens.position.set(sign * lampOffsetX, lampY, -halfLength * 0.985);
      group.add(tailLens);
      tailLenses.push(tailLens);
      const tailLed = new THREE.Mesh(ledGeo, tailLedMat);
      tailLed.scale.x = 1.12;
      tailLed.position.set(sign * lampOffsetX, lampY, -halfLength * 1.006);
      group.add(tailLed);
      tailLeds.push(tailLed);
    }
    // A slim center brake strip visually links the rear lamp clusters.
    const centerBrake = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.025, 0.018), tailLedMat
    );
    centerBrake.position.set(0, lampY, -halfLength * 1.008);
    group.add(centerBrake);
    return { heads, tails, headLenses, tailLenses, headLeds, tailLeds, centerBrake, headMat, tailMat };
  }

  createFallbackCar(paint = 0xc8102e) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: paint,
      metalness: 0.65,
      roughness: 0.26,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.4,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0a121c,
      metalness: 0.9,
      roughness: 0.08,
      transparent: true,
      opacity: 0.85,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x14171c, metalness: 0.4, roughness: 0.7 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x0c0d10, metalness: 0.1, roughness: 0.95 });

    // Beveled GT body and sloped glasshouse replace the primitive box silhouette.
    const bodyProfile = new THREE.Shape();
    bodyProfile.moveTo(-2.08, 0.38);
    bodyProfile.lineTo(-1.78, 0.58);
    bodyProfile.lineTo(-0.98, 0.72);
    bodyProfile.lineTo(1.12, 0.69);
    bodyProfile.lineTo(1.9, 0.5);
    bodyProfile.lineTo(2.08, 0.38);
    bodyProfile.lineTo(1.82, 0.29);
    bodyProfile.lineTo(-1.84, 0.29);
    bodyProfile.closePath();
    const bodyGeo = new THREE.ExtrudeGeometry(bodyProfile, {
      depth: 1.78, bevelEnabled: true, bevelSegments: 3,
      steps: 1, bevelSize: 0.065, bevelThickness: 0.05,
    });
    bodyGeo.translate(0, 0, -0.89);
    bodyGeo.rotateY(Math.PI / 2);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const cabinProfile = new THREE.Shape();
    cabinProfile.moveTo(-1.03, 0.68);
    cabinProfile.lineTo(-0.55, 1.23);
    cabinProfile.lineTo(0.43, 1.23);
    cabinProfile.lineTo(1.15, 0.68);
    cabinProfile.closePath();
    const cabinGeo = new THREE.ExtrudeGeometry(cabinProfile, {
      depth: 1.48, bevelEnabled: true, bevelSegments: 3,
      steps: 1, bevelSize: 0.04, bevelThickness: 0.035,
    });
    cabinGeo.translate(0, 0, -0.74);
    cabinGeo.rotateY(Math.PI / 2);
    const cabin = new THREE.Mesh(cabinGeo, glassMat);
    cabin.castShadow = true;
    group.add(cabin);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.42), darkMat);
    wing.position.set(0, 1.15, -2.05);
    group.add(wing);

    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.3), darkMat);
    diffuser.position.set(0, 0.34, -2.1);
    group.add(diffuser);

    // Ön hava girişi, yan aynalar ve metal jant detayları.
    const grilleMat = new THREE.MeshStandardMaterial({ color: 0x090d12, metalness: 0.28, roughness: 0.62 });
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.16, 0.055), grilleMat);
    grille.position.set(0, 0.48, 2.205);
    group.add(grille);
    const mirrorMat = new THREE.MeshStandardMaterial({ color: 0x171c23, metalness: 0.55, roughness: 0.32 });
    for (const sign of [-1, 1]) {
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.28), darkMat);
      stalk.position.set(sign * 0.98, 1.03, 0.58);
      stalk.rotation.y = sign * 0.18;
      group.add(stalk);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.2), mirrorMat);
      mirror.position.set(sign * 1.06, 1.1, 0.58);
      group.add(mirror);
    }

    const wheels = [];
    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.28, 24);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.TorusGeometry(0.215, 0.035, 8, 20);
    rimGeo.rotateY(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.045, 12);
    hubGeo.rotateZ(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x9ca7b2, metalness: 0.88, roughness: 0.24 });
    const hubMat = new THREE.MeshStandardMaterial({ color: 0x303943, metalness: 0.82, roughness: 0.3 });
    const rotorGeo = new THREE.CylinderGeometry(0.205, 0.205, 0.045, 24);
    rotorGeo.rotateZ(Math.PI / 2);
    const rotorMat = new THREE.MeshStandardMaterial({ color: 0x737b83, metalness: 0.92, roughness: 0.42 });
    const caliperGeo = new THREE.BoxGeometry(0.09, 0.2, 0.13);
    const caliperMat = new THREE.MeshStandardMaterial({ color: 0xb52b25, metalness: 0.48, roughness: 0.38 });
    const spokeGeo = new THREE.BoxGeometry(0.045, 0.235, 0.055);
    for (const [x, z, front] of [
      [0.86, 1.42, true],
      [-0.86, 1.42, true],
      [0.86, -1.42, false],
      [-0.86, -1.42, false],
    ]) {
      const wheel = new THREE.Group();
      wheel.position.set(x, 0.34, z);
      const tire = new THREE.Mesh(wheelGeo, rubber);
      tire.castShadow = true;
      wheel.add(tire);

      // Instanced circumferential tread blocks add readable rubber detail without
      // creating dozens of individual draw calls for each wheel.
      const treadGeo = new THREE.BoxGeometry(0.22, 0.012, 0.034);
      const treadMat = new THREE.MeshStandardMaterial({ color: 0x25282d, roughness: 0.98 });
      const tread = new THREE.InstancedMesh(treadGeo, treadMat, 28);
      const treadDummy = new THREE.Object3D();
      for (let groove = 0; groove < 28; groove++) {
        const angle = (groove / 28) * Math.PI * 2;
        treadDummy.position.set(0, Math.cos(angle) * 0.337, Math.sin(angle) * 0.337);
        treadDummy.rotation.set(angle, 0, 0);
        treadDummy.updateMatrix();
        tread.setMatrixAt(groove, treadDummy.matrix);
      }
      tread.instanceMatrix.needsUpdate = true;
      wheel.add(tread);

      // Five fasteners on each wheel face make the forged rim read as a real assembly.
      const lugGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.025, 8);
      lugGeo.rotateZ(Math.PI / 2);
      const lugMat = new THREE.MeshStandardMaterial({ color: 0xc1c7ce, metalness: 0.92, roughness: 0.24 });
      const lugs = new THREE.InstancedMesh(lugGeo, lugMat, 10);
      const lugDummy = new THREE.Object3D();
      let lugIndex = 0;
      for (const side of [-1, 1]) {
        for (let lug = 0; lug < 5; lug++) {
          const angle = (lug / 5) * Math.PI * 2;
          lugDummy.position.set(side * 0.174, Math.cos(angle) * 0.075, Math.sin(angle) * 0.075);
          lugDummy.updateMatrix();
          lugs.setMatrixAt(lugIndex++, lugDummy.matrix);
        }
      }
      lugs.instanceMatrix.needsUpdate = true;
      wheel.add(lugs);

      const rotorHoleGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.008, 8);
      rotorHoleGeo.rotateZ(Math.PI / 2);
      const rotorHoleMat = new THREE.MeshStandardMaterial({ color: 0x292e34, roughness: 0.88 });
      const sidewallRingGeo = new THREE.TorusGeometry(0.286, 0.006, 5, 32);
      sidewallRingGeo.rotateY(Math.PI / 2);
      const sidewallMat = new THREE.MeshStandardMaterial({ color: 0x353a40, roughness: 0.86 });
      for (const side of [-1, 1]) {
        const rotor = new THREE.Mesh(rotorGeo, rotorMat);
        rotor.position.x = side * 0.105;
        wheel.add(rotor);

        // Drilled rotor ventilation and a molded sidewall ring add detail at close range.
        const holes = new THREE.InstancedMesh(rotorHoleGeo, rotorHoleMat, 12);
        const holeDummy = new THREE.Object3D();
        for (let hole = 0; hole < 12; hole++) {
          const angle = (hole / 12) * Math.PI * 2;
          holeDummy.position.set(side * 0.13, Math.cos(angle) * 0.15, Math.sin(angle) * 0.15);
          holeDummy.updateMatrix();
          holes.setMatrixAt(hole, holeDummy.matrix);
        }
        holes.instanceMatrix.needsUpdate = true;
        wheel.add(holes);

        const sidewallRing = new THREE.Mesh(sidewallRingGeo, sidewallMat);
        sidewallRing.position.x = side * 0.145;
        wheel.add(sidewallRing);

        const rim = new THREE.Mesh(rimGeo, rimMat);
        rim.position.x = side * 0.145;
        wheel.add(rim);
        const hub = new THREE.Mesh(hubGeo, hubMat);
        hub.position.x = side * 0.16;
        wheel.add(hub);

        // Ten radial spokes per wheel face, instanced to keep the added detail inexpensive.
        const spokes = new THREE.InstancedMesh(spokeGeo, rimMat, 10);
        const spokeDummy = new THREE.Object3D();
        for (let spoke = 0; spoke < 10; spoke++) {
          const angle = (spoke / 10) * Math.PI * 2;
          spokeDummy.position.set(side * 0.176, Math.cos(angle) * 0.105, Math.sin(angle) * 0.105);
          spokeDummy.rotation.set(-angle, 0, 0);
          spokeDummy.updateMatrix();
          spokes.setMatrixAt(spoke, spokeDummy.matrix);
        }
        spokes.instanceMatrix.needsUpdate = true;
        wheel.add(spokes);

        const caliper = new THREE.Mesh(caliperGeo, caliperMat);
        caliper.position.set(side * 0.13, 0.02, 0.17);
        wheel.add(caliper);
      }
      group.add(wheel);
      wheels.push({
        mesh: wheel,
        base: wheel.quaternion.clone(),
        axle: new THREE.Vector3(1, 0, 0),
        up: new THREE.Vector3(0, 1, 0),
        side: Math.sign(x),
        front,
      });
    }

    const lights = this.addCarLights(group);
    const aeroDetails = this.addCarAeroDetails(group);
    group.userData.aeroDetails = aeroDetails;
    group.userData.wheels = wheels;
    group.userData.lights = lights;
    group.userData.inner = group;
    return group;
  }

  async loadProp(url) {
    try {
      const gltf = await this.load(url);
      const clone = gltf.scene.clone(true);
      clone.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = false;
          if (Array.isArray(o.material)) o.material = o.material.map((m) => m.clone());
          else if (o.material) o.material = o.material.clone();
        }
      });
      return clone;
    } catch {
      return null;
    }
  }

  _disposeGltf(gltf) {
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    gltf?.scene?.traverse?.((object) => {
      if (object.geometry && !geometries.has(object.geometry)) {
        geometries.add(object.geometry);
        object.geometry.dispose();
      }
      const list = object.material
        ? (Array.isArray(object.material) ? object.material : [object.material])
        : [];
      list.forEach((material) => {
        if (!material || materials.has(material)) return;
        materials.add(material);
        Object.keys(material).forEach((key) => {
          const value = material[key];
          if (value?.isTexture && !textures.has(value)) {
            textures.add(value);
            value.dispose();
          }
        });
        material.dispose();
      });
    });
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    // Loads already in flight are cleaned as soon as their GLTF arrives.
    for (const pending of this.cache.values()) {
      Promise.resolve(pending)
        .then((gltf) => this._disposeGltf(gltf))
        .catch(() => {});
    }
    this.cache.clear();
  }
}