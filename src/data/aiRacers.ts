import type { VehicleModelId } from "./vehicleModels";

export type RacerDifficulty = "easy" | "medium" | "hard" | "legendary";
export type RacerPersonality = "aggressive" | "cautious" | "balanced";

export type AiRacerProfile = {
  id: string;
  name: string;
  vehicleName: string;
  modelId: VehicleModelId;
  number: number;
  color: string;
  difficulty: RacerDifficulty;
  personality: RacerPersonality;
  maxSpeedMps: number;
  cornerSkill: number;
  aggression: number;
  rubberBandStrength: number;
  errorRate: number;
  passSide: -1 | 1;
};

export const AI_RACERS: AiRacerProfile[] = [
  {
    id: "poyraz-kaptan",
    name: "Poyraz Kaptan",
    vehicleName: "Karayel RS",
    modelId: "racer-poyraz",
    number: 1,
    color: "#3B9CA3",
    difficulty: "medium",
    personality: "aggressive",
    maxSpeedMps: 43,
    cornerSkill: 0.76,
    aggression: 0.82,
    rubberBandStrength: 0.08,
    errorRate: 0.12,
    passSide: 1,
  },
  {
    id: "mercan",
    name: "Mercan",
    vehicleName: "Mercan GT",
    modelId: "racer-mercan",
    number: 2,
    color: "#E17A63",
    difficulty: "hard",
    personality: "balanced",
    maxSpeedMps: 46,
    cornerSkill: 0.9,
    aggression: 0.58,
    rubberBandStrength: 0.06,
    errorRate: 0.07,
    passSide: -1,
  },
  {
    id: "kervan-ustasi",
    name: "Kervan Ustası",
    vehicleName: "Kervan XR",
    modelId: "racer-kervan",
    number: 3,
    color: "#C8A15B",
    difficulty: "easy",
    personality: "cautious",
    maxSpeedMps: 39,
    cornerSkill: 0.7,
    aggression: 0.24,
    rubberBandStrength: 0.12,
    errorRate: 0.17,
    passSide: 1,
  },
  {
    id: "dag-kartali",
    name: "Dağ Kartalı",
    vehicleName: "Zirve 4x4",
    modelId: "racer-zirve",
    number: 4,
    color: "#8097C3",
    difficulty: "hard",
    personality: "cautious",
    maxSpeedMps: 45,
    cornerSkill: 0.96,
    aggression: 0.42,
    rubberBandStrength: 0.08,
    errorRate: 0.08,
    passSide: -1,
  },
  {
    id: "peribacasi",
    name: "Peribacası Cadısı",
    vehicleName: "Peri S",
    modelId: "racer-peri",
    number: 5,
    color: "#A483C6",
    difficulty: "medium",
    personality: "aggressive",
    maxSpeedMps: 42,
    cornerSkill: 0.78,
    aggression: 0.72,
    rubberBandStrength: 0.14,
    errorRate: 0.19,
    passSide: -1,
  },
  {
    id: "gece-kusu",
    name: "Gece Kuşu",
    vehicleName: "Kuzgun R",
    modelId: "racer-kuzgun",
    number: 6,
    color: "#7B8B98",
    difficulty: "legendary",
    personality: "balanced",
    maxSpeedMps: 49,
    cornerSkill: 0.98,
    aggression: 0.76,
    rubberBandStrength: 0.05,
    errorRate: 0.04,
    passSide: 1,
  },
  {
    id: "beyaz-simsek",
    name: "Beyaz Şimşek",
    vehicleName: "Şimşek Aero",
    modelId: "open-wheel-formula",
    number: 7,
    color: "#E5E6DD",
    difficulty: "easy",
    personality: "balanced",
    maxSpeedMps: 40,
    cornerSkill: 0.74,
    aggression: 0.48,
    rubberBandStrength: 0.16,
    errorRate: 0.22,
    passSide: 1,
  },
];
