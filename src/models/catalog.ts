export interface VehicleModel {
  id: string;
  label: string;
  path: string;
}

export type SceneryCategory = 'barrier' | 'cone' | 'pole' | 'tree' | 'building' | 'rock' | 'sign';

export interface SceneryModel {
  id: string;
  label: string;
  path: string;
  category: SceneryCategory;
}

export interface SceneryCatalog {
  barrier: SceneryModel[];
  cone: SceneryModel[];
  pole: SceneryModel[];
  tree: SceneryModel[];
  building: SceneryModel[];
  rock: SceneryModel[];
  sign: SceneryModel[];
}

const CAR_KEYWORDS = ['araba', 'car', 'vehicle', 'sedan', 'sport', 'race', 'taxi', 'truck'];

const CATEGORY_KEYWORDS: Record<SceneryCategory, string[]> = {
  barrier: ['barrier', 'bariyer', 'guardrail', 'fence'],
  cone: ['cone', 'koni', 'traffic'],
  pole: ['pole', 'direk', 'light', 'lamp', 'streetlight', 'ışık'],
  tree: ['tree', 'ağaç', 'oak', 'pine', 'leaf'],
  building: ['building', 'bina', 'house', 'garage'],
  rock: ['rock', 'kaya', 'stone', 'boulder'],
  sign: ['sign', 'tabela', 'billboard'],
};

function parseModel(file: string) {
  const base = file.split('/').pop()!.replace(/\.[^/.]+$/, '');
  return {
    id: base,
    label: base.replace(/[-_]/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()),
  };
}

export async function loadVehicleCatalog(): Promise<VehicleModel[]> {
  const res = await fetch('/models/manifest.json');
  if (!res.ok) {
    throw new Error('model manifesti yüklenemedi');
  }

  const json = await res.json();
  const cars: string[] = Array.isArray(json?.cars) ? json.cars : [];

  return cars
    .filter((file: string) =>
      CAR_KEYWORDS.some((kw) => file.toLowerCase().includes(kw))
    )
    .map((file: string) => {
      const { id, label } = parseModel(file);
      return {
        id,
        label,
        path: `/models/cars/${file}`,
      };
    });
}

export async function loadSceneryCatalog(): Promise<SceneryCatalog> {
  const res = await fetch('/models/manifest.json');
  if (!res.ok) {
    throw new Error('model manifesti yüklenemedi');
  }

  const json = await res.json();

  const catalog: SceneryCatalog = {
    barrier: [],
    cone: [],
    pole: [],
    tree: [],
    building: [],
    rock: [],
    sign: [],
  };

  const sceneryGroups: Array<{ folder: string; files: string[] }> = [];
  if (Array.isArray(json?.buildings)) {
    sceneryGroups.push({ folder: 'buildings', files: json.buildings });
  }
  if (Array.isArray(json?.props)) {
    sceneryGroups.push({ folder: 'props', files: json.props });
  }

  for (const { folder, files } of sceneryGroups) {
    for (const file of files) {
      const lower = file.toLowerCase();
      let category: SceneryCategory | null = null;
      for (const [cat, kws] of Object.entries(CATEGORY_KEYWORDS)) {
        if (kws.some((kw) => lower.includes(kw))) {
          category = cat as SceneryCategory;
          break;
        }
      }
      if (!category) continue;

      const { id, label } = parseModel(file);
      catalog[category].push({
        id,
        label,
        path: `/models/${folder}/${file}`,
        category,
      });
    }
  }

  return catalog;
}
