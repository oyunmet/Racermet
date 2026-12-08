export const CUPS = [
  {
    id: "bogaz",
    name: "Boğaz Kupası",
    subtitle: "Neon köprülerde ilk sınav",
    track: "istanbul",
    requiredStars: 0,
    events: [
      { id: "bogaz-1", name: "Gece Provası", track: "istanbul", reward: 700, rivalSkill: 0.86 },
      { id: "bogaz-2", name: "Köprü Trafiği", track: "istanbul", reward: 900, rivalSkill: 0.9 },
      { id: "bogaz-3", name: "Boğaz Finali", track: "istanbul", reward: 1300, rivalSkill: 0.94 },
    ],
  },
  {
    id: "kapadokya",
    name: "Kapadokya Kupası",
    subtitle: "Gün batımında vadiler",
    track: "kapadokya",
    requiredStars: 4,
    events: [
      { id: "kapadokya-1", name: "Peribaca Geçidi", track: "kapadokya", reward: 1100, rivalSkill: 0.9 },
      { id: "kapadokya-2", name: "Vadi Fırtınası", track: "kapadokya", reward: 1400, rivalSkill: 0.94 },
      { id: "kapadokya-3", name: "Kapadokya Finali", track: "kapadokya", reward: 1800, rivalSkill: 0.98 },
    ],
  },
  {
    id: "ege",
    name: "Ege Kupası",
    subtitle: "Sahil yolunda son hesaplaşma",
    track: "ege",
    requiredStars: 10,
    events: [
      { id: "ege-1", name: "Zeytinlik Virajı", track: "ege", reward: 1600, rivalSkill: 0.94 },
      { id: "ege-2", name: "Sahil Rüzgarı", track: "ege", reward: 2000, rivalSkill: 0.98 },
      { id: "ege-3", name: "Ege Efsanesi", track: "ege", reward: 2600, rivalSkill: 1.02 },
    ],
  },
];

export const findEvent = (id) => {
  for (const cup of CUPS) {
    const ev = cup.events.find((e) => e.id === id);
    if (ev) return { ...ev, cupId: cup.id, cupName: cup.name };
  }
  return null;
};