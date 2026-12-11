export const CAREER_EVENTS = [
  {
    id: "c1",
    title: "İlk Vites",
    trackId: "bogaz",
    laps: 2,
    opponents: 4,
    difficulty: 1,
    reward: 900,
    desc: "Boğaz hattında ilk resmi yarışın. Rakamlar değil, çizgi önemli.",
  },
  {
    id: "c2",
    title: "Vadi Geçidi",
    trackId: "kapadokya",
    laps: 2,
    opponents: 4,
    difficulty: 1,
    reward: 1100,
    desc: "Peri bacaları arasında dar bir hat. Fren noktalarını bul.",
  },
  {
    id: "c3",
    title: "Yayla Rüzgarı",
    trackId: "karadeniz",
    laps: 2,
    opponents: 5,
    difficulty: 2,
    reward: 1400,
    desc: "Sis ve ıslak asfalt. Tutuşun sınırını öğren.",
  },
  {
    id: "c4",
    title: "Ege Sprinti",
    trackId: "ege",
    laps: 2,
    opponents: 5,
    difficulty: 2,
    reward: 1700,
    desc: "Zeytinlikler arasında yüksek hız. Sabırlı ol.",
  },
  {
    id: "c5",
    title: "Buz Üstü",
    trackId: "erzurum",
    laps: 2,
    opponents: 5,
    difficulty: 2,
    reward: 2100,
    desc: "Kar, soğuk ve kaygan zemin. Gazı hisset.",
  },
  {
    id: "c6",
    title: "Boğaz Finali",
    trackId: "bogaz",
    laps: 3,
    opponents: 5,
    difficulty: 3,
    reward: 2600,
    desc: "Sezonun son yarışı. Burada her saniye konuşulur.",
  },
  {
    id: "c7",
    title: "Anadolu Şampiyonası",
    trackId: "kapadokya",
    laps: 3,
    opponents: 5,
    difficulty: 3,
    reward: 3400,
    desc: "Şampiyonların hattı. Zirveye çıkan son viraj.",
  },
];

export function eventUnlocked(save, index) {
  if (index === 0) return true;
  const prev = CAREER_EVENTS[index - 1];
  return Boolean(save?.career?.done?.includes(prev.id));
}

export function positionStars(position) {
  if (position === 1) return 3;
  if (position === 2) return 2;
  if (position === 3) return 1;
  return 0;
}

export function positionReward(base, position) {
  const factor = position === 1 ? 1 : position === 2 ? 0.6 : position === 3 ? 0.35 : 0.15;
  return Math.round(base * factor);
}