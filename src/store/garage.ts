import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  GARAGE_PAINTS,
  GARAGE_RIMS,
  GARAGE_VINYLS,
  STARTER_VEHICLE,
  VEHICLES,
  type GarageRimId,
  type GarageVinylId,
} from "../data/vehicles";
import { getDriverRank, type RaceReward } from "../data/economy";
import {
  getVehicleUpgradeCost,
  MAX_VEHICLE_UPGRADE_LEVEL,
  VEHICLE_UPGRADES,
  type VehicleUpgradeId,
  type VehicleUpgradeLevels,
} from "../data/vehicleUpgrades";

const SELECTED_VEHICLE_KEY = "tulpar:garage:vehicle:v1";
const SELECTED_PAINT_KEY = "tulpar:garage:paint:v1";
const SELECTED_VINYL_KEY = "tulpar:garage:vinyl:v1";
const SELECTED_RIM_KEY = "tulpar:garage:rim:v1";
const STAR_BALANCE_KEY = "tulpar:career:stars:v1";
const DUEL_UNLOCKS_KEY = "tulpar:garage:duel-unlocks:v1";
const GARAGE_PROGRESS_KEY = "tulpar:garage:progress:v1";

const VINYL_IDS = new Set<string>(GARAGE_VINYLS.map((item) => item.id));
const RIM_IDS = new Set<string>(GARAGE_RIMS.map((item) => item.id));
const UPGRADE_IDS = new Set<string>(VEHICLE_UPGRADES.map((item) => item.id));

export type GarageSelection = {
  vehicleId: string;
  color: string;
  vinylId: GarageVinylId;
  rimId: GarageRimId;
};

export type GarageProgress = {
  schemaVersion: 1;
  gold: number;
  experience: number;
  ownedVehicleIds: string[];
  ownedVinylIds: GarageVinylId[];
  ownedRimIds: GarageRimId[];
  upgradesByVehicleId: Record<string, VehicleUpgradeLevels>;
  rewardReceipts?: string[];
};

export type AwardedRaceReward = RaceReward & {
  totalGold: number;
  totalExperience: number;
  level: number;
  rankTitle: string;
  leveledUp: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseGarageProgress(value: string): GarageProgress {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error("Garaj ilerleme kaydı okunamadı.");
  }
  if (!isRecord(parsed) || parsed.schemaVersion !== 1) {
    throw new Error("Garaj ilerleme kaydı geçersiz.");
  }

  const {
    gold,
    experience,
    ownedVehicleIds,
    ownedVinylIds,
    ownedRimIds,
    upgradesByVehicleId,
  } = parsed;
  const rewardReceipts = parsed.rewardReceipts === undefined ? [] : parsed.rewardReceipts;
  if (
    !Number.isSafeInteger(gold) ||
    (gold as number) < 0 ||
    !Number.isSafeInteger(experience) ||
    (experience as number) < 0 ||
    !Array.isArray(ownedVehicleIds) ||
    ownedVehicleIds.some(
      (id) => typeof id !== "string" || !VEHICLES.some((vehicle) => vehicle.id === id),
    ) ||
    new Set(ownedVehicleIds).size !== ownedVehicleIds.length ||
    !ownedVehicleIds.includes(STARTER_VEHICLE.id) ||
    !Array.isArray(ownedVinylIds) ||
    ownedVinylIds.some((id) => typeof id !== "string" || !VINYL_IDS.has(id)) ||
    new Set(ownedVinylIds).size !== ownedVinylIds.length ||
    !ownedVinylIds.includes("stock") ||
    !Array.isArray(ownedRimIds) ||
    ownedRimIds.some((id) => typeof id !== "string" || !RIM_IDS.has(id)) ||
    new Set(ownedRimIds).size !== ownedRimIds.length ||
    !ownedRimIds.includes("silver") ||
    !isRecord(upgradesByVehicleId) ||
    !Array.isArray(rewardReceipts) ||
    rewardReceipts.some((receipt) => typeof receipt !== "string" || receipt.length < 1) ||
    new Set(rewardReceipts).size !== rewardReceipts.length
  ) {
    throw new Error("Garaj ilerleme kaydı geçersiz.");
  }

  const upgrades: Record<string, VehicleUpgradeLevels> = {};
  for (const [vehicleId, rawLevels] of Object.entries(upgradesByVehicleId)) {
    if (!VEHICLES.some((vehicle) => vehicle.id === vehicleId) || !isRecord(rawLevels)) {
      throw new Error("Araç geliştirme kaydı geçersiz.");
    }
    const levels: VehicleUpgradeLevels = {};
    for (const [upgradeId, level] of Object.entries(rawLevels)) {
      if (
        !UPGRADE_IDS.has(upgradeId) ||
        !Number.isSafeInteger(level) ||
        (level as number) < 0 ||
        (level as number) > MAX_VEHICLE_UPGRADE_LEVEL
      ) {
        throw new Error("Araç geliştirme seviyesi geçersiz.");
      }
      levels[upgradeId as VehicleUpgradeId] = level as number;
    }
    upgrades[vehicleId] = levels;
  }

  return {
    schemaVersion: 1,
    gold: gold as number,
    experience: experience as number,
    ownedVehicleIds: ownedVehicleIds as string[],
    ownedVinylIds: ownedVinylIds as GarageVinylId[],
    ownedRimIds: ownedRimIds as GarageRimId[],
    upgradesByVehicleId: upgrades,
    rewardReceipts: rewardReceipts as string[],
  };
}

async function persistGarageProgress(progress: GarageProgress): Promise<void> {
  await AsyncStorage.setItem(GARAGE_PROGRESS_KEY, JSON.stringify(progress));
}

export async function loadGarageSelection(): Promise<GarageSelection> {
  const [storedVehicleId, storedColor, storedVinylId, storedRimId] = await AsyncStorage.multiGet([
    SELECTED_VEHICLE_KEY,
    SELECTED_PAINT_KEY,
    SELECTED_VINYL_KEY,
    SELECTED_RIM_KEY,
  ]).then((entries) => entries.map(([, value]) => value));
  const vehicleId = VEHICLES.some((vehicle) => vehicle.id === storedVehicleId)
    ? storedVehicleId!
    : STARTER_VEHICLE.id;
  const knownVehiclePaint = VEHICLES.some((vehicle) => vehicle.color === storedColor);
  const knownPalettePaint = GARAGE_PAINTS.includes(
    storedColor as (typeof GARAGE_PAINTS)[number],
  );
  const color = knownVehiclePaint || knownPalettePaint ? storedColor! : STARTER_VEHICLE.color;
  const vinylId = GARAGE_VINYLS.some((vinyl) => vinyl.id === storedVinylId)
    ? storedVinylId as GarageVinylId
    : "stock";
  const rimId = GARAGE_RIMS.some((rim) => rim.id === storedRimId)
    ? storedRimId as GarageRimId
    : "silver";
  return { vehicleId, color, vinylId, rimId };
}

export async function saveGarageSelection(selection: GarageSelection): Promise<void> {
  if (
    !VEHICLES.some((vehicle) => vehicle.id === selection.vehicleId) ||
    (!GARAGE_PAINTS.includes(selection.color as (typeof GARAGE_PAINTS)[number]) &&
      !VEHICLES.some((vehicle) => vehicle.color === selection.color)) ||
    !VINYL_IDS.has(selection.vinylId) ||
    !RIM_IDS.has(selection.rimId)
  ) {
    throw new Error("Garaj seçimi geçersiz.");
  }
  await AsyncStorage.multiSet([
    [SELECTED_VEHICLE_KEY, selection.vehicleId],
    [SELECTED_PAINT_KEY, selection.color],
    [SELECTED_VINYL_KEY, selection.vinylId],
    [SELECTED_RIM_KEY, selection.rimId],
  ]);
}

export async function loadCareerStars(): Promise<number> {
  const stored = await AsyncStorage.getItem(STAR_BALANCE_KEY);
  if (stored === null) return 0;
  const stars = Number(stored);
  if (!Number.isSafeInteger(stars) || stars < 0) {
    throw new Error("Kayıtlı yıldız miktarı geçersiz.");
  }
  return stars;
}

export async function loadDuelVehicleUnlocks(): Promise<string[]> {
  const stored = await AsyncStorage.getItem(DUEL_UNLOCKS_KEY);
  if (stored === null) return [];
  const parsed: unknown = JSON.parse(stored);
  if (
    !Array.isArray(parsed) ||
    parsed.some(
      (id) => typeof id !== "string" || !VEHICLES.some((vehicle) => vehicle.id === id),
    )
  ) {
    throw new Error("Düello araç ödülü kaydı geçersiz.");
  }
  return [...new Set(parsed)];
}

export async function loadGarageProgress(): Promise<GarageProgress> {
  const stored = await AsyncStorage.getItem(GARAGE_PROGRESS_KEY);
  const duelUnlocks = await loadDuelVehicleUnlocks();

  if (stored === null) {
    const [selection, stars] = await Promise.all([
      loadGarageSelection(),
      loadCareerStars(),
    ]);
    const progress: GarageProgress = {
      schemaVersion: 1,
      gold: 0,
      experience: 0,
      ownedVehicleIds: [
        ...new Set([
          STARTER_VEHICLE.id,
          selection.vehicleId,
          ...duelUnlocks,
          ...VEHICLES.filter((vehicle) => stars >= vehicle.unlockStars).map((vehicle) => vehicle.id),
        ]),
      ],
      ownedVinylIds: [...new Set<GarageVinylId>(["stock", selection.vinylId])],
      ownedRimIds: [...new Set<GarageRimId>(["silver", selection.rimId])],
      upgradesByVehicleId: {},
    };
    await persistGarageProgress(progress);
    return progress;
  }

  const progress = parseGarageProgress(stored);
  const ownedVehicleIds = [...new Set([...progress.ownedVehicleIds, ...duelUnlocks])];
  if (ownedVehicleIds.length !== progress.ownedVehicleIds.length) {
    progress.ownedVehicleIds = ownedVehicleIds;
    await persistGarageProgress(progress);
  }
  return progress;
}

export async function awardRaceReward(reward: RaceReward): Promise<AwardedRaceReward> {
  if (
    !Number.isSafeInteger(reward.gold) ||
    reward.gold < 0 ||
    !Number.isSafeInteger(reward.experience) ||
    reward.experience < 0
  ) {
    throw new Error("Yarış ödülü geçersiz.");
  }
  const progress = await loadGarageProgress();
  const previousRank = getDriverRank(progress.experience);
  progress.gold += reward.gold;
  progress.experience += reward.experience;
  if (!Number.isSafeInteger(progress.gold) || !Number.isSafeInteger(progress.experience)) {
    throw new Error("Kayıtlı Altın veya deneyim sınırını aşıyor.");
  }
  await persistGarageProgress(progress);
  const nextRank = getDriverRank(progress.experience);
  return {
    ...reward,
    totalGold: progress.gold,
    totalExperience: progress.experience,
    level: nextRank.level,
    rankTitle: nextRank.title,
    leveledUp: nextRank.level > previousRank.level,
  };
}

export async function awardRaceRewardOnce(
  receiptId: string,
  reward: RaceReward,
): Promise<AwardedRaceReward & { alreadyApplied: boolean }> {
  if (
    receiptId.length < 1 ||
    receiptId.length > 200 ||
    !Number.isSafeInteger(reward.gold) ||
    reward.gold < 0 ||
    !Number.isSafeInteger(reward.experience) ||
    reward.experience < 0
  ) {
    throw new Error("Ödül kaydı geçersiz.");
  }
  const progress = await loadGarageProgress();
  const receipts = progress.rewardReceipts ?? [];
  const previousRank = getDriverRank(progress.experience);
  if (receipts.includes(receiptId)) {
    const rank = getDriverRank(progress.experience);
    return {
      ...reward,
      totalGold: progress.gold,
      totalExperience: progress.experience,
      level: rank.level,
      rankTitle: rank.title,
      leveledUp: false,
      alreadyApplied: true,
    };
  }

  progress.gold += reward.gold;
  progress.experience += reward.experience;
  if (!Number.isSafeInteger(progress.gold) || !Number.isSafeInteger(progress.experience)) {
    throw new Error("Kayıtlı Altın veya deneyim sınırını aşıyor.");
  }
  progress.rewardReceipts = [...receipts, receiptId];
  await persistGarageProgress(progress);
  const nextRank = getDriverRank(progress.experience);
  return {
    ...reward,
    totalGold: progress.gold,
    totalExperience: progress.experience,
    level: nextRank.level,
    rankTitle: nextRank.title,
    leveledUp: nextRank.level > previousRank.level,
    alreadyApplied: false,
  };
}

export async function buyGarageVehicle(vehicleId: string): Promise<GarageProgress> {
  const vehicle = VEHICLES.find((item) => item.id === vehicleId);
  if (!vehicle) throw new Error("Bu araç mağazada bulunamadı.");
  const progress = await loadGarageProgress();
  if (progress.ownedVehicleIds.includes(vehicleId)) {
    throw new Error("Bu araç zaten garajında.");
  }
  const careerStars = await loadCareerStars();
  const duelUnlocks = await loadDuelVehicleUnlocks();
  if (careerStars < vehicle.unlockStars && !duelUnlocks.includes(vehicleId)) {
    throw new Error(`${vehicle.unlockStars} kariyer yıldızı gerekiyor.`);
  }
  if (progress.gold < vehicle.priceGold) {
    throw new Error("Bu araç için yeterli Altının yok.");
  }
  progress.gold -= vehicle.priceGold;
  progress.ownedVehicleIds.push(vehicleId);
  await persistGarageProgress(progress);
  return progress;
}

export async function sellGarageVehicle(vehicleId: string): Promise<{
  progress: GarageProgress;
  goldReceived: number;
}> {
  const vehicle = VEHICLES.find((item) => item.id === vehicleId);
  if (!vehicle) throw new Error("Bu araç garajda bulunamadı.");
  if (vehicleId === STARTER_VEHICLE.id) {
    throw new Error("Tulpar Prototip satılamaz.");
  }
  const selection = await loadGarageSelection();
  if (selection.vehicleId === vehicleId) {
    throw new Error("Seçili aracını satmadan önce başka bir araç seç.");
  }
  const progress = await loadGarageProgress();
  if (!progress.ownedVehicleIds.includes(vehicleId)) {
    throw new Error("Bu araç garajında değil.");
  }
  const goldReceived = Math.floor(vehicle.priceGold * 0.55);
  progress.gold += goldReceived;
  progress.ownedVehicleIds = progress.ownedVehicleIds.filter((id) => id !== vehicleId);
  delete progress.upgradesByVehicleId[vehicleId];
  await persistGarageProgress(progress);
  return { progress, goldReceived };
}

export async function buyGarageCosmetic(
  kind: "vinyl" | "rim",
  cosmeticId: string,
): Promise<GarageProgress> {
  const cosmetic = kind === "vinyl"
    ? GARAGE_VINYLS.find((item) => item.id === cosmeticId)
    : GARAGE_RIMS.find((item) => item.id === cosmeticId);
  if (!cosmetic) throw new Error("Bu özelleştirme mağazada bulunamadı.");
  const progress = await loadGarageProgress();
  const alreadyOwned = kind === "vinyl"
    ? progress.ownedVinylIds.includes(cosmeticId as GarageVinylId)
    : progress.ownedRimIds.includes(cosmeticId as GarageRimId);
  if (alreadyOwned) throw new Error("Bu özelleştirme zaten satın alınmış.");
  if (progress.gold < cosmetic.priceGold) {
    throw new Error("Bu özelleştirme için yeterli Altının yok.");
  }
  progress.gold -= cosmetic.priceGold;
  if (kind === "vinyl") {
    progress.ownedVinylIds.push(cosmeticId as GarageVinylId);
  } else {
    progress.ownedRimIds.push(cosmeticId as GarageRimId);
  }
  await persistGarageProgress(progress);
  return progress;
}

export async function upgradeGarageVehicle(
  vehicleId: string,
  upgradeId: VehicleUpgradeId,
): Promise<{ progress: GarageProgress; newLevel: number; goldSpent: number }> {
  const progress = await loadGarageProgress();
  if (!progress.ownedVehicleIds.includes(vehicleId)) {
    throw new Error("Önce bu aracı satın al.");
  }
  const levels = progress.upgradesByVehicleId[vehicleId] ?? {};
  const currentLevel = levels[upgradeId] ?? 0;
  const goldSpent = getVehicleUpgradeCost(upgradeId, currentLevel);
  if (progress.gold < goldSpent) {
    throw new Error("Bu geliştirme için yeterli Altının yok.");
  }
  const newLevel = currentLevel + 1;
  progress.gold -= goldSpent;
  progress.upgradesByVehicleId[vehicleId] = { ...levels, [upgradeId]: newLevel };
  await persistGarageProgress(progress);
  return { progress, newLevel, goldSpent };
}

export async function saveDuelVehicleUnlock(vehicleId: string): Promise<void> {
  if (!VEHICLES.some((vehicle) => vehicle.id === vehicleId)) {
    throw new Error(`Bilinmeyen düello araç ödülü: ${vehicleId}`);
  }
  const current = await loadDuelVehicleUnlocks();
  if (current.includes(vehicleId)) return;
  await AsyncStorage.setItem(
    DUEL_UNLOCKS_KEY,
    JSON.stringify([...current, vehicleId]),
  );
}
