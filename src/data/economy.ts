export const DRIVER_RANKS = [
  { level: 1, title: "Çırak", minExperience: 0 },
  { level: 2, title: "Usta", minExperience: 350 },
  { level: 3, title: "Sokak Yıldızı", minExperience: 900 },
  { level: 4, title: "Şampiyon", minExperience: 1_800 },
  { level: 5, title: "Efsane", minExperience: 3_200 },
] as const;

export type DriverRank = (typeof DRIVER_RANKS)[number];

export function getDriverRank(experience: number): DriverRank {
  if (!Number.isSafeInteger(experience) || experience < 0) {
    throw new Error("Sürücü deneyim puanı geçersiz.");
  }
  return [...DRIVER_RANKS]
    .reverse()
    .find((rank) => experience >= rank.minExperience) ?? DRIVER_RANKS[0]!;
}

export type RaceRewardInput = {
  won: boolean;
  driftScore: number;
  damage: number;
  position: number;
  participantCount: number;
};

export type RaceReward = {
  gold: number;
  experience: number;
};

export function calculateRaceReward(input: RaceRewardInput): RaceReward {
  if (
    !Number.isFinite(input.driftScore) ||
    input.driftScore < 0 ||
    !Number.isFinite(input.damage) ||
    input.damage < 0 ||
    input.damage > 100 ||
    !Number.isSafeInteger(input.position) ||
    input.position < 1 ||
    !Number.isSafeInteger(input.participantCount) ||
    input.participantCount < 1 ||
    input.position > input.participantCount
  ) {
    throw new Error("Yarış ödülü için sonuç verileri geçersiz.");
  }

  const placement = input.participantCount - input.position;
  const driftGold = Math.min(120, Math.floor(input.driftScore / 100));
  const driftExperience = Math.min(100, Math.floor(input.driftScore / 60));
  const cleanBonus = input.damage <= 10;

  return {
    gold:
      (input.won ? 150 : 60) +
      driftGold +
      placement * 20 +
      (cleanBonus ? 50 : 0),
    experience:
      (input.won ? 140 : 50) +
      driftExperience +
      placement * 12 +
      (cleanBonus ? 35 : 0),
  };
}

export function formatGold(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("Altın miktarı geçersiz.");
  }
  return new Intl.NumberFormat("tr-TR").format(value);
}
