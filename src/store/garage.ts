import AsyncStorage from "@react-native-async-storage/async-storage";
import { GARAGE_PAINTS, STARTER_VEHICLE, VEHICLES } from "../data/vehicles";

const SELECTED_VEHICLE_KEY = "tulpar:garage:vehicle:v1";
const SELECTED_PAINT_KEY = "tulpar:garage:paint:v1";
const STAR_BALANCE_KEY = "tulpar:career:stars:v1";

export type GarageSelection = {
  vehicleId: string;
  color: string;
};

export async function loadGarageSelection(): Promise<GarageSelection> {
  const [storedVehicleId, storedColor] = await AsyncStorage.multiGet([
    SELECTED_VEHICLE_KEY,
    SELECTED_PAINT_KEY,
  ]).then((entries) => entries.map(([, value]) => value));
  const vehicleId = VEHICLES.some((vehicle) => vehicle.id === storedVehicleId)
    ? storedVehicleId!
    : STARTER_VEHICLE.id;
  const knownVehiclePaint = VEHICLES.some((vehicle) => vehicle.color === storedColor);
  const knownPalettePaint = GARAGE_PAINTS.includes(
    storedColor as (typeof GARAGE_PAINTS)[number],
  );
  const color = knownVehiclePaint || knownPalettePaint ? storedColor! : STARTER_VEHICLE.color;
  return { vehicleId, color };
}

export async function saveGarageSelection(selection: GarageSelection): Promise<void> {
  await AsyncStorage.multiSet([
    [SELECTED_VEHICLE_KEY, selection.vehicleId],
    [SELECTED_PAINT_KEY, selection.color],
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
