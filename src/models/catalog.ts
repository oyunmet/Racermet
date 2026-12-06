export interface VehicleModel {
  id: string;
  label: string;
  path: string;
  size: [number, number, number];
  kb: number;
}

export type ModelEntry = VehicleModel;

export type SceneryModel = VehicleModel;

export type SceneryCategory =
  | 'buildings'
  | 'props'
  | 'characters'
  | 'barrier'
  | 'cone'
  | 'pole'
  | 'tree'
  | 'building'
  | 'rock';

export type SceneryCatalog = Record<SceneryCategory, SceneryModel[]>;

interface ManifestEntry {
  file: string;
  size?: unknown;
  kb?: unknown;
}

interface Manifest {
  cars?: ManifestEntry[];
  buildings?: ManifestEntry[];
  props?: ManifestEntry[];
  characters?: ManifestEntry[];
  barrier?: ManifestEntry[];
  cone?: ManifestEntry[];
  pole?: ManifestEntry[];
  tree?: ManifestEntry[];
  building?: ManifestEntry[];
  rock?: ManifestEntry[];
}

let manifestPromise: Promise<Manifest> | null = null;

async function loadManifest(): Promise<Manifest> {
  if (!manifestPromise) {
    manifestPromise = fetch('/models/manifest.json')
      .then((res) => (res.ok ? res.json() : {}))
      .catch(() => ({}));
  }
  return manifestPromise;
}

function toLabel(file: string): string {
  return file
    .replace(/\.glb$/i, '')
    .replace(/[-_]/g, ' ')
    .trim();
}

function toSize(size: unknown): [number, number, number] {
  if (
    Array.isArray(size) &&
    size.length === 3 &&
    size.every((n) => typeof n === 'number' && Number.isFinite(n))
  ) {
    return [size[0], size[1], size[2]];
  }
  return [1, 1, 1];
}

function toEntry(category: string, raw: ManifestEntry): VehicleModel {
  const file = raw.file;
  const kb = typeof raw.kb === 'number' && Number.isFinite(raw.kb) ? raw.kb : 0;
  return {
    id: file.replace(/\.glb$/i, ''),
    label: toLabel(file),
    path: `/models/${category}/${file}`,
    size: toSize(raw.size),
    kb,
  };
}

function list(manifest: Manifest, key: keyof Manifest): ManifestEntry[] {
  const value = manifest[key];
  if (!Array.isArray(value)) return [];
  return value.filter((e) => e && typeof e.file === 'string');
}

export async function loadVehicleCatalog(): Promise<VehicleModel[]> {
  const manifest = await loadManifest();
  return list(manifest, 'cars').map((e) => toEntry('cars', e));
}

const SCENERY_CATEGORIES: SceneryCategory[] = [
  'buildings',
  'props',
  'characters',
  'barrier',
  'cone',
  'pole',
  'tree',
  'building',
  'rock',
];

export async function loadSceneryCatalog(): Promise<SceneryCatalog> {
  const manifest = await loadManifest();
  const catalog = {} as SceneryCatalog;
  for (const category of SCENERY_CATEGORIES) {
    catalog[category] = list(manifest, category).map((e) => toEntry(category, e));
  }
  return catalog;
}
