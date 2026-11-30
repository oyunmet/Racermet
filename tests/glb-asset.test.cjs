const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const assetPath = path.join(__dirname, "../public/models/tulpar-coupe.glb");

test("the original TULPAR GLB is a complete, optimized glTF 2.0 model", () => {
  const bytes = fs.readFileSync(assetPath);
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

  assert.ok(gltf.meshes.length > 10 && gltf.meshes.length < 40);
  assert.ok(gltf.materials.every((material) => material.pbrMetallicRoughness));
  assert.ok(gltf.nodes.some((node) => node.name === "Wheel_front_left"));
  assert.ok(gltf.nodes.some((node) => node.name === "Wheel_front_right"));
  assert.ok(gltf.nodes.some((node) => node.name === "Wheel_rear_left"));
  assert.ok(gltf.nodes.some((node) => node.name === "Wheel_rear_right"));
  for (const mesh of gltf.meshes) {
    const indexAccessor = gltf.accessors[mesh.primitives[0].indices];
    assert.ok(indexAccessor.count > 0 && indexAccessor.count % 3 === 0);
  }
});
