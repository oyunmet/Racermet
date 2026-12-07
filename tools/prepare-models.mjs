import { getBounds, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, prune, textureResize } from '@gltf-transform/functions';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MODELS_DIR = path.join(ROOT, 'public', 'models');
const RAW_DIR = path.join(ROOT, 'public', 'models-raw');
const PUBLIC_TEXTURES = path.join(ROOT, 'public', 'textures');
const TEXTURE_ROOTS = [
  path.join(RAW_DIR, 'Textures'),
  RAW_DIR,
  PUBLIC_TEXTURES,
  path.join(MODELS_DIR, 'textures'),
  MODELS_DIR,
];
const CATEGORIES = ['cars', 'buildings', 'props', 'parts'];

function classify(fileName) {
  const name = fileName.toLowerCase();
  if (['wheel', 'character', 'box', 'tire', 'door', 'window'].some((word) => name.includes(word))) {
    return 'parts';
  }
  if (['car', 'sedan', 'taxi', 'police', 'race', 'sport', 'suv', 'truck', 'van', 'hatchback', 'wagon', 'kart', 'ambulance', 'firetruck', 'delivery', 'tractor', 'garbage'].some((word) => name.includes(word))) {
    return 'cars';
  }
  if (['building', 'house', 'skyscraper', 'apartment', 'shop', 'store', 'tower', 'garage', 'suburban'].some((word) => name.includes(word))) {
    return 'buildings';
  }
  return 'props';
}

function walkFiles(directory, extension) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walkFiles(fullPath, extension);
    return entry.name.toLowerCase().endsWith(extension) ? [fullPath] : [];
  });
}

/** Ham GLB'leri models-raw altına toplar; kök ve alt klasörlerden taşır. */
function ensureRawDir() {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.mkdirSync(path.join(RAW_DIR, 'Textures'), { recursive: true });

  // public/textures ve models/textures içindeki colormap'i raw Textures'a kopyala
  for (const source of [
    path.join(PUBLIC_TEXTURES, 'colormap.png'),
    path.join(MODELS_DIR, 'textures', 'colormap.png'),
    path.join(MODELS_DIR, 'Textures', 'colormap.png'),
  ]) {
    const target = path.join(RAW_DIR, 'Textures', 'colormap.png');
    if (fs.existsSync(source) && !fs.existsSync(target)) {
      fs.copyFileSync(source, target);
    }
  }

  for (const file of walkFiles(MODELS_DIR, '.glb')) {
    // models-raw içine düşmesin
    if (file.startsWith(RAW_DIR + path.sep)) continue;
    const backup = path.join(RAW_DIR, path.basename(file));
    if (fs.existsSync(backup)) continue;
    fs.renameSync(file, backup);
  }
}

function clearOutputDirs() {
  for (const category of CATEGORIES) {
    const dir = path.join(MODELS_DIR, category);
    fs.mkdirSync(dir, { recursive: true });
    for (const entry of fs.readdirSync(dir)) {
      if (entry.toLowerCase().endsWith('.glb')) fs.unlinkSync(path.join(dir, entry));
    }
  }
  // Eski tekil klasör artıkları
  for (const legacy of ['building', 'characters']) {
    const dir = path.join(MODELS_DIR, legacy);
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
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
  const cleanUri = decodeURIComponent(uri.split(/[?#]/, 1)[0]).replaceAll('\\', '/');
  const candidates = [
    path.resolve(path.dirname(sourcePath), cleanUri),
    path.resolve(RAW_DIR, cleanUri),
    path.resolve(path.dirname(sourcePath), 'Textures', path.basename(cleanUri)),
    ...TEXTURE_ROOTS.map((root) => path.resolve(root, path.basename(cleanUri))),
    ...TEXTURE_ROOTS.map((root) => path.resolve(root, cleanUri)),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return textureIndex.get(path.basename(cleanUri).toLowerCase()) ?? null;
}

function mimeType(file) {
  return path.extname(file).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
}

async function embedTextures(document, sourcePath, textureIndex) {
  const missing = [];
  for (const texture of document.getRoot().listTextures()) {
    const uri = texture.getURI();
    const existing = texture.getImage();
    if (existing && existing.byteLength > 0 && (!uri || uri.startsWith('data:'))) {
      texture.setURI('');
      continue;
    }
    if (!uri || uri.startsWith('data:')) continue;
    const file = findTexture(uri, sourcePath, textureIndex);
    if (!file) {
      missing.push(uri);
      continue;
    }
    texture.setImage(fs.readFileSync(file));
    texture.setMimeType(mimeType(file));
    texture.setURI('');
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
  clearOutputDirs();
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

      await document.transform(
        dedup(),
        prune(),
        flatten(),
        textureResize({ size: [512, 512] }),
      );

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

  for (const category of CATEGORIES) {
    manifest[category].sort((a, b) => a.file.localeCompare(b.file));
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
