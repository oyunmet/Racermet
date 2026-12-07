import { getBounds, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, prune, textureResize } from '@gltf-transform/functions';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MODELS_DIR = path.join(ROOT, 'public', 'models');
const RAW_DIR = path.join(ROOT, 'public', 'models-raw');
const TEXTURE_ROOTS = [RAW_DIR, path.join(ROOT, 'public', 'textures'), MODELS_DIR];
const CATEGORIES = ['cars', 'buildings', 'props', 'parts'];

function classify(fileName) {
  const name = fileName.toLowerCase();
  if (['wheel', 'character', 'box', 'tire', 'door', 'window'].some((word) => name.includes(word))) return 'parts';
  if (['car', 'sedan', 'taxi', 'police', 'race', 'sport', 'suv', 'truck', 'van', 'hatchback', 'wagon', 'kart', 'ambulance', 'firetruck', 'delivery'].some((word) => name.includes(word))) return 'cars';
  if (['building', 'house', 'skyscraper', 'apartment', 'shop', 'store', 'tower', 'garage', 'suburban'].some((word) => name.includes(word))) return 'buildings';
  return 'props';
}

function walkFiles(directory, extension) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walkFiles(fullPath, extension) : entry.name.toLowerCase().endsWith(extension) ? [fullPath] : [];
  });
}

function ensureRawDir() {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  for (const file of fs.readdirSync(MODELS_DIR, { withFileTypes: true })) {
    if (!file.isFile() || !file.name.toLowerCase().endsWith('.glb')) continue;
    const source = path.join(MODELS_DIR, file.name);
    const backup = path.join(RAW_DIR, file.name);
    if (!fs.existsSync(backup)) fs.renameSync(source, backup);
  }
}

function makeTextureIndex() {
  const index = new Map();
  for (const root of TEXTURE_ROOTS) {
    for (const file of walkFiles(root, '.png').concat(walkFiles(root, '.jpg'), walkFiles(root, '.jpeg'))) {
      const key = path.basename(file).toLowerCase();
      if (!index.has(key)) index.set(key, file);
    }
  }
  return index;
}

function findTexture(uri, sourcePath, textureIndex) {
  const cleanUri = decodeURIComponent(uri.split(/[?#]/, 1)[0].replaceAll('\\', '/'));
  const candidates = [
    path.resolve(path.dirname(sourcePath), cleanUri),
    ...TEXTURE_ROOTS.map((root) => path.resolve(root, cleanUri)),
  ];
  for (const candidate of candidates) if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  return textureIndex.get(path.basename(cleanUri).toLowerCase()) ?? null;
}

function mimeType(file) {
  return path.extname(file).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
}

async function embedTextures(document, sourcePath, textureIndex) {
  const missing = [];
  for (const texture of document.getRoot().listTextures()) {
    const uri = texture.getURI();
    if (!uri || uri.startsWith('data:')) continue;
    const file = findTexture(uri, sourcePath, textureIndex);
    if (!file) {
      missing.push(uri);
      continue;
    }
    texture.setImage(fs.readFileSync(file));
    texture.setMimeType(mimeType(file));
  }
  return missing;
}

function getModelSize(document) {
  const scene = document.getRoot().getDefaultScene() ?? document.getRoot().listScenes()[0];
  if (!scene) return [0, 0, 0];
  const bounds = getBounds(scene);
  return [0, 1, 2].map((axis) => Number((bounds.max[axis] - bounds.min[axis]).toFixed(3)));
}

async function main() {
  ensureRawDir();
  const files = walkFiles(RAW_DIR, '.glb');
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const textureIndex = makeTextureIndex();
  const manifest = Object.fromEntries(CATEGORIES.map((category) => [category, []]));
  const counts = Object.fromEntries(CATEGORIES.map((category) => [category, 0]));
  const missingTextures = [];
  let totalBytes = 0;

  for (const sourcePath of files) {
    const file = path.basename(sourcePath);
    try {
      const document = await io.read(sourcePath);
      const missing = await embedTextures(document, sourcePath, textureIndex);
      if (missing.length) {
        missingTextures.push({ file, textures: missing });
        console.warn(`Doku eksik: ${file} (${missing.join(', ')})`);
        continue;
      }
      await document.transform(dedup(), prune(), flatten(), textureResize({ size: [512, 512] }));

      const category = classify(file);
      const outputDirectory = path.join(MODELS_DIR, category);
      fs.mkdirSync(outputDirectory, { recursive: true });
      const outputPath = path.join(outputDirectory, file);
      await io.write(outputPath, document);
      const bytes = fs.statSync(outputPath).size;
      totalBytes += bytes;
      counts[category]++;
      manifest[category].push({
        file,
        size: getModelSize(document),
        kb: Number((bytes / 1024).toFixed(1)),
      });
    } catch (error) {
      console.warn(`Model işlenemedi: ${file} (${error.message})`);
    }
  }

  fs.mkdirSync(MODELS_DIR, { recursive: true });
  fs.writeFileSync(path.join(MODELS_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('\n=== Varlık hattı özeti ===');
  console.log(`İşlenen dosya: ${Object.values(counts).reduce((sum, count) => sum + count, 0)} / ${files.length}`);
  console.log(`Kategoriler: ${CATEGORIES.map((category) => `${category}=${counts[category]}`).join(', ')}`);
  console.log(`Dokusu bulunamayan: ${missingTextures.length}`);
  for (const item of missingTextures) console.log(`  - ${item.file}: ${item.textures.join(', ')}`);
  console.log(`Toplam çıktı: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
}

main().catch((error) => {
  console.error('Varlık hattı hatası:', error);
  process.exitCode = 1;
});
