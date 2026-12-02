import { readdirSync, readFileSync, renameSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const modelDirectory = path.resolve("public/models/cars");
const modelFiles = readdirSync(modelDirectory)
  .filter((fileName) => fileName.endsWith(".glb"))
  .sort();

function hasMeshoptCompression(filePath) {
  const bytes = readFileSync(filePath);
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString("utf8", 20, 20 + jsonLength));
  return gltf.extensionsRequired?.includes("EXT_meshopt_compression") ?? false;
}

for (const fileName of modelFiles) {
  const inputPath = path.join(modelDirectory, fileName);
  if (hasMeshoptCompression(inputPath)) {
    console.log(`${fileName}: already Meshopt-compressed`);
    continue;
  }

  const outputPath = `${inputPath}.meshopt.tmp.glb`;
  const originalBytes = statSync(inputPath).size;
  const result = spawnSync(
    "npx",
    ["--yes", "@gltf-transform/cli@4.5.1", "meshopt", inputPath, outputPath, "--level", "medium"],
    { stdio: "inherit" },
  );

  if (result.error || result.status !== 0) {
    rmSync(outputPath, { force: true });
    throw result.error ?? new Error(`Meshopt compression failed for ${fileName}`);
  }

  const compressedBytes = statSync(outputPath).size;
  if (compressedBytes > originalBytes || compressedBytes > 1_500_000) {
    rmSync(outputPath);
    throw new Error(`${fileName} did not meet the optimized model size budget`);
  }

  renameSync(outputPath, inputPath);
  console.log(
    `${fileName}: ${(originalBytes / 1024).toFixed(1)} KB → ${(compressedBytes / 1024).toFixed(1)} KB`,
  );
}
