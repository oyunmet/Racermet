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

export async function loadVehicleCatalog(): Promise<VehicleModel[]> {
  const res = await fetch('/models/manifest.json');
  if (!res.ok) {
    throw new Error('model manifesti yüklenemedi');
  }

  const json = await res.json();

  let items: string[] = [];
  if (Array.isArray(json)) {
    items = json;
  } else if (json && Array.isArray(json.models)) {
    items = json.models;
  } else if (json && Array.isArray(json.files)) {
    items = json.files;
  }

  return items
    .filter((file: string) =>
      CAR_KEYWORDS.some((kw) => file.toLowerCase().includes(kw))
    )
    .map((file: string) => {
      const base = file.split('/').pop()!.replace(/\.[^/.]+$/, '');
      const id = base;
      const label = base
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
      return {
        id,
        label,
        path: file.startsWith('/') ? file : `/models/${file}`,
      };
    });
}

export async function loadSceneryCatalog(): Promise<SceneryCatalog> {
  const res = await fetch('/models/manifest.json');
  if (!res.ok) {
    throw new Error('model manifesti yüklenemedi');
  }

  const json = await res.json();

  let items: string[] = [];
  if (Array.isArray(json)) {
    items = json;
  } else if (json && Array.isArray(json.models)) {
    items = json.models;
  } else if (json && Array.isArray(json.files)) {
    items = json.files;
  }

  const catalog: SceneryCatalog = {
    barrier: [],
    cone: [],
    pole: [],
    tree: [],
    building: [],
    rock: [],
    sign: [],
  };

  for (const file of items) {
    const lower = file.toLowerCase();
    let category: SceneryCategory | null = null;
    for (const [cat, kws] of Object.entries(CATEGORY_KEYWORDS)) {
      if (kws.some((kw) => lower.includes(kw))) {
        category = cat as SceneryCategory;
        break;
      }
    }
    if (!category) continue;

    const base = file.split('/').pop()!.replace(/\.[^/.]+$/, '');
    catalog[category].push({
      id: base,
      label: base.replace(/[-_]/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()),
      path: file.startsWith('/') ? file : `/models/${file}`,
      category,
    });
  }

  return catalog;
}
