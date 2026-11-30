import type { VehicleProfile } from "./vehicles";
import type { VehicleTuning } from "../game/vehicleMotion";

export const VEHICLE_UPGRADES = [
  {
    id: "engine",
    name: "Motor",
    description: "Daha hızlı hızlanma",
    baseCostGold: 180,
  },
  {
    id: "turbo",
    name: "Turbo",
    description: "Daha yüksek son hız",
    baseCostGold: 230,
  },
  {
    id: "gearbox",
    name: "Şanzıman",
    description: "Güç aktarımı ve hız",
    baseCostGold: 160,
  },
  {
    id: "brakes",
    name: "Frenler",
    description: "Daha kısa fren mesafesi",
    baseCostGold: 145,
  },
  {
    id: "tires",
    name: "Lastikler",
    description: "Virajlarda daha çok tutuş",
    baseCostGold: 175,
  },
  {
    id: "suspension",
    name: "Süspansiyon",
    description: "Daha dengeli yol tutuşu",
    baseCostGold: 155,
  },
  {
    id: "aero",
    name: "Aerodinamik",
    description: "Hız ve yüksek hız dengesi",
    baseCostGold: 220,
  },
  {
    id: "nitro",
    name: "Nitro",
    description: "Daha güçlü nitro etkisi",
    baseCostGold: 195,
  },
  {
    id: "weight",
    name: "Hafifletme",
    description: "Daha düşük araç ağırlığı",
    baseCostGold: 210,
  },
] as const;

export type VehicleUpgradeId = (typeof VEHICLE_UPGRADES)[number]["id"];
export type VehicleUpgradeLevels = Partial<Record<VehicleUpgradeId, number>>;
export const MAX_VEHICLE_UPGRADE_LEVEL = 5;

export function getVehicleUpgradeCost(
  upgradeId: VehicleUpgradeId,
  currentLevel: number,
): number {
  if (!Number.isInteger(currentLevel) || currentLevel < 0 || currentLevel >= MAX_VEHICLE_UPGRADE_LEVEL) {
    throw new Error("Yükseltme seviyesi geçersiz veya zaten en yüksek düzeyde.");
  }
  const upgrade = VEHICLE_UPGRADES.find((item) => item.id === upgradeId);
  if (!upgrade) throw new Error(`Bilinmeyen araç yükseltmesi: ${upgradeId}`);
  return upgrade.baseCostGold * (currentLevel + 1);
}

export function getUpgradedVehicleTuning(
  vehicle: VehicleProfile,
  levels: VehicleUpgradeLevels,
): VehicleTuning {
  let maxSpeedMps = vehicle.maxSpeedMps;
  let accelerationMultiplier = vehicle.accelerationMultiplier;
  let brakingMultiplier = vehicle.brakingMultiplier;
  let gripMultiplier = vehicle.gripMultiplier;
  let nitroMultiplier = vehicle.nitroMultiplier;
  let massKg = vehicle.massKg;

  for (const upgrade of VEHICLE_UPGRADES) {
    const level = levels[upgrade.id] ?? 0;
    if (!Number.isInteger(level) || level < 0 || level > MAX_VEHICLE_UPGRADE_LEVEL) {
      throw new Error(`${upgrade.name} yükseltme seviyesi geçersiz.`);
    }
    switch (upgrade.id) {
      case "engine":
        accelerationMultiplier += level * 0.035;
        break;
      case "turbo":
        maxSpeedMps += level * 0.8;
        accelerationMultiplier += level * 0.008;
        break;
      case "gearbox":
        maxSpeedMps += level * 0.32;
        accelerationMultiplier += level * 0.022;
        break;
      case "brakes":
        brakingMultiplier += level * 0.045;
        break;
      case "tires":
        gripMultiplier += level * 0.035;
        break;
      case "suspension":
        gripMultiplier += level * 0.022;
        break;
      case "aero":
        maxSpeedMps += level * 0.26;
        gripMultiplier += level * 0.012;
        break;
      case "nitro":
        nitroMultiplier += level * 0.055;
        break;
      case "weight":
        massKg = Math.max(850, massKg - level * 24);
        break;
    }
  }

  return {
    maxSpeedMps,
    accelerationMultiplier,
    brakingMultiplier,
    gripMultiplier,
    nitroMultiplier,
    massKg,
  };
}
