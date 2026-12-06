export interface VehicleModel {
  id: string;
  label: string;
  path: string;
}

const CAR_KEYWORDS = ['araba', 'car', 'vehicle', 'sedan', 'sport', 'race', 'taxi', 'truck'];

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
