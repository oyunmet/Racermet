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
    description: "Boğaz kıyısı, köprü siluetleri ve gece ışıkları.",
    recommendedWeather: "rain",
    defaultTime: "night",
    surface: "wet-asphalt",
    scale: 1,
    groundColor: "#263238",
    distantColor: "#31313A",
    accentColor: "#D4A95E",
    waterColor: "#0E2B3B",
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
    groundColor: "#816247",
    distantColor: "#B98252",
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
    groundColor: "#69734E",
    distantColor: "#8D9871",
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
    groundColor: "#315A47",
    distantColor: "#47735C",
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
    groundColor: "#94724D",
    distantColor: "#B58A5A",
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
    groundColor: "#45494B",
    distantColor: "#66676A",
    accentColor: "#C9A561",
    waterColor: "#3F697A",
    sky: { day: "#91A9B7", sunset: "#CC805B", night: "#121B2A" },
    hasWater: false,
  },
];

const ROUTE_SHAPES: Record<string, Array<[number, number]>> = {
  coast: [
    [0, 0], [18, -66], [70, -114], [142, -128], [212, -86], [226, -22],
    [183, 38], [127, 91], [60, 102], [8, 70], [-30, 22],
  ],
  valley: [
    [0, 0], [34, -54], [28, -115], [78, -154], [142, -132], [168, -78],
    [131, -27], [174, 24], [124, 92], [52, 86], [-16, 50],
  ],
  city: [
    [0, 0], [8, -52], [58, -62], [80, -112], [138, -103], [154, -53],
    [205, -38], [188, 20], [131, 28], [117, 85], [55, 92], [5, 49],
  ],
  mountain: [
    [0, 0], [47, -44], [38, -94], [91, -124], [148, -98], [126, -48],
    [178, -11], [160, 51], [105, 39], [72, 94], [18, 67], [-31, 28],
  ],
  plateau: [
    [0, 0], [45, -72], [111, -88], [174, -48], [203, 15], [167, 76],
    [101, 105], [40, 84], [-7, 42], [-25, -15],
  ],
  forest: [
    [0, 0], [20, -72], [77, -105], [127, -73], [105, -20], [157, 18],
    [137, 79], [72, 112], [17, 82], [-28, 40], [-18, -17],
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
  return shape.map(([x, z]) => ({
    x: (x * scaleX * cos - z * scaleZ * sin) * 1.55,
    z: (x * scaleX * sin + z * scaleZ * cos) * 1.55,
  }));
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
    roadWidth: region.id === "black-sea" ? 12.5 : 14,
    lapCount: 3,
    samplesPerSegment: 24,
    checkpointLabels: ["İLK GEÇİT", "ORTA ETAP", "SON VİRAJ"],
    wetSurfaceSections: [
      {
        startFraction: 0.32,
        endFraction: 0.48,
        surface: region.surface,
      },
    ],
    rampFractions: region.id === "cappadocia" || routeIndex === 1 ? [0.7] : [],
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
