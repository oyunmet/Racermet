import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, flatten, textureResize } from '@gltf-transform/functions';
import { getBounds } from '@gltf-transform/core';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MODELS_DIR = path.join(ROOT, 'public', 'models');
const RAW_DIR = path.join(ROOT, 'public', 'models-raw');
const TEXTURE_DIRS = [
  path.join(MODELS_DIR, 'textures'),
  RAW_DIR,
  path.join(ROOT, 'public', 'textures'),
];

const CAR_KEYS = ['car', 'sedan', 'taxi', 'police', 'race', 'sport', 'suv', 'truck', 'van'];
const BUILDING_KEYS = ['building', 'house', 'skyscraper', 'apartment', 'shop', 'tower', 'garage'];
const PART_KEYS = ['wheel', 'character', 'box', 'tire'];

function classify(fileName) {
  const lower = fileName.toLowerCase();
  if (CAR_KEYS.some((k) => lower.includes(k))) return 'cars';
  if (BUILDING_KEYS.some((k) => lower.includes(k))) return 'buildings';
  if (PART_KEYS.some((k) => lower.includes(k))) return 'parts';
  return 'props';
}

function ensureRawDir() {
  if (fs.existsSync(RAW_DIR)) return;
  fs.mkdirSync(RAW_DIR, { recursive: true });
  if (fs.existsSync(MODELS_DIR)) {
    for (const entry of fs.readdirSync(MODELS_DIR)) {
      if (entry.toLowerCase().endsWith('.glb')) {
        fs.renameSync(path.join(MODELS_DIR, entry), path.join(RAW_DIR, entry));
      }
    }
  }
  console.log('İlk çalıştırma: public/models içindeki .glb dosyaları public/models-raw klasörüne taşındı.');
}

function findTexture(uri) {
  const clean = uri.split('?')[0].split('#')[0];
  for (const dir of TEXTURE_DIRS) {
    const candidate = path.join(dir, clean);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function missingTextures(document) {
  const missing = [];
  for (const texture of document.getRoot().listTextures()) {
    const uri = texture.getURI();
    if (uri && !uri.startsWith('data:') && !findTexture(uri)) {
      missing.push(uri);
    }
  }
  return missing;
}

async function main() {
  ensureRawDir();

  if (!fs.existsSync(RAW_DIR)) {
    console.log('public/models-raw klasörü bulunamadı, işlem yapılacak dosya yok.');
    return;
  }

  const files = fs.readdirSync(RAW_DIR).filter((f) => f.toLowerCase().endsWith('.glb'));
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

  const manifest = { cars: [], buildings: [], props: [] };
  const counts = { cars: 0, buildings: 0, parts: 0, props: 0 };
  const skippedTextures = [];
  let processed = 0;

  for (const file of files) {
    const srcPath = path.join(RAW_DIR, file);
    try {
      const document = await io.read(srcPath);

      const missing = missingTextures(document);
      if (missing.length > 0) {
        console.warn(`⚠ ${file}: harici doku bulunamadı (${missing.join(', ')}), dosya atlanıyor.`);
        skippedTextures.push({ file, textures: missing });
        continue;
      }

      await document.transform(
        dedup(),
        prune(),
        weld(),
        flatten(),
        textureResize({ size: [512, 512] }),
      );

      const category = classify(file);
      const outDir = path.join(MODELS_DIR, category);
      fs.mkdirSync(outDir, { recursive: true });
      const outPath = path.join(outDir, file);
      await io.write(outPath, document);

      counts[category]++;
      processed++;

      if (category !== 'parts') {
        const scene = document.getRoot().getDefaultScene() ?? document.getRoot().listScenes()[0];
        const bounds = getBounds(scene);
        const size = [
          Number((bounds.max[0] - bounds.min[0]).toFixed(3)),
          Number((bounds.max[1] - bounds.min[1]).toFixed(3)),
          Number((bounds.max[2] - bounds.min[2]).toFixed(3)),
        ];
        const kb = Number((fs.statSync(outPath).size / 1024).toFixed(1));
        manifest[category].push({ file: `${category}/${file}`, size, kb });
      }
    } catch (err) {
      console.warn(`⚠ ${file}: işlenirken hata oluştu (${err.message}), dosya atlanıyor.`);
    }
  }

  fs.mkdirSync(MODELS_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(MODELS_DIR, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
  );

  console.log('\n=== Özet ===');
  console.log(`İşlenen dosya sayısı: ${processed}`);
  console.log(
    `Kategori sayıları: cars=${counts.cars}, buildings=${counts.buildings}, parts=${counts.parts}, props=${counts.props}`,
  );
  console.log(`Doku bulunamayan dosya sayısı: ${skippedTextures.length}`);
  for (const item of skippedTextures) {
    console.log(`  - ${item.file}: ${item.textures.join(', ')}`);
  }
}

main().catch((err) => {
  console.error('Beklenmeyen hata:', err);
  process.exitCode = 1;
});
