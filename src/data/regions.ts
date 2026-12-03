import type { SurfaceType } from "../constants/vehiclePhysics";
import { ISTANBUL_BOGAZ_GECESI } from "../game/track/istanbulBogazGecesi";
import { createSplineTrack, type SplineTrack } from "../game/track/splineTrack";
import type {
  RegionEnvironmentProfile,
  TimeOfDay,
  WeatherCondition,
} from "../game/track/environment";

export type RegionProfile = RegionEnvironmentProfile & {
  description: string;
  recommendedWeather: WeatherCondition;
  defaultTime: TimeOfDay;
  surface: SurfaceType;
  scale: number;
};

export type RegionTrackDefinition = {
  track: SplineTrack;
  region: RegionProfile;
  routeDescription: string;
  recommendedWeather: WeatherCondition;
  defaultTime: TimeOfDay;
};

const REGION_PROFILES: RegionProfile[] = [
  {
    id: "istanbul",
    name: "İstanbul",
    theme: "istanbul",
    description: "Boğaz kıyısı, köprü siluetleri ve açık gökyüzü.",
    recommendedWeather: "clear",
    defaultTime: "day",
    surface: "wet-asphalt",
    scale: 1,
    groundColor: "#74827F",
    distantColor: "#78858C",
    accentColor: "#D4A95E",
    waterColor: "#4B8294",
    sky: { day: "#7FA5BC", sunset: "#BA7654", night: "#081321" },
    hasWater: true,
  },
  {
    id: "cappadocia",
    name: "Kapadokya",
    theme: "cappadocia",
    description: "Peribacaları ve gün doğumunda yükselen balonlar.",
    recommendedWeather: "clear",
    defaultTime: "sunset",
    surface: "gravel",
    scale: 0.9,
    groundColor: "#A98763",
    distantColor: "#D2A77A",
    accentColor: "#E2B36C",
    waterColor: "#4C8195",
    sky: { day: "#8AB5CF", sunset: "#D68E59", night: "#171A2B" },
    hasWater: false,
  },
  {
    id: "aegean",
    name: "Ege",
    theme: "aegean",
    description: "Zeytinlikler, kıyı virajları ve beyaz taş evler.",
    recommendedWeather: "clear",
    defaultTime: "sunset",
    surface: "asphalt",
    scale: 1.05,
    groundColor: "#8C9A68",
    distantColor: "#A9B487",
    accentColor: "#E8CB88",
    waterColor: "#287C91",
    sky: { day: "#85BBD0", sunset: "#D78B62", night: "#101C2D" },
    hasWater: true,
  },
  {
    id: "pamukkale",
    name: "Pamukkale",
    theme: "pamukkale",
    description: "Beyaz teraslar, termal buhar ve antik taş kalıntılar.",
    recommendedWeather: "rain",
    defaultTime: "day",
    surface: "wet-travertine",
    scale: 0.86,
    groundColor: "#D5D5C8",
    distantColor: "#D9CDAA",
    accentColor: "#64A9C3",
    waterColor: "#66BBD2",
    sky: { day: "#89BBD1", sunset: "#D49567", night: "#131D30" },
    hasWater: false,
  },
  {
    id: "black-sea",
    name: "Karadeniz",
    theme: "black-sea",
    description: "Sisli yaylalar, çay tarlaları ve taş köprüler.",
    recommendedWeather: "fog",
    defaultTime: "day",
    surface: "wet-asphalt",
    scale: 1.14,
    groundColor: "#588166",
    distantColor: "#789A7C",
    accentColor: "#B2C78A",
    waterColor: "#216579",
    sky: { day: "#8CAFAE", sunset: "#B47C63", night: "#111C2A" },
    hasWater: true,
  },
  {
    id: "eastern-anatolia",
    name: "Doğu Anadolu",
    theme: "eastern-mountains",
    description: "Karlı zirveler, buzlu göl kıyıları ve dar geçitler.",
    recommendedWeather: "snow",
    defaultTime: "night",
    surface: "snow-ice",
    scale: 1.2,
    groundColor: "#7E929A",
    distantColor: "#B4C4C8",
    accentColor: "#D5E2E2",
    waterColor: "#37728B",
    sky: { day: "#A9C4D4", sunset: "#B17868", night: "#101A2B" },
    hasWater: true,
  },
  {
    id: "southeast",
    name: "Güneydoğu",
    theme: "southeast",
    description: "Taş şehir sokakları, çarşılar ve sıcak çöl rüzgârı.",
    recommendedWeather: "dust",
    defaultTime: "sunset",
    surface: "sand",
    scale: 0.92,
    groundColor: "#AC8A62",
    distantColor: "#C4A378",
    accentColor: "#D7A65F",
    waterColor: "#4D7481",
    sky: { day: "#C1A27C", sunset: "#D88553", night: "#201A27" },
    hasWater: false,
  },
  {
    id: "ankara",
    name: "Ankara",
    theme: "ankara",
    description: "Geniş bulvarlar, köprülü kavşaklar ve başkent ışıkları.",
    recommendedWeather: "wind",
    defaultTime: "sunset",
    surface: "asphalt",
    scale: 1.02,
    groundColor: "#737A79",
    distantColor: "#8B9290",
    accentColor: "#C9A561",
    waterColor: "#3F697A",
    sky: { day: "#91A9B7", sunset: "#CC805B", night: "#121B2A" },
    hasWater: false,
  },
];

const ROUTE_SHAPES: Record<string, Array<[number, number]>> = {
  coast: [
    [0, -86], [60, -84], [108, -52], [130, -2], [116, 50], [74, 84],
    [14, 95], [-48, 78], [-94, 39], [-115, -12], [-88, -60], [-40, -86],
  ],
  valley: [
    [0, -110], [45, -96], [79, -63], [96, -15], [94, 36], [67, 80],
    [18, 105], [-38, 101], [-78, 69], [-98, 20], [-83, -37], [-43, -85],
  ],
  city: [
    [0, -86], [50, -83], [92, -57], [110, -18], [106, 25], [76, 62],
    [27, 84], [-28, 83], [-77, 60], [-105, 22], [-107, -22], [-70, -62],
  ],
  mountain: [
    [0, -105], [39, -100], [76, -72], [100, -28], [104, 22], [78, 68],
    [34, 98], [-22, 106], [-68, 83], [-98, 41], [-95, -15], [-61, -67],
  ],
  plateau: [
    [0, -78], [61, -78], [108, -55], [125, -12], [112, 34], [68, 68],
    [10, 80], [-53, 71], [-100, 44], [-118, 4], [-95, -45], [-46, -73],
  ],
  forest: [
    [0, -94], [52, -86], [92, -56], [111, -12], [98, 37], [61, 78],
    [9, 96], [-47, 80], [-93, 49], [-113, 4], [-91, -43], [-41, -82],
  ],
};

const ROUTE_NAMES: Record<string, [string, string]> = {
  istanbul: ["Boğaz Gecesi", "Surlar ve Vapur Yolu"],
  cappadocia: ["Peribacaları Rallisi", "Gün Doğumu Vadisi"],
  aegean: ["Zeytin ve Deniz Yolu", "Kıyı Kasabası Turu"],
  pamukkale: ["Beyaz Travertenler", "Antik Kent Etabı"],
  "black-sea": ["Yayla ve Sis", "Çay Bahçesi Geçidi"],
  "eastern-anatolia": ["Buz ve Zirve", "Göl Kıyısı Etabı"],
  southeast: ["Taş Şehir ve Çöl", "Kervan Yolu"],
  ankara: ["Başkent Çevre Yolu", "Kavşaklar Sprinti"],
};

const ROUTE_DESCRIPTIONS: Record<string, [string, string]> = {
  istanbul: ["Köprü siluetleri, ıslak asfalt ve kıyı virajları.", "Surların yanından geçen daha dar bir şehir rotası."],
  cappadocia: ["Kaya oluşumları ve toprak zeminli geçitler.", "Balonların altından kıvrılan sabah etabı."],
  aegean: ["Zeytinlikler ve gün batımına açılan sahil yolu.", "Taş evlerin çevresinde kısa ve teknik bir tur."],
  pamukkale: ["Beyaz teraslar boyunca kaygan bir rota.", "Antik taş kalıntıları çevresindeki kıvrımlar."],
  "black-sea": ["Dar yayla virajları ve sık sis.", "Yağmur altındaki çay tarlaları ve dere geçitleri."],
  "eastern-anatolia": ["Karlı yamaçlar ve buzlu zemin.", "Göl kıyısı boyunca uzanan yüksek rakım rotası."],
  southeast: ["Taş sokaklardan açık kum düzlüklerine.", "Çarşı geçitlerinden geçen dar bir rota."],
  ankara: ["Geniş bulvarlar ve köprülü kavşaklar.", "Daha kısa, keskin dönüşlü bir şehir etabı."],
};

const ROUTE_LAYOUTS: Record<string, [string, string]> = {
  istanbul: ["coast", "city"],
  cappadocia: ["valley", "plateau"],
  aegean: ["coast", "forest"],
  pamukkale: ["plateau", "city"],
  "black-sea": ["mountain", "forest"],
  "eastern-anatolia": ["mountain", "valley"],
  southeast: ["city", "plateau"],
  ankara: ["city", "coast"],
};

const SHORTCUT_HINTS: Record<string, [string, string]> = {
  istanbul: [
    "Köprü ayağındaki servis şeridinin iç çizgisini ara.",
    "Surların kıyı tarafındaki dar geçidi dene.",
  ],
  cappadocia: [
    "Vadi tünelinde kayanın yakınındaki iç çizgiyi tut.",
    "Balon seyir noktasına çıkan kısa yolu bul.",
  ],
  aegean: [
    "Zeytinliğe bakan kıyı virajında iç tarafta kal.",
    "Taş evlerin arkasındaki dar geçidi keşfet.",
  ],
  pamukkale: [
    "Traverten kıvrımında beyaz taşların yakınına yönel.",
    "Antik duvarın yanındaki kısa çizgiyi dene.",
  ],
  "black-sea": [
    "Sisli yayla virajında dağ tarafındaki çizgiyi izle.",
    "Taş köprü çıkışında dere tarafına yaklaş.",
  ],
  "eastern-anatolia": [
    "Göl kıyısındaki buzlu virajın açık tarafını bul.",
    "Zirve geçidinde kayalığa yakın çizgiyi tut.",
  ],
  southeast: [
    "Çarşı çıkışındaki kemerin yanından geç.",
    "Taş evlerin arasındaki kısa bağlantıyı ara.",
  ],
  ankara: [
    "Köprülü kavşakta alt geçide yakın çizgiyi seç.",
    "Çevre yolu birleşimindeki iç şeridi keşfet.",
  ],
};

function transformRoute(
  shape: Array<[number, number]>,
  region: RegionProfile,
  regionIndex: number,
  routeIndex: number,
): Array<{ x: number; z: number }> {
  const angle = (regionIndex * 13 + routeIndex * 19) * (Math.PI / 180);
  const scaleX = region.scale * (routeIndex === 0 ? 1 : 0.84);
  const scaleZ = region.scale * (routeIndex === 0 ? 0.88 : 1.06);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return shape.map(([x, z], index) => {
    const progress = index / shape.length;
    return {
      x: (x * scaleX * cos - z * scaleZ * sin) * 4.2,
      z: (x * scaleX * sin + z * scaleZ * cos) * 4.2,
      elevation:
        Math.sin(progress * Math.PI * 2 + regionIndex * 0.31) * 10 +
        Math.sin(progress * Math.PI * 4 + routeIndex * 0.47) * 2.2,
    };
  });
}

function createRegionalTrack(
  region: RegionProfile,
  regionIndex: number,
  routeIndex: number,
): SplineTrack {
  const id = `${region.id}-${routeIndex + 1}`;
  const layout = ROUTE_LAYOUTS[region.id]?.[routeIndex];
  const shape = layout ? ROUTE_SHAPES[layout] : undefined;
  const routeName = ROUTE_NAMES[region.id]?.[routeIndex];
  const routeDescription = ROUTE_DESCRIPTIONS[region.id]?.[routeIndex];
  const shortcutHints = SHORTCUT_HINTS[region.id];
  if (!shape || !routeName || !routeDescription || !shortcutHints) {
    throw new Error(`Region route ${id} is missing its track layout.`);
  }
  return createSplineTrack({
    id,
    name: `${region.name.toLocaleUpperCase("tr-TR")} · ${routeName.toLocaleUpperCase("tr-TR")}`,
    subtitle: "TULPAR KUPASI · 3 TUR",
    roadWidth: 14,
    lapCount: 3,
    targetLength: 3000,
    samplesPerSegment: 104,
    checkpointLabels: ["İLK GEÇİT", "ORTA ETAP", "SON VİRAJ"],
    wetSurfaceSections: [
      {
        startFraction: 0.32,
        endFraction: 0.48,
        surface: region.surface,
      },
    ],
    rampFractions: region.id === "cappadocia" || routeIndex === 1 ? [0.7] : [],
    pitLane: {
      startFraction: 0.025,
      endFraction: 0.12,
      side: routeIndex === 0 ? 1 : -1,
      width: 7,
    },
    shortcut: {
      id: `${id}-hidden-route`,
      title: "Gizli kestirme",
      hint: shortcutHints[routeIndex]!,
      entryFraction: routeIndex === 0 ? 0.32 : 0.5,
      exitFraction: routeIndex === 0 ? 0.405 : 0.585,
      side: (regionIndex + routeIndex) % 2 === 0 ? -1 : 1,
    },
    controlPoints: transformRoute(shape, region, regionIndex, routeIndex),
  });
}

export const REGION_CATALOG: RegionProfile[] = REGION_PROFILES;

export const REGION_TRACKS: RegionTrackDefinition[] = REGION_PROFILES.flatMap(
  (region, regionIndex) => {
    const names = ROUTE_NAMES[region.id];
    const descriptions = ROUTE_DESCRIPTIONS[region.id];
    if (!names || !descriptions) throw new Error(`Region ${region.id} has no routes.`);
    return [0, 1].map((routeIndex): RegionTrackDefinition => {
      const track =
        region.id === "istanbul" && routeIndex === 0
          ? ISTANBUL_BOGAZ_GECESI
          : createRegionalTrack(region, regionIndex, routeIndex);
      return {
        track,
        region,
        routeDescription: descriptions[routeIndex]!,
        recommendedWeather: region.recommendedWeather,
        defaultTime: region.defaultTime,
      };
    });
  },
);

export function getRegionTrack(trackId: string | undefined): RegionTrackDefinition {
  const selected = REGION_TRACKS.find(({ track }) => track.id === trackId);
  return selected ?? REGION_TRACKS[0]!;
}

export function getRegionById(regionId: string | undefined): RegionProfile {
  return REGION_CATALOG.find((region) => region.id === regionId) ?? REGION_CATALOG[0]!;
}
