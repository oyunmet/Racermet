const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
require("./helpers/register-typescript.cjs");

const THREE = require("three");
const assetPath = path.join(__dirname, "../public/models/tulpar-coupe.glb");
const modelDirectory = path.join(__dirname, "../public/models/cars");
const cc0ModelDirectory = path.join(__dirname, "../public/models/cc0");
const { AI_RACERS } = require("../src/data/aiRacers.ts");
const { VEHICLE_MODEL_FILES, getVehicleModelPath } = require("../src/data/vehicleModels.ts");
const { createPhysicalPaintMaterial } = require("../src/game/vehicleMaterials.ts");

function readGlb(filePath) {
  const bytes = fs.readFileSync(filePath);
  assert.equal(bytes.toString("ascii", 0, 4), "glTF");
  assert.equal(bytes.readUInt32LE(4), 2);
  assert.equal(bytes.readUInt32LE(8), bytes.length);

  const jsonLength = bytes.readUInt32LE(12);
  assert.equal(bytes.readUInt32LE(16), 0x4e4f534a);
  const gltf = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength));
  const binaryHeader = 20 + jsonLength;
  const binaryLength = bytes.readUInt32LE(binaryHeader);
  assert.equal(bytes.readUInt32LE(binaryHeader + 4), 0x004e4942);
  assert.ok(binaryLength >= gltf.buffers[0].byteLength);
  const triangles = gltf.meshes.reduce(
    (total, mesh) =>
      total +
      mesh.primitives.reduce(
        (meshTotal, primitive) =>
          meshTotal + gltf.accessors[primitive.indices].count / 3,
        0,
      ),
    0,
  );
  return { bytes, gltf, triangles };
}

test("standard vehicle paint converts to a physical material without losing base properties", () => {
  const source = new THREE.MeshStandardMaterial({
    color: "#B63A48",
    roughness: 0.27,
    metalness: 0.76,
    opacity: 0.82,
    transparent: true,
  });
  source.name = "Body Paint";

  const material = createPhysicalPaintMaterial(source);

  assert.ok(material instanceof THREE.MeshPhysicalMaterial);
  assert.equal(material.name, source.name);
  assert.equal(material.color.getHex(), source.color.getHex());
  assert.equal(material.roughness, source.roughness);
  assert.equal(material.metalness, source.metalness);
  assert.equal(material.opacity, source.opacity);
  assert.equal(material.transparent, source.transparent);
});

test("the original TULPAR GLB remains a complete, optimized glTF 2.0 model", () => {
  const { gltf } = readGlb(assetPath);

  assert.ok(gltf.meshes.length > 10 && gltf.meshes.length < 40);
  assert.ok(gltf.materials.every((material) => material.pbrMetallicRoughness));
  assert.ok(gltf.nodes.some((node) => node.name === "Wheel_front_left"));
  assert.ok(gltf.nodes.some((node) => node.name === "Wheel_front_right"));
  assert.ok(gltf.nodes.some((node) => node.name === "Wheel_rear_left"));
  assert.ok(gltf.nodes.some((node) => node.name === "Wheel_rear_right"));
});

test("every garage and AI GLB stays below the size and triangle budgets", () => {
  const ids = Object.keys(VEHICLE_MODEL_FILES);
  assert.deepEqual(
    fs.readdirSync(modelDirectory).filter((name) => name.endsWith(".glb")).sort(),
    ids.map((id) => VEHICLE_MODEL_FILES[id]).sort(),
  );

  for (const id of ids) {
    const modelPath = path.join(__dirname, "..", "public", getVehicleModelPath(id).slice(1));
    const { bytes, gltf, triangles } = readGlb(modelPath);
    assert.ok(bytes.length <= 1_500_000, `${id} exceeds the 1.5 MB limit`);
    assert.ok(triangles <= 60_000, `${id} exceeds the 60k triangle limit`);
    if (id === "open-wheel-formula") {
      const formulaRoot = gltf.nodes.find((node) => node.name === "Open-wheel single-seat race car with halo (generic formula style)");
      assert.ok(gltf.asset.copyright.includes("CC0"), "the external model must carry its CC0 license");
      assert.ok(formulaRoot, "the external model root must be present");
      assert.equal(formulaRoot.extras?.license, "CC0-1.0");
      assert.ok(Array.isArray(formulaRoot.rotation));
      assert.ok(Math.abs(formulaRoot.rotation[1] - Math.SQRT1_2) < 1e-6);
      assert.ok(gltf.images.every((image) => image.bufferView !== undefined), "all model textures must be embedded");
      assert.ok(gltf.materials.some((material) => material.name === "Body paint, red"));
      continue;
    }
    assert.ok(
      gltf.extensionsRequired?.includes("EXT_meshopt_compression"),
      `${id} must use Meshopt geometry compression`,
    );
    assert.ok(gltf.nodes.some((node) => node.name === "Wheel_front_left"), `${id} is missing its front wheel pivot`);
    assert.ok(gltf.nodes.some((node) => node.name === "Wheel_rear_right"), `${id} is missing its rear wheel pivot`);
    assert.ok(gltf.materials.some((material) => material.name === "Brake lamps"), `${id} is missing separate brake lamps`);
    assert.ok(gltf.materials.some((material) => material.name.includes("Paint")), `${id} is missing its paint material`);
  }
});

test("downloaded CC0 roadside GLBs stay valid and lightweight", () => {
  for (const filename of ["taxi.glb", "poste-luz.glb", "banco-praca.glb"]) {
    const { bytes, gltf, triangles } = readGlb(path.join(cc0ModelDirectory, filename));
    assert.ok(bytes.length <= 100_000, `${filename} exceeds the 100 KB budget`);
    assert.ok(triangles <= 1_500, `${filename} exceeds the source pack's triangle budget`);
    assert.equal(gltf.asset.version, "2.0");
    assert.ok(gltf.nodes.length > 0);
  }
});

test("the seven AI racers have distinct model files from the shared catalog", () => {
  const racerModelIds = AI_RACERS.map((racer) => racer.modelId);
  assert.equal(new Set(racerModelIds).size, 7);
  assert.ok(racerModelIds.every((id) => VEHICLE_MODEL_FILES[id]));
});
