export const RACE_MODE_IDS = [
  "classic",
  "sprint",
  "elimination",
  "time-trial",
  "drift",
  "nitro-madness",
  "duel",
  "radar",
  "traffic-run",
  "survival",
  "convoy",
  "chase",
] as const;

export type RaceModeId = (typeof RACE_MODE_IDS)[number];
export type RaceModeCategory = "YARIŞ" | "BECERİ" | "MEYDAN OKUMA";

export type RaceModeDefinition = {
  id: RaceModeId;
  name: string;
  category: RaceModeCategory;
  mark: string;
  description: string;
  rule: string;
  laps?: number;
  racerCount: number;
  trafficCount: number;
  target?: number;
};

export const RACE_MODES: readonly RaceModeDefinition[] = [
  {
    id: "classic",
    name: "Klasik Yarış",
    category: "YARIŞ",
    mark: "01",
    description: "Yedi rakiple çok turlu mücadele.",
    rule: "Finiş çizgisini ilk geç; standart pist tur sayısı geçerlidir.",
    racerCount: 7,
    trafficCount: 3,
  },
  {
    id: "sprint",
    name: "Sprint",
    category: "YARIŞ",
    mark: "02",
    description: "Kısa ve tempolu tek etap.",
    rule: "Kapalı pistte tek turu tamamla ve rakiplerden önce bitir.",
    laps: 1,
    racerCount: 7,
    trafficCount: 3,
  },
  {
    id: "elimination",
    name: "Elenme",
    category: "YARIŞ",
    mark: "03",
    description: "Her 20 saniyede son sıradaki elenir.",
    rule: "Geri sayım sonunda son sırada kalma; sona kalan sürücü kazanır.",
    laps: 99,
    racerCount: 7,
    trafficCount: 3,
  },
  {
    id: "time-trial",
    name: "Zamana Karşı",
    category: "BECERİ",
    mark: "04",
    description: "Rakipsiz sürüş, kişisel rekor hayaleti.",
    rule: "Tek turda kendi en iyi turunu geç; kayıtlı hayalet pist haritasında görünür.",
    laps: 1,
    racerCount: 0,
    trafficCount: 0,
  },
  {
    id: "drift",
    name: "Drift Yarışı",
    category: "BECERİ",
    mark: "05",
    description: "Çizgiyi koru, komboyu büyüt.",
    rule: "İki tur sonunda en az 5.000 drift puanına ulaş.",
    laps: 2,
    racerCount: 0,
    trafficCount: 3,
    target: 5_000,
  },
  {
    id: "nitro-madness",
    name: "Nitro Çılgınlığı",
    category: "YARIŞ",
    mark: "06",
    description: "Kısa etapta sınırsız nitro.",
    rule: "Nitro deposu tükenmez; tek turu rakiplerden önce tamamla.",
    laps: 1,
    racerCount: 7,
    trafficCount: 0,
  },
  {
    id: "duel",
    name: "Düello",
    category: "YARIŞ",
    mark: "07",
    description: "Poyraz Kaptan'a karşı iki kişilik kapışma.",
    rule: "İki turluk bire bir yarışı kazan; zafer Karayel RS'yi garajda açar.",
    laps: 2,
    racerCount: 1,
    trafficCount: 0,
  },
  {
    id: "radar",
    name: "Radar Geçişi",
    category: "BECERİ",
    mark: "08",
    description: "Kontrol noktalarında hızını koru.",
    rule: "Üç radar noktasının ortalamasında en az 110 km/sa yap ve finişe ulaş.",
    laps: 1,
    racerCount: 5,
    trafficCount: 3,
    target: 110,
  },
  {
    id: "traffic-run",
    name: "Trafik Koşusu",
    category: "MEYDAN OKUMA",
    mark: "09",
    description: "Yoğun trafikte temiz yakın geçişler.",
    rule: "İki turu tamamla ve en az beş yakın geçiş yap.",
    laps: 2,
    racerCount: 0,
    trafficCount: 10,
    target: 5,
  },
  {
    id: "survival",
    name: "Hayatta Kalma Turu",
    category: "MEYDAN OKUMA",
    mark: "10",
    description: "Araç bütünlüğünü koru.",
    rule: "Bir turu tamamla; hasar yüzde 35'e ulaşırsa yarış biter.",
    laps: 1,
    racerCount: 5,
    trafficCount: 3,
    target: 35,
  },
  {
    id: "convoy",
    name: "Kervan Yarışı",
    category: "MEYDAN OKUMA",
    mark: "11",
    description: "Kamyon konvoyunu süre dolmadan geç.",
    rule: "Yoğun sivil trafiği aş ve 100 saniye dolmadan tek turu bitir.",
    laps: 1,
    racerCount: 0,
    trafficCount: 10,
    target: 100,
  },
  {
    id: "chase",
    name: "Peşinde",
    category: "MEYDAN OKUMA",
    mark: "12",
    description: "Hayalet Araç'ı yakala ve yakınında kal.",
    rule: "Hedefi yakala; 8 saniye boyunca 22 metreden fazla açılma.",
    laps: 3,
    racerCount: 1,
    trafficCount: 0,
    target: 8,
  },
] as const;

export function getRaceMode(id: string | undefined): RaceModeDefinition {
  return RACE_MODES.find((mode) => mode.id === id) ?? RACE_MODES[0]!;
}
