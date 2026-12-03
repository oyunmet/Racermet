export const VEHICLE_MODEL_FILES = {
  "tulpar-prototip": "tulpar-prototip.glb",
  supercar: "supercar.glb",
  gt: "gt.glb",
  rally: "rally.glb",
  classic: "classic.glb",
  "racer-poyraz": "racer-poyraz.glb",
  "racer-mercan": "racer-mercan.glb",
  "racer-kervan": "racer-kervan.glb",
  "racer-zirve": "racer-zirve.glb",
  "racer-peri": "racer-peri.glb",
  "racer-kuzgun": "racer-kuzgun.glb",
  "racer-simsek": "racer-simsek.glb",
  "open-wheel-formula": "open-wheel-formula.glb",
} as const;

export type VehicleModelId = keyof typeof VEHICLE_MODEL_FILES;

export function getVehicleModelPath(modelId: VehicleModelId): string {
  return `/models/cars/${VEHICLE_MODEL_FILES[modelId]}`;
}

export function getVehicleModelId(
  vehicle: { modelId?: VehicleModelId; bodyStyle?: string },
): VehicleModelId {
  if (vehicle.modelId) return vehicle.modelId;
  switch (vehicle.bodyStyle) {
    case "rally":
      return "rally";
    case "muscle":
      return "classic";
    case "hyper":
      return "supercar";
    default:
      return "gt";
  }
}
